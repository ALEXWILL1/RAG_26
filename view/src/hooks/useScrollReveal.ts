import { useEffect, useRef } from "react";

/**
 * Lightweight IntersectionObserver scroll-reveal for elements marked [data-reveal].
 * Animates only transform & opacity via CSS; immediately reveals elements already
 * in/above the viewport and respects prefers-reduced-motion.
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
                threshold: 0.08,
                rootMargin: "0px 0px -32px 0px",
            },
        );

        const viewportHeight = window.innerHeight || 900;
        for (const el of targets) {
            const rect = el.getBoundingClientRect();
            if (rect.top < viewportHeight * 0.96) {
                el.setAttribute("data-revealed", "true");
            } else {
                observer.observe(el);
            }
        }

        return () => observer.disconnect();
    }, []);

    return rootRef;
}
