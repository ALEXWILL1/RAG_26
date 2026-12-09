import { useEffect, useRef } from "react";

/**
 * Lightweight IntersectionObserver scroll-reveal for elements marked [data-reveal].
 * Animates only transform & opacity via CSS; immediately reveals under reduced motion.
 */
export function useScrollReveal<T extends HTMLElement>() {
    const rootRef = useRef<T | null>(null);

    useEffect(() => {
        const root = rootRef.current;
        if (!root) return;

        const targets = Array.from(
            root.querySelectorAll<HTMLElement>("[data-reveal]"),
        );
        if (targets.length === 0) return;

        const prefersReduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
        ).matches;

        if (prefersReduced || typeof IntersectionObserver === "undefined") {
            targets.forEach(el => el.setAttribute("data-revealed", "true"));
            return;
        }

        const observer = new IntersectionObserver(
            entries => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        entry.target.setAttribute("data-revealed", "true");
                        observer.unobserve(entry.target);
                    }
                }
            },
            {
                threshold: 0.12,
                rootMargin: "0px 0px -48px 0px",
            },
        );

        targets.forEach(el => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    return rootRef;
}
