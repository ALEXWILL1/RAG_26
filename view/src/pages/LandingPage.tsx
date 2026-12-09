import {
    ArrowRight,
    ArrowUpRight,
    BriefcaseBusiness,
    Compass,
    ExternalLink,
    FileText,
    MessageSquare,
    Moon,
    ShieldCheck,
    Sparkles,
    Sun,
} from "lucide-react";

import { BackgroundDecor, Brand } from "../components/common/BrandDecor";
import { Link, useRouter } from "../router";
import type { User } from "../services/ragApi";

interface LandingPageProps {
    theme: "light" | "dark";
    toggleTheme: () => void;
    user: User | null;
    onTryPrompt: (prompt: string) => void;
}

const FEATURES = [
    {
        icon: BriefcaseBusiness,
        title: "Pencarian lowongan berbasis data",
        description:
            "Rekomendasi posisi diambil langsung dari kumpulan lowongan kerja terindeks lengkap dengan tautan sumber aslinya.",
    },
    {
        icon: Compass,
        title: "Arah & rencana karier",
        description:
            "Diskusikan jurusan, pengalaman, atau target peranmu untuk menyusun langkah transisi karier yang realistis.",
    },
    {
        icon: FileText,
        title: "Evaluasi CV ATS-friendly",
        description:
            "Rapikan struktur pengalaman, ringkasan profil, dan kata kunci agar lebih mudah terbaca oleh perekrut maupun sistem ATS.",
    },
    {
        icon: MessageSquare,
        title: "Simulasi interview & riwayat",
        description:
            "Latih jawaban pertanyaan wawancara teknis maupun HR dengan seluruh riwayat percakapan yang tersimpan rapi.",
    },
];

const STEPS = [
    {
        number: "01",
        title: "Buat akun dalam hitungan detik",
        description:
            "Daftar gratis dengan email aktif untuk membuka ruang kerja pribadi dan menyimpan riwayat konsultasimu.",
    },
    {
        number: "02",
        title: "Ceritakan kebutuhan kariermu",
        description:
            "Tulis posisi incaran, kota, atau pertanyaan soal CV dan wawancara dengan bahasa sehari-hari.",
    },
    {
        number: "03",
        title: "Tinjau saran & sumber lowongan",
        description:
            "Dapatkan ringkasan yang to-the-point beserta kartu tautan lowongan untuk langsung melamar.",
    },
];

const SAMPLE_PROMPTS = [
    {
        icon: BriefcaseBusiness,
        title: "Temukan lowongan",
        text: "Cari lowongan drafter di Jakarta",
    },
    {
        icon: Compass,
        title: "Rencanakan karier",
        text: "Aku lulusan teknik sipil. Bagaimana memulai karierku?",
    },
    {
        icon: FileText,
        title: "Rapikan CV",
        text: "Bagaimana membuat CV yang ATS friendly?",
    },
    {
        icon: MessageSquare,
        title: "Siapkan interview",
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

    function handlePromptClick(prompt: string) {
        onTryPrompt(prompt);
        navigate(user ? "/chat" : "/login");
    }

    return (
        <div className="landing-page">
            <a href="#konten-utama" className="skip-link">
                Lewati ke konten utama
            </a>

            <header className="landing-header">
                <div className="landing-container landing-header-inner">
                    <Link
                        to="/"
                        className="brand-link"
                        aria-label="Beranda TemuKerja AI"
                    >
                        <Brand />
                    </Link>

                    <nav
                        className="landing-nav"
                        aria-label="Navigasi utama"
                    >
                        <a href="#fitur">Fitur</a>
                        <a href="#cara-kerja">Cara kerja</a>
                        <a href="#contoh">Contoh prompt</a>
                    </nav>

                    <div className="landing-header-actions">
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
                                <Moon size={19} aria-hidden="true" />
                            ) : (
                                <Sun size={19} aria-hidden="true" />
                            )}
                        </button>

                        {user ? (
                            <Link to="/chat" className="primary landing-cta-sm">
                                Ruang kerja
                                <ArrowRight size={16} aria-hidden="true" />
                            </Link>
                        ) : (
                            <>
                                <Link
                                    to="/login"
                                    className="secondary landing-cta-sm"
                                >
                                    Masuk
                                </Link>
                                <Link
                                    to="/register"
                                    className="primary landing-cta-sm"
                                >
                                    Daftar
                                    <ArrowRight size={16} aria-hidden="true" />
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main id="konten-utama">
                <section className="landing-hero">
                    <BackgroundDecor />

                    <div className="landing-container landing-hero-grid">
                        <div className="landing-hero-copy">
                            <span className="landing-badge">
                                <Sparkles size={14} aria-hidden="true" />
                                ASISTEN KARIER BERBASIS RAG
                            </span>

                            <h1>
                                Langkah kariermu,
                                <span>mulai lebih terarah.</span>
                            </h1>

                            <p className="landing-lead">
                                Temukan lowongan yang relevan beserta sumber
                                resminya, rapikan CV, dan siapkan wawancara
                                dalam satu ruang percakapan yang hangat dan
                                praktis.
                            </p>

                            <div className="landing-hero-actions">
                                <Link
                                    to={user ? "/chat" : "/register"}
                                    className="primary landing-hero-primary"
                                >
                                    {user
                                        ? "Buka ruang kerja"
                                        : "Mulai gratis sekarang"}
                                    <ArrowRight size={18} aria-hidden="true" />
                                </Link>

                                {!user && (
                                    <Link
                                        to="/login"
                                        className="secondary landing-hero-secondary"
                                    >
                                        Sudah punya akun? Masuk
                                    </Link>
                                )}
                            </div>

                            <div className="landing-trust">
                                <span>
                                    <ShieldCheck
                                        size={15}
                                        aria-hidden="true"
                                    />
                                    Rekomendasi disertai tautan sumber lowongan
                                </span>
                                <span>
                                    <Sparkles size={15} aria-hidden="true" />
                                    Gratis 100 pesan per siklus kuota
                                </span>
                            </div>
                        </div>

                        <div
                            className="landing-preview-card"
                            aria-label="Pratinjau percakapan TemuKerja AI"
                        >
                            <div className="landing-preview-top">
                                <span className="landing-preview-dot" />
                                <span>TEMUKERJA / PRATINJAU RUANG KERJA</span>
                            </div>

                            <div className="landing-preview-body">
                                <div className="landing-preview-user">
                                    <span>Kamu</span>
                                    <p>
                                        Cari lowongan drafter di Jakarta yang
                                        terbuka untuk fresh graduate.
                                    </p>
                                </div>

                                <div className="landing-preview-ai">
                                    <div className="message-logo">
                                        <Sparkles size={16} aria-hidden="true" />
                                    </div>
                                    <div className="landing-preview-ai-content">
                                        <strong>TemuKerja</strong>
                                        <p>
                                            Berikut posisi yang paling cocok
                                            dari data lowongan saat ini. Cek
                                            detail kualifikasi langsung lewat
                                            tautan sumber di bawah:
                                        </p>

                                        <div className="source-card landing-preview-source">
                                            <BriefcaseBusiness
                                                size={17}
                                                aria-hidden="true"
                                            />
                                            <span>
                                                <strong>
                                                    Junior CAD Drafter
                                                </strong>
                                                <small>
                                                    PT Konstruksi Nusantara ·
                                                    Jakarta Selatan
                                                </small>
                                            </span>
                                            <ExternalLink
                                                size={14}
                                                aria-hidden="true"
                                            />
                                        </div>

                                        <div className="source-card landing-preview-source">
                                            <BriefcaseBusiness
                                                size={17}
                                                aria-hidden="true"
                                            />
                                            <span>
                                                <strong>
                                                    Architectural Drafter
                                                </strong>
                                                <small>
                                                    Studio Ruang Karya ·
                                                    Jakarta Pusat
                                                </small>
                                            </span>
                                            <ExternalLink
                                                size={14}
                                                aria-hidden="true"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="fitur" className="landing-section">
                    <div className="landing-container">
                        <div className="landing-section-head">
                            <span className="eyebrow landing-eyebrow">
                                FITUR UTAMA
                            </span>
                            <h2>
                                Dirancang khusus untuk menemani pencarian
                                kerjamu.
                            </h2>
                            <p className="muted">
                                Bukan sekadar chatbot umum—TemuKerja AI
                                menggabungkan pencarian data lowongan dengan
                                panduan karier yang ringkas.
                            </p>
                        </div>

                        <div className="landing-feature-grid">
                            {FEATURES.map(feature => (
                                <article
                                    key={feature.title}
                                    className="landing-feature-card"
                                >
                                    <span className="landing-feature-icon">
                                        <feature.icon
                                            size={20}
                                            aria-hidden="true"
                                        />
                                    </span>
                                    <h3>{feature.title}</h3>
                                    <p className="muted">
                                        {feature.description}
                                    </p>
                                </article>
                            ))}
                        </div>
                    </div>
                </section>

                <section
                    id="cara-kerja"
                    className="landing-section landing-section-alt"
                >
                    <div className="landing-container">
                        <div className="landing-section-head">
                            <span className="eyebrow landing-eyebrow">
                                CARA KERJA
                            </span>
                            <h2>Tiga langkah sederhana menuju peluang baru.</h2>
                        </div>

                        <ol className="landing-steps-grid">
                            {STEPS.map(step => (
                                <li
                                    key={step.number}
                                    className="landing-step-card"
                                >
                                    <span className="landing-step-num">
                                        {step.number}
                                    </span>
                                    <h3>{step.title}</h3>
                                    <p className="muted">{step.description}</p>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>

                <section id="contoh" className="landing-section">
                    <div className="landing-container">
                        <div className="landing-section-head">
                            <span className="eyebrow landing-eyebrow">
                                CONTOH PERCAKAPAN
                            </span>
                            <h2>Bingung mulai dari mana? Coba tanya ini.</h2>
                            <p className="muted">
                                Pilih salah satu topik di bawah untuk langsung
                                memulai sesi di ruang kerja TemuKerja AI.
                            </p>
                        </div>

                        <div className="suggestion-grid landing-prompt-grid">
                            {SAMPLE_PROMPTS.map(item => (
                                <button
                                    key={item.title}
                                    type="button"
                                    onClick={() => handlePromptClick(item.text)}
                                >
                                    <item.icon size={20} aria-hidden="true" />
                                    <strong>{item.title}</strong>
                                    <span>{item.text}</span>
                                    <ArrowUpRight
                                        className="suggestion-arrow"
                                        size={17}
                                        aria-hidden="true"
                                    />
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="landing-cta-section">
                    <div className="landing-container">
                        <div className="landing-cta-card">
                            <div>
                                <span className="eyebrow landing-eyebrow">
                                    SIAP MELANGKAH?
                                </span>
                                <h2>
                                    Mulai diskusi karier pertamamu hari ini.
                                </h2>
                                <p className="muted">
                                    Buat akun gratis dan eksplorasi lowongan
                                    yang sesuai dengan keahlianmu sekarang.
                                </p>
                            </div>

                            <div className="landing-cta-buttons">
                                <Link
                                    to={user ? "/chat" : "/register"}
                                    className="primary landing-hero-primary"
                                >
                                    {user
                                        ? "Lanjut ke ruang kerja"
                                        : "Daftar gratis"}
                                    <ArrowRight size={18} aria-hidden="true" />
                                </Link>

                                {!user && (
                                    <Link
                                        to="/login"
                                        className="secondary landing-hero-secondary"
                                    >
                                        Masuk
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="landing-footer">
                <div className="landing-container landing-footer-inner">
                    <div className="landing-footer-brand">
                        <Brand />
                        <p className="muted">
                            Asisten pencarian kerja & karier berbasis RAG untuk
                            membantu langkah profesionalmu lebih terarah.
                        </p>
                    </div>

                    <nav
                        className="landing-footer-links"
                        aria-label="Tautan akun"
                    >
                        <Link to="/login">Masuk</Link>
                        <Link to="/register">Daftar</Link>
                        <Link to="/forgot-password">Lupa password</Link>
                        {user && <Link to="/chat">Ruang kerja</Link>}
                    </nav>
                </div>
            </footer>
        </div>
    );
}
