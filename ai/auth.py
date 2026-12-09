import hashlib
import html
import json
import logging
import os
import re
import secrets
import smtplib
import sqlite3
import time
import urllib.error
import urllib.request
from contextlib import contextmanager
from email.message import EmailMessage
from email.utils import parseaddr
from typing import Any, Iterator

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from dotenv import load_dotenv
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Request,
    Response,
)
from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)
from pydantic import BaseModel, Field, field_validator


load_dotenv()

DB_CONNECTION = os.getenv("DB_CONNECTION", "sqlite").lower()
SQLITE_PATH = os.getenv("SQLITE_PATH", "chat_history.db")

# Token login berlaku selama 24 jam.
TOKEN_TTL = 24 * 60 * 60

# Token reset password berlaku selama 15 menit.
RESET_TOKEN_TTL = 15 * 60

logger = logging.getLogger(__name__)

hasher = PasswordHasher(
    time_cost=2,
    memory_cost=19456,
    parallelism=1,
)

# Digunakan saat email tidak ditemukan, agar proses
# pengecekan tetap menjalankan verifikasi password.
DUMMY_HASH = hasher.hash(secrets.token_urlsafe(32))

bearer = HTTPBearer(auto_error=False)

auth_router = APIRouter(
    prefix="/auth",
    tags=["Auth"],
)


def _connect() -> Any:
    """Mengikuti konfigurasi database proyek."""

    if DB_CONNECTION == "mysql":
        import mysql.connector

        return mysql.connector.connect(
            host=os.getenv("DB_HOST", "localhost"),
            user=os.getenv("DB_USER", "root"),
            password=os.getenv("DB_PASSWORD", ""),
            database=os.getenv("DB_NAME", "rag_karir"),
        )

    if DB_CONNECTION != "sqlite":
        raise ValueError(
            "DB_CONNECTION harus sqlite atau mysql"
        )

    os.makedirs(
        os.path.dirname(SQLITE_PATH) or ".",
        exist_ok=True,
    )

    conn = sqlite3.connect(SQLITE_PATH, timeout=30)
    conn.execute("PRAGMA foreign_keys = ON")

    return conn


def _sql(
    cur: Any,
    query: str,
    params: tuple = (),
) -> None:
    if DB_CONNECTION == "mysql":
        query = query.replace("?", "%s")

    cur.execute(query, params)


@contextmanager
def _db(write: bool = False) -> Iterator[Any]:
    conn = _connect()
    cur = conn.cursor()

    try:
        if write:
            cur.execute(
                "START TRANSACTION"
                if DB_CONNECTION == "mysql"
                else "BEGIN IMMEDIATE"
            )

        yield cur
        conn.commit()

    except Exception:
        conn.rollback()
        raise

    finally:
        cur.close()
        conn.close()


def init_auth_db() -> None:
    """Membuat tabel akun dan sesi login."""

    suffix = (
        " ENGINE=InnoDB"
        if DB_CONNECTION == "mysql"
        else ""
    )

    tables = [
        """
        CREATE TABLE IF NOT EXISTS app_users (
            id VARCHAR(32) PRIMARY KEY,
            name VARCHAR(80) NOT NULL,
            email VARCHAR(254) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            created_at BIGINT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS app_auth_sessions (
            token_hash VARCHAR(64) PRIMARY KEY,
            user_id VARCHAR(32) NOT NULL,
            expires_at BIGINT NOT NULL,
            FOREIGN KEY (user_id)
                REFERENCES app_users(id)
                ON DELETE CASCADE
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS app_auth_limits (
            bucket VARCHAR(64) PRIMARY KEY,
            attempts INTEGER NOT NULL,
            reset_at BIGINT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS app_password_resets (
            token_hash VARCHAR(64) PRIMARY KEY,
            user_id VARCHAR(32) NOT NULL,
            expires_at BIGINT NOT NULL,
            used_at BIGINT,
            FOREIGN KEY (user_id)
                REFERENCES app_users(id)
                ON DELETE CASCADE
        )
        """,
    ]

    with _db() as cur:
        for query in tables:
            cur.execute(query + suffix)


def _rate_limit(
    request: Request,
    action: str,
    email: str = "",
) -> None:
    """Membatasi percobaan autentikasi selama 10 menit."""

    ip = (
        request.client.host
        if request.client
        else "unknown"
    )

    bucket = hashlib.sha256(
        f"{action}:{ip}:{email}".encode()
    ).hexdigest()

    now = int(time.time())

    # Login / reset: maksimal 10 percobaan; lupa password: 5; register: 30.
    if action == "forgot_password":
        limit = 5
    elif action in ("login", "reset_password"):
        limit = 10
    else:
        limit = 30

    with _db(write=True) as cur:
        _sql(
            cur,
            """
            DELETE FROM app_auth_limits
            WHERE reset_at <= ?
            """,
            (now,),
        )

        insert = (
            "INSERT IGNORE"
            if DB_CONNECTION == "mysql"
            else "INSERT OR IGNORE"
        )

        _sql(
            cur,
            f"""
            {insert} INTO app_auth_limits
                (bucket, attempts, reset_at)
            VALUES (?, 0, ?)
            """,
            (bucket, now + 600),
        )

        suffix = (
            " FOR UPDATE"
            if DB_CONNECTION == "mysql"
            else ""
        )

        _sql(
            cur,
            """
            SELECT attempts, reset_at
            FROM app_auth_limits
            WHERE bucket = ?
            """ + suffix,
            (bucket,),
        )

        attempts, reset_at = cur.fetchone()

        if attempts >= limit:
            raise HTTPException(
                status_code=429,
                detail=(
                    "Terlalu banyak percobaan. "
                    "Coba lagi nanti."
                ),
                headers={
                    "Retry-After": str(
                        max(1, reset_at - now)
                    )
                },
            )

        _sql(
            cur,
            """
            UPDATE app_auth_limits
            SET attempts = attempts + 1
            WHERE bucket = ?
            """,
            (bucket,),
        )


class LoginRequest(BaseModel):
    email: str = Field(
        min_length=3,
        max_length=254,
    )

    password: str = Field(
        min_length=8,
        max_length=128,
    )

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str) -> str:
        value = value.strip().casefold()

        if not re.fullmatch(
            r"[^\s@]+@[^\s@]+\.[^\s@]+",
            value,
        ):
            raise ValueError("Format email tidak valid")

        return value


class RegisterRequest(LoginRequest):
    name: str = Field(
        min_length=2,
        max_length=80,
    )

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Nama minimal 2 karakter")

        return value


class ForgotPasswordRequest(BaseModel):
    email: str = Field(
        min_length=3,
        max_length=254,
    )

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str) -> str:
        value = value.strip().casefold()

        if not re.fullmatch(
            r"[^\s@]+@[^\s@]+\.[^\s@]+",
            value,
        ):
            raise ValueError("Format email tidak valid")

        return value


class ResetPasswordRequest(BaseModel):
    token: str = Field(
        min_length=16,
        max_length=256,
    )

    password: str = Field(
        min_length=8,
        max_length=128,
    )

    @field_validator("token")
    @classmethod
    def clean_token(cls, value: str) -> str:
        value = value.strip()

        if len(value) < 16:
            raise ValueError("Token reset tidak valid")

        return value


def _resolve_public_url(request: Request | None = None) -> str:
    """Menentukan URL publik aman untuk tautan reset password."""

    configured = os.getenv("APP_PUBLIC_URL", "").strip()
    if configured:
        return configured.rstrip("/")

    allowed_origins = {
        origin.strip().rstrip("/")
        for origin in os.getenv(
            "APP_ORIGINS",
            "https://karierai.my.id,https://www.karierai.my.id,http://localhost:5173,http://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    }

    if request is not None:
        origin = (request.headers.get("origin") or "").strip().rstrip("/")
        if origin in allowed_origins:
            return origin

    return "https://karierai.my.id"


def _build_reset_content(reset_link: str, token: str) -> tuple[str, str]:
    plain = (
        "Halo,\n\n"
        "Kami menerima permintaan untuk mengatur ulang password akun "
        "TemuKerja AI kamu.\n\n"
        f"Buka tautan berikut (berlaku 15 menit):\n{reset_link}\n\n"
        f"Atau masukkan kode reset ini di halaman Lupa Password:\n{token}\n\n"
        "Jika kamu tidak meminta reset password, abaikan email ini."
    )

    safe_link = html.escape(reset_link, quote=True)
    safe_token = html.escape(token)
    body_html = (
        "<div style=\"font-family:'Segoe UI',Arial,sans-serif;max-width:520px;"
        "margin:0 auto;padding:28px 24px;background:#f8f5f1;color:#161616;"
        "border-radius:16px;border:1px solid #e5d8ca;\">"
        "<p style=\"margin:0 0 8px;font-size:12px;letter-spacing:0.12em;"
        "text-transform:uppercase;color:#710014;font-weight:700;\">TemuKerja AI</p>"
        "<h2 style=\"margin:0 0 14px;font-size:22px;color:#161616;\">"
        "Reset Password Akunmu</h2>"
        "<p style=\"margin:0 0 20px;font-size:14px;line-height:1.65;color:#4a433e;\">"
        "Kami menerima permintaan untuk mengatur ulang password akun TemuKerja AI kamu. "
        "Tautan dan kode di bawah berlaku selama <strong>15 menit</strong>.</p>"
        f"<p style=\"margin:0 0 22px;\"><a href=\"{safe_link}\" "
        "style=\"display:inline-block;padding:12px 22px;background:#710014;"
        "color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;"
        "font-size:14px;\">Atur Ulang Password</a></p>"
        "<p style=\"margin:0 0 8px;font-size:12px;color:#615852;\">"
        "Atau masukkan kode reset ini secara manual:</p>"
        f"<p style=\"margin:0 0 20px;padding:12px 14px;background:#ffffff;"
        "border:1px solid #d9c7b5;border-radius:10px;font-family:monospace;"
        f"font-size:13px;word-break:break-all;color:#161616;\">{safe_token}</p>"
        "<p style=\"margin:0;font-size:12px;color:#615852;\">"
        "Jika kamu tidak meminta reset password, abaikan email ini.</p>"
        "</div>"
    )
    return plain, body_html


def _send_via_brevo_api(
    api_key: str,
    sender_raw: str,
    to_email: str,
    subject: str,
    plain_text: str,
    html_text: str,
) -> bool:
    """Mengirim email transaksional lewat Brevo HTTP API v3 (port 443)."""

    sender_name, sender_email = parseaddr(sender_raw)
    if not sender_email:
        sender_email = sender_raw.strip()
    if not sender_name:
        sender_name = os.getenv("BREVO_SENDER_NAME", "TemuKerja AI").strip() or "TemuKerja AI"

    payload = json.dumps(
        {
            "sender": {"name": sender_name, "email": sender_email},
            "to": [{"email": to_email}],
            "subject": subject,
            "textContent": plain_text,
            "htmlContent": html_text,
        }
    ).encode("utf-8")

    req = urllib.request.Request(
        "https://api.brevo.com/v3/smtp/email",
        data=payload,
        method="POST",
        headers={
            "accept": "application/json",
            "content-type": "application/json",
            "api-key": api_key,
        },
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            print(
                f"[AUTH][BREVO API] Email reset terkirim ke {to_email} "
                f"(status={resp.status}, resp={body})",
                flush=True,
            )
            return True
    except urllib.error.HTTPError as err:
        err_body = err.read().decode("utf-8", errors="replace")
        print(
            f"[AUTH][BREVO API ERROR] Gagal kirim ke {to_email} "
            f"(HTTP {err.code}): {err_body}",
            flush=True,
        )
        logger.error("Brevo API gagal (%s): %s", err.code, err_body)
        return False
    except Exception as err:
        print(
            f"[AUTH][BREVO API ERROR] Koneksi gagal ke Brevo untuk {to_email}: {err}",
            flush=True,
        )
        logger.exception("Gagal menghubungi Brevo API untuk %s", to_email)
        return False


def _deliver_reset_email(
    email: str,
    token: str,
    request: Request | None = None,
) -> None:
    """Mengirim tautan & kode reset password lewat Brevo API v3 atau SMTP."""

    base_url = _resolve_public_url(request)
    reset_link = f"{base_url}/forgot-password?token={token}"
    subject = "Reset Password Akun TemuKerja AI"
    plain_text, html_text = _build_reset_content(reset_link, token)

    brevo_api_key = os.getenv("BREVO_API_KEY", "").strip()
    smtp_host = (
        os.getenv("SMTP_HOST", "").strip()
        or os.getenv("MAIL_HOST", "").strip()
    )
    smtp_port = int(
        os.getenv("SMTP_PORT", "").strip()
        or os.getenv("MAIL_PORT", "").strip()
        or "587"
    )
    smtp_user = (
        os.getenv("SMTP_USER", "").strip()
        or os.getenv("MAIL_USERNAME", "").strip()
    )
    smtp_password = (
        os.getenv("SMTP_PASSWORD", "").strip()
        or os.getenv("MAIL_PASSWORD", "").strip()
    )
    sender = (
        os.getenv("BREVO_SENDER_EMAIL", "").strip()
        or os.getenv("SMTP_FROM", "").strip()
        or os.getenv("MAIL_FROM", "").strip()
        or os.getenv("MAIL_FROM_ADDRESS", "").strip()
    )

    # Jika user memasukkan Brevo API key (xkeysib-...) ke SMTP_PASSWORD,
    # otomatis arahkan ke Brevo HTTP API v3 (karena SMTP Brevo butuh xsmtpsib-...).
    if not brevo_api_key and smtp_password.startswith("xkeysib-"):
        brevo_api_key = smtp_password

    if brevo_api_key:
        if not sender:
            print(
                "[AUTH][BREVO ERROR] BREVO_SENDER_EMAIL / SMTP_FROM belum diatur. "
                "Isi dengan alamat email pengirim yang sudah diverifikasi di Brevo.",
                flush=True,
            )
            return

        _send_via_brevo_api(
            api_key=brevo_api_key,
            sender_raw=sender,
            to_email=email,
            subject=subject,
            plain_text=plain_text,
            html_text=html_text,
        )
        return

    if not smtp_host:
        print(
            f"[AUTH][MAIL] Reset password dibuat untuk {email}, tetapi "
            "BREVO_API_KEY dan SMTP_HOST belum diatur di file .env server.",
            flush=True,
        )
        logger.warning(
            "BREVO_API_KEY dan SMTP_HOST belum diatur; email reset untuk %s tidak dikirim.",
            email,
        )
        return

    if not sender:
        if smtp_user.endswith("@smtp-brevo.com"):
            print(
                "[AUTH][BREVO WARNING] SMTP_FROM belum diatur! "
                "Login SMTP Brevo (@smtp-brevo.com) tidak bisa dipakai sebagai "
                "alamat pengirim (From). Set SMTP_FROM ke email sender terverifikasi di Brevo.",
                flush=True,
            )
        sender = smtp_user or "noreply@karierai.my.id"

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = sender
    msg["To"] = email
    msg.set_content(plain_text)
    msg.add_alternative(html_text, subtype="html")

    try:
        if smtp_port == 465:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15) as server:
                if smtp_user:
                    server.login(smtp_user, smtp_password)
                server.send_message(msg)
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                server.ehlo()
                if os.getenv("SMTP_STARTTLS", "true").lower() != "false":
                    server.starttls()
                    server.ehlo()
                if smtp_user:
                    server.login(smtp_user, smtp_password)
                server.send_message(msg)

        print(
            f"[AUTH][SMTP] Email reset berhasil dikirim ke {email} "
            f"melalui {smtp_host}:{smtp_port} (from={sender})",
            flush=True,
        )
    except Exception as err:
        print(
            f"[AUTH][SMTP ERROR] Gagal kirim email ke {email} via "
            f"{smtp_host}:{smtp_port}: {err}",
            flush=True,
        )
        logger.exception("Gagal mengirim email reset password ke %s", email)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(
        bearer
    ),
) -> dict:
    """Mengambil akun berdasarkan token login."""

    error = HTTPException(
        status_code=401,
        detail="Silakan login terlebih dahulu.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
    ):
        raise error

    token = credentials.credentials

    if not 32 <= len(token) <= 128:
        raise error

    token_hash = hashlib.sha256(
        token.encode()
    ).hexdigest()

    with _db() as cur:
        _sql(
            cur,
            """
            SELECT u.id, u.name, u.email, u.created_at
            FROM app_auth_sessions s
            JOIN app_users u ON u.id = s.user_id
            WHERE s.token_hash = ?
              AND s.expires_at > ?
            """,
            (token_hash, int(time.time())),
        )

        row = cur.fetchone()

    if row is None:
        raise error

    return dict(
        zip(
            ("id", "name", "email", "created_at"),
            row,
        )
    )


@auth_router.post("/register", status_code=201)
def register(
    data: RegisterRequest,
    request: Request,
    response: Response,
):
    _rate_limit(request, "register")

    user_id = secrets.token_hex(16)
    created_at = int(time.time())
    password_hash = hasher.hash(data.password)

    try:
        with _db(write=True) as cur:
            _sql(
                cur,
                """
                INSERT INTO app_users
                    (id, name, email, password_hash, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    data.name,
                    data.email,
                    password_hash,
                    created_at,
                ),
            )

    except Exception as error:
        duplicate = (
            isinstance(error, sqlite3.IntegrityError)
            or getattr(error, "errno", None) == 1062
        )

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Email sudah terdaftar.",
            ) from error

        raise

    response.headers["Cache-Control"] = "no-store"

    return {
        "id": user_id,
        "name": data.name,
        "email": data.email,
        "created_at": created_at,
    }


@auth_router.post("/login")
def login(
    data: LoginRequest,
    request: Request,
    response: Response,
):
    _rate_limit(request, "login", data.email)

    with _db() as cur:
        _sql(
            cur,
            """
            SELECT id, name, email, created_at, password_hash
            FROM app_users
            WHERE email = ?
            """,
            (data.email,),
        )

        row = cur.fetchone()

    try:
        valid = hasher.verify(
            row[4] if row else DUMMY_HASH,
            data.password,
        )
    except (VerificationError, InvalidHashError):
        valid = False

    if row is None or not valid:
        raise HTTPException(
            status_code=401,
            detail="Email atau password salah.",
        )

    token = secrets.token_urlsafe(32)

    # Database menyimpan hash token login.
    token_hash = hashlib.sha256(
        token.encode()
    ).hexdigest()

    now = int(time.time())
    expires_at = now + TOKEN_TTL

    with _db(write=True) as cur:
        _sql(
            cur,
            """
            DELETE FROM app_auth_sessions
            WHERE expires_at <= ?
            """,
            (now,),
        )

        _sql(
            cur,
            """
            INSERT INTO app_auth_sessions
                (token_hash, user_id, expires_at)
            VALUES (?, ?, ?)
            """,
            (token_hash, row[0], expires_at),
        )

    response.headers["Cache-Control"] = "no-store"

    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_at": expires_at,
        "user": dict(
            zip(
                ("id", "name", "email", "created_at"),
                row[:4],
            )
        ),
    }


@auth_router.get("/me")
def me(
    response: Response,
    user: dict = Depends(get_current_user),
):
    response.headers["Cache-Control"] = "no-store"
    return user


@auth_router.post("/logout", status_code=204)
def logout(
    user: dict = Depends(get_current_user),
    credentials: HTTPAuthorizationCredentials | None = Depends(
        bearer
    ),
):
    if credentials is not None:
        token_hash = hashlib.sha256(
            credentials.credentials.encode()
        ).hexdigest()

        with _db(write=True) as cur:
            _sql(
                cur,
                """
                DELETE FROM app_auth_sessions
                WHERE token_hash = ?
                  AND user_id = ?
                """,
                (token_hash, user["id"]),
            )

    return Response(
        status_code=204,
        headers={"Cache-Control": "no-store"},
    )


@auth_router.post("/forgot-password")
def forgot_password(
    data: ForgotPasswordRequest,
    request: Request,
    response: Response,
):
    _rate_limit(request, "forgot_password", data.email)

    with _db() as cur:
        _sql(
            cur,
            """
            SELECT id
            FROM app_users
            WHERE email = ?
            """,
            (data.email,),
        )
        row = cur.fetchone()

    if row is not None:
        token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(
            token.encode()
        ).hexdigest()
        now = int(time.time())
        expires_at = now + RESET_TOKEN_TTL

        with _db(write=True) as cur:
            _sql(
                cur,
                """
                DELETE FROM app_password_resets
                WHERE user_id = ? OR expires_at <= ?
                """,
                (row[0], now),
            )

            _sql(
                cur,
                """
                INSERT INTO app_password_resets
                    (token_hash, user_id, expires_at, used_at)
                VALUES (?, ?, ?, NULL)
                """,
                (token_hash, row[0], expires_at),
            )

        _deliver_reset_email(data.email, token, request)

    response.headers["Cache-Control"] = "no-store"

    return {
        "message": (
            "Jika email terdaftar, tautan dan kode reset password "
            "telah dikirim ke kotak masukmu."
        ),
    }


@auth_router.post("/reset-password")
def reset_password(
    data: ResetPasswordRequest,
    request: Request,
    response: Response,
):
    _rate_limit(request, "reset_password")

    token_hash = hashlib.sha256(
        data.token.encode()
    ).hexdigest()
    now = int(time.time())

    with _db(write=True) as cur:
        _sql(
            cur,
            """
            SELECT user_id, expires_at, used_at
            FROM app_password_resets
            WHERE token_hash = ?
            """,
            (token_hash,),
        )
        row = cur.fetchone()

        if (
            row is None
            or row[2] is not None
            or row[1] <= now
        ):
            raise HTTPException(
                status_code=400,
                detail=(
                    "Token reset tidak valid atau sudah kedaluwarsa. "
                    "Minta tautan baru."
                ),
            )

        user_id = row[0]
        new_hash = hasher.hash(data.password)

        _sql(
            cur,
            """
            UPDATE app_users
            SET password_hash = ?
            WHERE id = ?
            """,
            (new_hash, user_id),
        )

        _sql(
            cur,
            """
            UPDATE app_password_resets
            SET used_at = ?
            WHERE token_hash = ?
            """,
            (now, token_hash),
        )

        # Cabut semua sesi aktif agar login ulang dengan password baru.
        _sql(
            cur,
            """
            DELETE FROM app_auth_sessions
            WHERE user_id = ?
            """,
            (user_id,),
        )

    response.headers["Cache-Control"] = "no-store"

    return {
        "message": (
            "Password berhasil diperbarui. "
            "Silakan masuk dengan password barumu."
        ),
    }