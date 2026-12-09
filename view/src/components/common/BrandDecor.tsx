import { BriefcaseBusiness } from "lucide-react";

export function Brand() {
    return (
        <div className="brand">
            <span className="brand-mark">
                <BriefcaseBusiness size={22} aria-hidden="true" />
            </span>

            <span>
                TemuKerja
                <span className="brand-ai">AI</span>
            </span>
        </div>
    );
}

export function BackgroundDecor() {
    return (
        <div
            className="tk-world tk-round-decor"
            aria-hidden="true"
        >
            {Array.from({ length: 9 }, (_, i) => (
                <span
                    key={i}
                    className={`tk-circle tk-circle-${i + 1}`}
                />
            ))}

            <span className="tk-plus tk-plus-1">+</span>
            <span className="tk-plus tk-plus-2">+</span>
            <span className="tk-plus tk-plus-3">+</span>
        </div>
    );
}
