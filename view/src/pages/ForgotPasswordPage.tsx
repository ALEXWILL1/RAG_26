import {
    useEffect,
    useId,
    useRef,
    useState,
    type FormEvent,
} from "react";

import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    Eye,
    EyeOff,
    KeyRound,
    LoaderCircle,
    MailCheck,
    Moon,
    Sun,
} from "lucide-react";

import { BackgroundDecor, Brand } from "../components/common/BrandDecor";
import { Link, useRouter } from "../router";
import { api } from "../services/ragApi";

interface ForgotPasswordPageProps {
    theme: "light" | "dark";
    toggleTheme: () => void;
    onResetComplete: (message: string) => void;
}

const errorText = (error: unknown) =>
    error instanceof Error
        ? error.message
        : "Ada kendala. Silakan coba lagi.";

export default function ForgotPasswordPage({
    theme,
    toggleTheme,
    onResetComplete,
}: ForgotPasswordPageProps) {
    const { search, navigate } = useRouter();
    const params = new URLSearchParams(search);
    const urlToken = params.get("token")?.trim() ?? "";

    const [step, setStep] = useState<"request" | "sent" | "reset" | "done">(
        urlToken ? "reset" : "request",
    );
    const [email, setEmail] = useState("");
    const [tokenValue, setTokenValue] = useState(urlToken);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [info, setInfo] = useState("");
    const [resendCooldown, setResendCooldown] = useState(0);

    const [emailTouched, setEmailTouched] = useState(false);
    const [confirmTouched, setConfirmTouched] = useState(false);

    const emailId = useId();
    const emailHintId = useId();
    const emailErrorId = useId();
    const tokenId = useId();
    const tokenHintId = useId();
    const passwordId = useId();
    const passwordHintId = useId();
    const confirmId = useId();
    const confirmErrorId = useId();

    const emailRef = useRef<HTMLInputElement>(null);
    const tokenRef = useRef<HTMLInputElement>(null);
    const passwordRef = useRef<HTMLInputElement>(null);
    const confirmRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (urlToken) {
            setTokenValue(urlToken);
            setStep("reset");
            setError("");
        }
    }, [urlToken]);

    useEffect(() => {
        if (resendCooldown <= 0) return;

        const timer = setInterval(() => {
            setResendCooldown(prev => (prev > 1 ? prev - 1 : 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [resendCooldown]);

    const emailInvalid =
        emailTouched &&
        (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));

    const confirmMismatch =
        confirmTouched &&
        confirmPassword.length > 0 &&
        password !== confirmPassword;

    async function handleRequestSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;

        const cleanEmail = email.trim();
        if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            setEmailTouched(true);
            emailRef.current?.focus();
            return;
        }

        setBusy(true);
        setError("");

        try {
            const data = await api.forgotPassword(cleanEmail);
            setInfo(data.message);
            setStep("sent");
            setResendCooldown(60);
        } catch (err) {
            setError(errorText(err));
        } finally {
            setBusy(false);
        }
    }

    async function handleResend() {
        if (busy || resendCooldown > 0 || !email.trim()) return;

        setBusy(true);
        setError("");

        try {
            const data = await api.forgotPassword(email.trim());
            setInfo(data.message);
            setResendCooldown(60);
        } catch (err) {
            setError(errorText(err));
        } finally {
            setBusy(false);
        }
    }

    async function handleResetSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;

        const cleanToken = tokenValue.trim();
        if (cleanToken.length < 16) {
            setError("Kode reset tidak valid. Periksa kembali kode dari emailmu.");
            tokenRef.current?.focus();
            return;
        }

        if (password.length < 8) {
            setError("Password baru minimal 8 karakter.");
            passwordRef.current?.focus();
            return;
        }

        if (password !== confirmPassword) {
            setConfirmTouched(true);
            setError("Konfirmasi password belum cocok dengan password barumu.");
            confirmRef.current?.focus();
            return;
        }

        setBusy(true);
        setError("");

        try {
            const data = await api.resetPassword(cleanToken, password);
            setInfo(data.message);
            setStep("done");
        } catch (err) {
            setError(errorText(err));
        } finally {
            setBusy(false);
        }
    }

    function goToLoginAfterReset() {
        onResetComplete(
            info ||
                "Password berhasil diperbarui. Silakan masuk dengan password barumu.",
        );
        navigate("/login");
    }

    return (
        <main className="auth-page tk-auth">
            <div className="tk-grain" aria-hidden="true" />
            <BackgroundDecor />

            <section className="tk-auth-art">
                <Link
                    to="/"
                    className="brand-link"
                    aria-label="Kembali ke beranda TemuKerja AI"
                >
                    <Brand />
                </Link>

                <div className="tk-auth-copy">
                    <span className="eyebrow-pill">PEMULIHAN AKUN</span>
                    <h1 className="tk-welcome-left">
                        <span>Pulihkan</span>
                        <em>aksesmu.</em>
                    </h1>
                    <p className="tk-auth-sub">
                        Atur ulang password dengan aman—seluruh sesi lama akan
                        otomatis dicabut saat password diperbarui.
                    </p>
                </div>

                <Link to="/" className="auth-art-back">
                    <ArrowLeft size={15} strokeWidth={1.7} aria-hidden="true" />
                    Kembali ke beranda
                </Link>
            </section>

            <section className="auth-form-section">
                <button
                    className="icon-button auth-theme"
                    type="button"
                    aria-label={
                        theme === "light"
                            ? "Aktifkan tema gelap"
                            : "Aktifkan tema terang"
                    }
                    onClick={toggleTheme}
                >
                    {theme === "light" ? (
                        <Moon size={19} strokeWidth={1.65} aria-hidden="true" />
                    ) : (
                        <Sun size={19} strokeWidth={1.65} aria-hidden="true" />
                    )}
                </button>

                <div className="bezel-shell auth-bezel">
                <div className="bezel-core auth-form-wrap">
                    <div className="auth-mobile-brand">
                        <Link
                            to="/"
                            className="brand-link"
                            aria-label="Kembali ke beranda TemuKerja AI"
                        >
                            <Brand />
                        </Link>
                    </div>

                    {step === "request" && (
                        <>
                            <span className="auth-step-icon" aria-hidden="true">
                                <KeyRound size={20} />
                            </span>

                            <h2 className="auth-heading-compact">
                                LUPA PASSWORD
                            </h2>

                            <p className="muted">
                                Masukkan email akunmu. Kami akan mengirimkan
                                tautan dan kode untuk mengatur ulang password.
                            </p>

                            {error && (
                                <p className="error-box" role="alert">
                                    {error}
                                </p>
                            )}

                            <form
                                onSubmit={handleRequestSubmit}
                                className="auth-form"
                                noValidate
                            >
                                <div className="auth-field">
                                    <label htmlFor={emailId}>Email</label>
                                    <span
                                        id={emailHintId}
                                        className="field-hint"
                                    >
                                        Gunakan format nama@email.com yang
                                        terdaftar.
                                    </span>
                                    <input
                                        ref={emailRef}
                                        id={emailId}
                                        name="email"
                                        type="email"
                                        autoComplete="email"
                                        autoCorrect="off"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        enterKeyHint="send"
                                        value={email}
                                        onChange={e => {
                                            setEmail(e.target.value);
                                            if (error) setError("");
                                        }}
                                        onBlur={() => setEmailTouched(true)}
                                        aria-invalid={
                                            emailInvalid ? "true" : "false"
                                        }
                                        aria-describedby={
                                            emailInvalid
                                                ? `${emailHintId} ${emailErrorId}`
                                                : emailHintId
                                        }
                                        maxLength={254}
                                        required
                                        placeholder="nama@email.com"
                                        disabled={busy}
                                    />
                                    {emailInvalid && (
                                        <span
                                            id={emailErrorId}
                                            className="field-error"
                                            role="alert"
                                        >
                                            Masukkan alamat email yang valid,
                                            misalnya nama@email.com.
                                        </span>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    className="cta-pill auth-submit"
                                    disabled={busy}
                                >
                                    {busy ? (
                                        <LoaderCircle
                                            className="spin"
                                            size={19}
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <>
                                            <span>Kirim instruksi reset</span>
                                            <span
                                                className="cta-pill-chip"
                                                aria-hidden="true"
                                            >
                                                <ArrowRight
                                                    size={15}
                                                    strokeWidth={1.8}
                                                />
                                            </span>
                                        </>
                                    )}
                                </button>
                            </form>

                            <div className="auth-secondary-links">
                                <button
                                    type="button"
                                    className="auth-text-action"
                                    disabled={busy}
                                    onClick={() => {
                                        setStep("reset");
                                        setError("");
                                    }}
                                >
                                    Sudah punya kode reset?
                                </button>

                                <Link to="/login" className="auth-back-link">
                                    <ArrowLeft size={15} aria-hidden="true" />
                                    Kembali ke halaman masuk
                                </Link>
                            </div>
                        </>
                    )}

                    {step === "sent" && (
                        <>
                            <span className="auth-step-icon" aria-hidden="true">
                                <MailCheck size={22} />
                            </span>

                            <h2 className="auth-heading-compact">
                                PERIKSA EMAILMU
                            </h2>

                            <p className="muted">
                                {info ||
                                    "Jika email terdaftar, tautan dan kode reset password telah dikirim."}
                            </p>

                            <p className="notice" role="status">
                                Dikirim ke <strong>{email.trim()}</strong>.
                                Tautan berlaku selama 15 menit. Cek juga folder
                                spam jika belum terlihat.
                            </p>

                            {error && (
                                <p className="error-box" role="alert">
                                    {error}
                                </p>
                            )}

                            <div className="auth-stack-actions">
                                <button
                                    type="button"
                                    className="cta-pill auth-submit"
                                    onClick={() => {
                                        setStep("reset");
                                        setError("");
                                    }}
                                >
                                    <span>Masukkan kode reset</span>
                                    <span
                                        className="cta-pill-chip"
                                        aria-hidden="true"
                                    >
                                        <ArrowRight
                                            size={15}
                                            strokeWidth={1.8}
                                        />
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    className="cta-ghost auth-full-btn"
                                    disabled={busy || resendCooldown > 0}
                                    onClick={handleResend}
                                >
                                    {busy ? (
                                        <LoaderCircle
                                            className="spin"
                                            size={17}
                                            aria-hidden="true"
                                        />
                                    ) : resendCooldown > 0 ? (
                                        `Kirim ulang dalam ${resendCooldown} dtk`
                                    ) : (
                                        "Kirim ulang instruksi"
                                    )}
                                </button>
                            </div>

                            <div className="auth-secondary-links">
                                <button
                                    type="button"
                                    className="auth-text-action"
                                    onClick={() => {
                                        setStep("request");
                                        setError("");
                                    }}
                                >
                                    Ganti alamat email
                                </button>

                                <Link to="/login" className="auth-back-link">
                                    <ArrowLeft size={15} aria-hidden="true" />
                                    Kembali ke halaman masuk
                                </Link>
                            </div>
                        </>
                    )}

                    {step === "reset" && (
                        <>
                            <span className="auth-step-icon" aria-hidden="true">
                                <KeyRound size={20} />
                            </span>

                            <h2 className="auth-heading-compact">
                                PASSWORD BARU
                            </h2>

                            <p className="muted">
                                Masukkan kode reset dari emailmu dan buat
                                password baru yang aman.
                            </p>

                            {error && (
                                <p className="error-box" role="alert">
                                    {error}
                                </p>
                            )}

                            <form
                                onSubmit={handleResetSubmit}
                                className="auth-form"
                                noValidate
                            >
                                <div className="auth-field">
                                    <label htmlFor={tokenId}>Kode reset</label>
                                    <span
                                        id={tokenHintId}
                                        className="field-hint"
                                    >
                                        Tempel kode dari tautan email reset
                                        password.
                                    </span>
                                    <input
                                        ref={tokenRef}
                                        id={tokenId}
                                        name="token"
                                        type="text"
                                        autoComplete="one-time-code"
                                        autoCorrect="off"
                                        autoCapitalize="none"
                                        spellCheck={false}
                                        enterKeyHint="next"
                                        value={tokenValue}
                                        onChange={e => {
                                            setTokenValue(e.target.value);
                                            if (error) setError("");
                                        }}
                                        aria-describedby={tokenHintId}
                                        minLength={16}
                                        maxLength={256}
                                        required
                                        placeholder="Tempel kode reset di sini"
                                        disabled={busy}
                                    />
                                </div>

                                <div className="auth-field">
                                    <label htmlFor={passwordId}>
                                        Password baru
                                    </label>
                                    <span
                                        id={passwordHintId}
                                        className="field-hint"
                                    >
                                        Minimal 8 karakter.
                                    </span>
                                    <div className="password-field">
                                        <input
                                            ref={passwordRef}
                                            id={passwordId}
                                            name="password"
                                            type={
                                                showPassword
                                                    ? "text"
                                                    : "password"
                                            }
                                            autoComplete="new-password"
                                            enterKeyHint="next"
                                            value={password}
                                            onChange={e => {
                                                setPassword(e.target.value);
                                                if (error) setError("");
                                            }}
                                            aria-describedby={passwordHintId}
                                            minLength={8}
                                            maxLength={128}
                                            required
                                            placeholder="Minimal 8 karakter"
                                            disabled={busy}
                                        />

                                        <button
                                            type="button"
                                            className="icon-button"
                                            aria-pressed={showPassword}
                                            aria-label={
                                                showPassword
                                                    ? "Sembunyikan password baru"
                                                    : "Tampilkan password baru"
                                            }
                                            onClick={() =>
                                                setShowPassword(!showPassword)
                                            }
                                        >
                                            {showPassword ? (
                                                <EyeOff
                                                    size={18}
                                                    aria-hidden="true"
                                                />
                                            ) : (
                                                <Eye
                                                    size={18}
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="auth-field">
                                    <label htmlFor={confirmId}>
                                        Konfirmasi password baru
                                    </label>
                                    <div className="password-field">
                                        <input
                                            ref={confirmRef}
                                            id={confirmId}
                                            name="confirmPassword"
                                            type={
                                                showConfirm
                                                    ? "text"
                                                    : "password"
                                            }
                                            autoComplete="new-password"
                                            enterKeyHint="done"
                                            value={confirmPassword}
                                            onChange={e => {
                                                setConfirmPassword(
                                                    e.target.value,
                                                );
                                                if (error) setError("");
                                            }}
                                            onBlur={() =>
                                                setConfirmTouched(true)
                                            }
                                            aria-invalid={
                                                confirmMismatch
                                                    ? "true"
                                                    : "false"
                                            }
                                            aria-describedby={
                                                confirmMismatch
                                                    ? confirmErrorId
                                                    : undefined
                                            }
                                            minLength={8}
                                            maxLength={128}
                                            required
                                            placeholder="Ulangi password baru"
                                            disabled={busy}
                                        />

                                        <button
                                            type="button"
                                            className="icon-button"
                                            aria-pressed={showConfirm}
                                            aria-label={
                                                showConfirm
                                                    ? "Sembunyikan konfirmasi password"
                                                    : "Tampilkan konfirmasi password"
                                            }
                                            onClick={() =>
                                                setShowConfirm(!showConfirm)
                                            }
                                        >
                                            {showConfirm ? (
                                                <EyeOff
                                                    size={18}
                                                    aria-hidden="true"
                                                />
                                            ) : (
                                                <Eye
                                                    size={18}
                                                    aria-hidden="true"
                                                />
                                            )}
                                        </button>
                                    </div>
                                    {confirmMismatch && (
                                        <span
                                            id={confirmErrorId}
                                            className="field-error"
                                            role="alert"
                                        >
                                            Konfirmasi password harus sama
                                            dengan password baru.
                                        </span>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    className="cta-pill auth-submit"
                                    disabled={busy}
                                >
                                    {busy ? (
                                        <LoaderCircle
                                            className="spin"
                                            size={19}
                                            aria-hidden="true"
                                        />
                                    ) : (
                                        <>
                                            <span>Simpan password baru</span>
                                            <span
                                                className="cta-pill-chip"
                                                aria-hidden="true"
                                            >
                                                <ArrowRight
                                                    size={15}
                                                    strokeWidth={1.8}
                                                />
                                            </span>
                                        </>
                                    )}
                                </button>
                            </form>

                            <div className="auth-secondary-links">
                                <button
                                    type="button"
                                    className="auth-text-action"
                                    disabled={busy}
                                    onClick={() => {
                                        setStep("request");
                                        setError("");
                                    }}
                                >
                                    Minta kode reset baru
                                </button>

                                <Link to="/login" className="auth-back-link">
                                    <ArrowLeft size={15} aria-hidden="true" />
                                    Kembali ke halaman masuk
                                </Link>
                            </div>
                        </>
                    )}

                    {step === "done" && (
                        <>
                            <span className="auth-step-icon" aria-hidden="true">
                                <CheckCircle2 size={22} />
                            </span>

                            <h2 className="auth-heading-compact">
                                PASSWORD DIPERBARUI
                            </h2>

                            <p className="muted">
                                {info ||
                                    "Password akunmu sudah berhasil diperbarui. Kamu sekarang dapat masuk kembali."}
                            </p>

                            <div className="auth-stack-actions">
                                <button
                                    type="button"
                                    className="cta-pill auth-submit"
                                    onClick={goToLoginAfterReset}
                                >
                                    <span>Masuk sekarang</span>
                                    <span
                                        className="cta-pill-chip"
                                        aria-hidden="true"
                                    >
                                        <ArrowRight
                                            size={15}
                                            strokeWidth={1.8}
                                        />
                                    </span>
                                </button>
                            </div>
                        </>
                    )}
                </div>
                </div>
            </section>
        </main>
    );
}
