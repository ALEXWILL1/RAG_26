import { useEffect, useState } from "react";
import {
    ArrowRight,
    ArrowUpRight,
    BriefcaseBusiness,
    Check,
    Compass,
    Database,
    ExternalLink,
    FileText,
    MessageSquare,
    Moon,
    Search,
    Sparkles,
    Sun,
    Zap,
} from "lucide-react";

import { BackgroundDecor, Brand } from "../components/common/BrandDecor";
import { useScrollReveal } from "../hooks/useScrollReveal";
import { Link, useRouter } from "../router";
import type { User } from "../services/ragApi";

interface LandingPageProps {
    theme: "light" | "dark";
    toggleTheme: () => void;
    user: User | null;
    onTryPrompt: (prompt: string) => void;
}

const PREVIEW_SCENARIOS = [
    {
        id: "loker",
        label: "Lowongan Drafter",
        userText: "Cari lowongan drafter di Jakarta yang cocok untuk fresh graduate.",
        reply:
            "Ini dua posisi drafter di Jakarta yang paling relevan dari indeks lowongan saat ini. Cek detail kualifikasi dan lamar lewat tautan sumbernya:",
        sources: [
            {
                posisi: "Junior CAD Drafter",
                perusahaan: "PT Konstruksi Nusantara",
                lokasi: "Jakarta Selatan",
            },
            {
                posisi: "Architectural Drafter",
                perusahaan: "Studio Ruang Karya",
                lokasi: "Jakarta Pusat",
            },
        ],
    },
    {
        id: "cv",
        label: "Review CV ATS",
        userText: "Bagaimana merapikan CV lulusan teknik sipil agar lolos skrining ATS?",
        reply:
            "Pakai satu kolom tanpa tabel rumit, tulis ringkasan 2 baris sesuai posisi incaran, lalu cantumkan perangkat lunak seperti AutoCAD, SAP2000, atau RAB dalam poin hasil kerja yang terukur.",
        sources: [],
    },
    {
        id: "interview",
        label: "Latihan Interview",
        userText: "Bantu aku latihan menjawab pertanyaan pengalaman proyek saat interview engineer.",
        reply:
            "Gunakan pola STAR singkat: sebutkan lingkup proyek, peran spesifikmu, kendala teknis yang muncul, dan hasil akhirnya dalam 60–90 detik. Mau kita mulai dari pertanyaan pertama?",
        sources: [],
    },
] as const;

const WORKFLOW_STEPS = [
    {
        code: "01",
        title: "Daftar dengan email aktif",
        body: "Buat akun pribadi untuk menyimpan seluruh percakapan pencarian kerjamu di satu tempat.",
    },
    {
        code: "02",
        title: "Tulis posisi, kota, atau kendala karier",
        body: "Tanyakan lowongan spesifik, perbaikan CV ATS, atau simulasi jawaban wawancara dalam bahasa sehari-hari.",
    },
    {
        code: "03",
        title: "Buka sumber lowongan langsung",
        body: "Tinjau ringkasan singkat dari asisten lalu klik kartu sumber untuk mengecek persyaratan asli.",
    },
];

const SAMPLE_PROMPTS = [
    {
        icon: BriefcaseBusiness,
        title: "Cari lowongan spesifik",
        text: "Cari lowongan drafter di Jakarta",
    },
    {
        icon: Compass,
        title: "Susun arah karier",
        text: "Aku lulusan teknik sipil. Bagaimana memulai karierku?",
    },
    {
        icon: FileText,
        title: "Perbaiki CV ATS",
        text: "Bagaimana membuat CV yang ATS friendly?",
    },
    {
        icon: MessageSquare,
        title: "Latihan wawancara",
        text: "Bantu aku berlatih interview untuk posisi engineer",
    },
];

export default function LandingPage({
    theme,
    toggleTheme,
    user,
    onTryPrompt,
}: LandingPageProps) {
    const { navigate } = useRouter();
    const pageRef = useScrollReveal<HTMLDivElement>();
    const [activeScenarioId, setActiveScenarioId] = useState<string>("loker");
    const [navOpen, setNavOpen] = useState(false);

    const activeScenario =
        PREVIEW_SCENARIOS.find(s => s.id === activeScenarioId) ??
        PREVIEW_SCENARIOS[0];

    useEffect(() => {
        if (!navOpen) return;

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setNavOpen(false);
        };

        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKeyDown);

        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [navOpen]);

    function handlePromptClick(prompt: string) {
        onTryPrompt(prompt);
        navigate(user ? "/chat" : "/login");
    }

    return (
        <div ref={pageRef} className="landing-page">
            <div className="tk-grain" aria-hidden="true" />

            <a href="#konten-utama" className="skip-link">
                Lewati ke konten utama
            </a>

            <header className="island-nav-shell">
                <div className="island-nav">
                    <Link
                        to="/"
                        className="brand-link"
                        aria-label="Beranda TemuKerja AI"
                        onClick={() => setNavOpen(false)}
                    >
                        <Brand />
                    </Link>

                    <nav className="island-nav-links" aria-label="Navigasi utama">
                        <a href="#kemampuan">Kemampuan</a>
                        <a href="#cara-kerja">Cara kerja</a>
                        <a href="#coba-tanya">Contoh tanya</a>
                    </nav>

                    <div className="island-nav-actions">
                        <button
                            type="button"
                            className="icon-button theme-toggle"
                            aria-label={
                                theme === "light"
                                    ? "Aktifkan tema gelap"
                                    : "Aktifkan tema terang"
                            }
                            onClick={toggleTheme}
                        >
                            {theme === "light" ? (
                                <Moon
                                    size={18}
                                    strokeWidth={1.65}
                                    aria-hidden="true"
                                />
                            ) : (
                                <Sun
                                    size={18}
                                    strokeWidth={1.65}
                                    aria-hidden="true"
                                />
                            )}
                        </button>

                        {user ? (
                            <Link to="/chat" className="cta-pill cta-pill-sm">
                                <span>Buka ruang kerja</span>
                                <span className="cta-pill-chip" aria-hidden="true">
                                    <ArrowUpRight size={14} strokeWidth={1.8} />
                                </span>
                            </Link>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    className="island-text-link"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    to="/register"
                                    className="cta-pill cta-pill-sm"
                                >
                                    <span>Buat akun</span>
                                    <span
                                        className="cta-pill-chip"
                                        aria-hidden="true"
                                    >
                                        <ArrowUpRight
                                            size={14}
                                            strokeWidth={1.8}
                                        />
                                    </span>
                                </Link>
                            </>
                        )}

                        <button
                            type="button"
                            className={`hamburger-btn ${navOpen ? "is-open" : ""}`}
                            aria-label={navOpen ? "Tutup menu" : "Buka menu"}
                            aria-expanded={navOpen}
                            aria-controls="mobile-nav-drawer"
                            onClick={() => setNavOpen(prev => !prev)}
                        >
                            <span />
                            <span />
                        </button>
                    </div>
                </div>
            </header>

            <div
                id="mobile-nav-drawer"
                className={`mobile-nav-overlay ${navOpen ? "is-open" : ""}`}
                aria-hidden={!navOpen}
            >
                <nav className="mobile-nav-list" aria-label="Menu seluler">
                    <a
                        href="#kemampuan"
                        tabIndex={navOpen ? 0 : -1}
                        onClick={() => setNavOpen(false)}
                    >
                        Kemampuan
                    </a>
                    <a
                        href="#cara-kerja"
                        tabIndex={navOpen ? 0 : -1}
                        onClick={() => setNavOpen(false)}
                    >
                        Cara kerja
                    </a>
                    <a
                        href="#coba-tanya"
                        tabIndex={navOpen ? 0 : -1}
                        onClick={() => setNavOpen(false)}
                    >
                        Contoh tanya
                    </a>
                    <div className="mobile-nav-cta">
                        {user ? (
                            <Link
                                to="/chat"
                                className="cta-pill"
                                tabIndex={navOpen ? 0 : -1}
                                onClick={() => setNavOpen(false)}
                            >
                                <span>Buka ruang kerja</span>
                                <span className="cta-pill-chip" aria-hidden="true">
                                    <ArrowUpRight size={16} strokeWidth={1.8} />
                                </span>
                            </Link>
                        ) : (
                            <>
                                <Link
                                    to="/register"
                                    className="cta-pill"
                                    tabIndex={navOpen ? 0 : -1}
                                    onClick={() => setNavOpen(false)}
                                >
                                    <span>Buat akun gratis</span>
                                    <span
                                        className="cta-pill-chip"
                                        aria-hidden="true"
                                    >
                                        <ArrowUpRight
                                            size={16}
                                            strokeWidth={1.8}
                                        />
                                    </span>
                                </Link>
                                <Link
                                    to="/login"
                                    className="cta-ghost"
                                    tabIndex={navOpen ? 0 : -1}
                                    onClick={() => setNavOpen(false)}
                                >
                                    Masuk ke akun
                                </Link>
                            </>
                        )}
                    </div>
                </nav>
            </div>

            <main id="konten-utama">
                <section className="hero-stage" data-enter="true">
                    <BackgroundDecor />

                    <div className="landing-wrap hero-layout">
                        <div className="hero-editorial">
                            <span className="eyebrow-pill">
                                <span className="eyebrow-dot" aria-hidden="true" />
                                RAG LOWONGAN · 100 PESAN GRATIS PER SIKLUS
                            </span>

                            <h1>
                                Asisten lowongan AI
                                <em>untuk cari kerja di Indonesia.</em>
                            </h1>

                            <p className="hero-lead">
                                Cari posisi yang relevan langsung dari data
                                lowongan terindeks beserta tautan aslinya,
                                rapikan CV ATS, dan latih wawancara dalam satu
                                ruang percakapan.
                            </p>

                            <div className="hero-actions">
                                <Link
                                    to={user ? "/chat" : "/register"}
                                    className="cta-pill"
                                >
                                    <span>
                                        {user
                                            ? "Buka ruang kerja"
                                            : "Buat akun gratis"}
                                    </span>
                                    <span className="cta-pill-chip" aria-hidden="true">
                                        <ArrowUpRight
                                            size={16}
                                            strokeWidth={1.8}
                                        />
                                    </span>
                                </Link>

                                {!user && (
                                    <Link to="/login" className="cta-ghost">
                                        Masuk ke akun
                                    </Link>
                                )}
                            </div>
                        </div>

                        <div className="bezel-shell hero-frame-shell">
                            <div
                                className="bezel-core hero-app-frame"
                                aria-label="Pratinjau ruang kerja TemuKerja AI"
                            >
                                <div className="app-frame-bar">
                                    <div className="app-frame-meta">
                                        <span className="app-frame-dot" />
                                        <span>TEMUKERJA / RUANG KERJA</span>
                                    </div>

                                    <div
                                        className="app-frame-tabs"
                                        role="tablist"
                                        aria-label="Skenario pratinjau"
                                    >
                                        {PREVIEW_SCENARIOS.map(item => (
                                            <button
                                                key={item.id}
                                                type="button"
                                                role="tab"
                                                aria-selected={
                                                    activeScenario.id === item.id
                                                }
                                                className={`app-frame-tab ${
                                                    activeScenario.id === item.id
                                                        ? "is-active"
                                                        : ""
                                                }`}
                                                onClick={() =>
                                                    setActiveScenarioId(item.id)
                                                }
                                            >
                                                {item.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="app-frame-body" role="tabpanel">
                                    <div className="preview-bubble-user">
                                        <span className="preview-author">
                                            Kamu
                                        </span>
                                        <p>{activeScenario.userText}</p>
                                    </div>

                                    <div className="preview-bubble-ai">
                                        <span
                                            className="message-logo"
                                            aria-hidden="true"
                                        >
                                            <Sparkles
                                                size={16}
                                                strokeWidth={1.65}
                                            />
                                        </span>

                                        <div className="preview-ai-col">
                                            <span className="preview-author">
                                                TemuKerja
                                            </span>
                                            <p>{activeScenario.reply}</p>

                                            {activeScenario.sources.length >
                                                0 && (
                                                <div className="preview-sources">
                                                    <span className="source-label">
                                                        SUMBER LOWONGAN
                                                    </span>
                                                    {activeScenario.sources.map(
                                                        src => (
                                                            <div
                                                                key={src.posisi}
                                                                className="source-card preview-source-item"
                                                            >
                                                                <BriefcaseBusiness
                                                                    size={16}
                                                                    strokeWidth={
                                                                        1.65
                                                                    }
                                                                    aria-hidden="true"
                                                                />
                                                                <span>
                                                                    <strong>
                                                                        {
                                                                            src.posisi
                                                                        }
                                                                    </strong>
                                                                    <small>
                                                                        {
                                                                            src.perusahaan
                                                                        }
                                                                        {" · "}
                                                                        {
                                                                            src.lokasi
                                                                        }
                                                                    </small>
                                                                </span>
                                                                <ExternalLink
                                                                    size={14}
                                                                    strokeWidth={
                                                                        1.65
                                                                    }
                                                                    aria-hidden="true"
                                                                />
                                                            </div>
                                                        ),
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="app-frame-foot">
                                    <span className="app-frame-hint">
                                        <Sparkles
                                            size={13}
                                            strokeWidth={1.65}
                                            aria-hidden="true"
                                        />
                                        Tautan berasal dari indeks lowongan
                                    </span>
                                    <button
                                        type="button"
                                        className="app-frame-try"
                                        onClick={() =>
                                            handlePromptClick(
                                                activeScenario.userText,
                                            )
                                        }
                                    >
                                        Coba prompt ini
                                        <ArrowRight
                                            size={14}
                                            strokeWidth={1.75}
                                            aria-hidden="true"
                                        />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="kemampuan" className="landing-band">
                    <div className="landing-wrap">
                        <div className="band-head" data-reveal="">
                            <span className="eyebrow-pill">KEMAMPUAN INTI</span>
                            <h2>
                                Pencarian lowongan dan bimbingan karier
                                <em>dalam satu sistem.</em>
                            </h2>
                            <p className="muted">
                                Setiap rekomendasi lowongan ditarik dari data
                                terindeks sehingga nama posisi, lokasi, dan
                                tautan sumber dapat langsung kamu periksa.
                            </p>
                        </div>

                        <div className="bento-grid">
                            <article
                                className="bezel-shell bento-span-7"
                                data-reveal=""
                            >
                                <div className="bezel-core bento-card">
                                    <div className="bento-copy">
                                        <span className="bento-tag">
                                            RETRIEVAL-AUGMENTED
                                        </span>
                                        <h3>
                                            Menemukan lowongan dengan tautan
                                            sumber asli
                                        </h3>
                                        <p className="muted">
                                            Pertanyaanmu dicocokkan dengan
                                            vektor deskripsi lowongan di
                                            ChromaDB agar hasil tetap relevan
                                            dan tidak mengarang tautan.
                                        </p>
                                    </div>

                                    <div
                                        className="rag-diagram"
                                        aria-hidden="true"
                                    >
                                        <div className="rag-node">
                                            <Search size={15} strokeWidth={1.65} />
                                            <span>Pertanyaan</span>
                                        </div>

                                        <div className="rag-wire">
                                            <i />
                                        </div>

                                        <div className="rag-node rag-node-hub">
                                            <Database
                                                size={16}
                                                strokeWidth={1.65}
                                            />
                                            <span>Indeks RAG</span>
                                        </div>

                                        <div className="rag-wire">
                                            <i />
                                        </div>

                                        <div className="rag-lanes">
                                            <span>Posisi cocok</span>
                                            <span>Lokasi & syarat</span>
                                            <span>Tautan sumber</span>
                                        </div>
                                    </div>
                                </div>
                            </article>

                            <article
                                className="bezel-shell bento-span-5"
                                data-reveal=""
                            >
                                <div className="bezel-core bento-card">
                                    <div className="bento-copy">
                                        <span className="bento-tag">
                                            REVIEW CV
                                        </span>
                                        <h3>
                                            Menyusun ulang CV agar terbaca ATS
                                        </h3>
                                        <p className="muted">
                                            Rapikan poin pencapaian dan kata
                                            kunci posisi tanpa mengubah fakta
                                            pengalamanmu.
                                        </p>
                                    </div>

                                    <ul
                                        className="mini-checklist"
                                        aria-hidden="true"
                                    >
                                        <li>
                                            <span className="mini-check">
                                                <Check
                                                    size={12}
                                                    strokeWidth={2.2}
                                                />
                                            </span>
                                            Struktur satu kolom rapi
                                        </li>
                                        <li>
                                            <span className="mini-check">
                                                <Check
                                                    size={12}
                                                    strokeWidth={2.2}
                                                />
                                            </span>
                                            Kata kunci peran terpetakan
                                        </li>
                                        <li>
                                            <span className="mini-check">
                                                <Check
                                                    size={12}
                                                    strokeWidth={2.2}
                                                />
                                            </span>
                                            Poin pengalaman ringkas & terukur
                                        </li>
                                    </ul>
                                </div>
                            </article>

                            <article
                                className="bezel-shell bento-span-5"
                                data-reveal=""
                            >
                                <div className="bezel-core bento-card">
                                    <div className="bento-copy">
                                        <span className="bento-tag">
                                            INTERVIEW & ARAH KARIER
                                        </span>
                                        <h3>
                                            Melatih jawaban wawancara sesuai
                                            bidang
                                        </h3>
                                        <p className="muted">
                                            Simulasikan tanya jawab HR maupun
                                            teknis dan bangun peta belajar dari
                                            latar pendidikanmu.
                                        </p>
                                    </div>

                                    <div
                                        className="mini-thread"
                                        aria-hidden="true"
                                    >
                                        <div className="mini-thread-q">
                                            “Ceritakan proyek terberatmu saat
                                            kuliah.”
                                        </div>
                                        <div className="mini-thread-a">
                                            <span>Saran pola STAR</span>
                                            <small>
                                                Fokus pada peranmu, kendala
                                                utama, dan hasil terukur dalam
                                                60 detik.
                                            </small>
                                        </div>
                                    </div>
                                </div>
                            </article>

                            <article
                                className="bezel-shell bento-span-7"
                                data-reveal=""
                            >
                                <div className="bezel-core bento-card bento-card-split">
                                    <div className="bento-copy">
                                        <span className="bento-tag">
                                            RUANG KERJA PRIBADI
                                        </span>
                                        <h3>
                                            Riwayat tersimpan dan kuota pesan
                                            transparan
                                        </h3>
                                        <p className="muted">
                                            Cari ulang diskusi lama, ubah judul
                                            topik, dan pantau sisa 100 pesan per
                                            siklus dengan pengisian ulang
                                            otomatis dalam 10 menit.
                                        </p>
                                    </div>

                                    <div
                                        className="mini-quota-widget"
                                        aria-hidden="true"
                                    >
                                        <div className="quota-title">
                                            <span>
                                                <Zap
                                                    size={14}
                                                    strokeWidth={1.75}
                                                />
                                                Kuota AI
                                            </span>
                                            <strong>100%</strong>
                                        </div>
                                        <div className="quota-meter">
                                            <i style={{ width: "86%" }} />
                                        </div>
                                        <small>
                                            86 dari 100 pesan tersisa · isi
                                            ulang otomatis 10 menit
                                        </small>
                                    </div>
                                </div>
                            </article>
                        </div>
                    </div>
                </section>

                <section
                    id="cara-kerja"
                    className="landing-band landing-band-tinted"
                >
                    <div className="landing-wrap">
                        <div className="band-head" data-reveal="">
                            <span className="eyebrow-pill">CARA KERJA</span>
                            <h2>
                                Tiga langkah menuju
                                <em>peluang berikutnya.</em>
                            </h2>
                        </div>

                        <ol className="steps-rail">
                            {WORKFLOW_STEPS.map(step => (
                                <li
                                    key={step.code}
                                    className="bezel-shell"
                                    data-reveal=""
                                >
                                    <div className="bezel-core step-tile">
                                        <span className="step-code">
                                            {step.code}
                                        </span>
                                        <h3>{step.title}</h3>
                                        <p className="muted">{step.body}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                <section id="coba-tanya" className="landing-band">
                    <div className="landing-wrap">
                        <div className="band-head" data-reveal="">
                            <span className="eyebrow-pill">CONTOH TANYA</span>
                            <h2>
                                Pilih topik untuk langsung
                                <em>mulai berdiskusi.</em>
                            </h2>
                            <p className="muted">
                                Klik salah satu contoh di bawah—teks pertanyaan
                                otomatis siap dikirim saat kamu masuk ke ruang
                                kerja.
                            </p>
                        </div>

                        <div className="prompt-bento">
                            {SAMPLE_PROMPTS.map(item => (
                                <div
                                    key={item.title}
                                    className="bezel-shell bezel-shell-tight"
                                    data-reveal=""
                                >
                                    <button
                                        type="button"
                                        className="bezel-core prompt-tile"
                                        onClick={() =>
                                            handlePromptClick(item.text)
                                        }
                                    >
                                        <span
                                            className="prompt-tile-icon"
                                            aria-hidden="true"
                                        >
                                            <item.icon
                                                size={18}
                                                strokeWidth={1.65}
                                            />
                                        </span>
                                        <span className="prompt-tile-text">
                                            <strong>{item.title}</strong>
                                            <small>{item.text}</small>
                                        </span>
                                        <span
                                            className="prompt-tile-arrow"
                                            aria-hidden="true"
                                        >
                                            <ArrowUpRight
                                                size={16}
                                                strokeWidth={1.75}
                                            />
                                        </span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </main>

            <footer className="closing-band">
                <div className="landing-wrap closing-stack">
                    <div className="bezel-shell" data-reveal="">
                        <div className="bezel-core closing-cta-card">
                            <div className="closing-cta-copy">
                                <span className="eyebrow-pill">
                                    TEMUKERJA AI
                                </span>
                                <h2>
                                    Buka ruang kerjamu dan
                                    <em>mulai cari lowongan.</em>
                                </h2>
                                <p className="muted">
                                    Gratis 100 pesan per siklus untuk pencarian
                                    lowongan, review CV, dan simulasi wawancara.
                                </p>
                            </div>

                            <div className="closing-cta-actions">
                                <Link
                                    to={user ? "/chat" : "/register"}
                                    className="cta-pill"
                                >
                                    <span>
                                        {user
                                            ? "Buka ruang kerja"
                                            : "Buat akun gratis"}
                                    </span>
                                    <span
                                        className="cta-pill-chip"
                                        aria-hidden="true"
                                    >
                                        <ArrowUpRight
                                            size={16}
                                            strokeWidth={1.8}
                                        />
                                    </span>
                                </Link>

                                {!user && (
                                    <Link to="/login" className="cta-ghost">
                                        Masuk ke akun
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="closing-footer-row">
                        <div className="closing-brand">
                            <Brand />
                            <p className="muted">
                                Asisten pencari kerja berbasis RAG dengan tautan
                                sumber lowongan yang bisa diverifikasi langsung.
                            </p>
                        </div>

                        <nav
                            className="closing-links"
                            aria-label="Tautan halaman"
                        >
                            <Link to="/login">Masuk</Link>
                            <Link to="/register">Daftar</Link>
                            <Link to="/forgot-password">Lupa password</Link>
                            {user && <Link to="/chat">Ruang kerja</Link>}
                        </nav>
                    </div>
                </div>
            </footer>
        </div>
    );
}
