import { BriefcaseBusiness } from "lucide-react";

export function Brand() {
    return (
        <div className="brand">
            <span className="brand-mark">
                <BriefcaseBusiness
                    size={20}
                    strokeWidth={1.75}
                    aria-hidden="true"
                />
            </span>

            <span className="brand-wordmark">
                TemuKerja
                <span className="brand-ai">AI</span>
            </span>
        </div>
    );
}

export function BackgroundDecor() {
    return (
        <div className="tk-world tk-round-decor" aria-hidden="true">
            <span className="tk-ambient-glow tk-ambient-glow-1" />
            <span className="tk-ambient-glow tk-ambient-glow-2" />
            <span className="tk-grid-mesh" />
            <span className="tk-orbit tk-orbit-1" />
            <span className="tk-orbit tk-orbit-2" />
            <span className="tk-orbit tk-orbit-3" />
            <span className="tk-plus tk-plus-1">+</span>
            <span className="tk-plus tk-plus-2">+</span>
        </div>
    );
}
