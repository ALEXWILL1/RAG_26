import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type AnchorHTMLAttributes,
    type MouseEvent,
    type ReactNode,
} from "react";

export interface RouteLocation {
    pathname: string;
    search: string;
}

interface RouterContextValue {
    pathname: string;
    search: string;
    navigate: (to: string, options?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

function normalizePath(path: string): string {
    if (!path || path === "/") return "/";
    const trimmed = path.replace(/\/+$/, "");
    return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

function readLocation(): RouteLocation {
    return {
        pathname: normalizePath(window.location.pathname),
        search: window.location.search,
    };
}

export function RouterProvider({ children }: { children: ReactNode }) {
    const [location, setLocation] = useState<RouteLocation>(readLocation);

    useEffect(() => {
        const onPopState = () => {
            setLocation(readLocation());
        };

        window.addEventListener("popstate", onPopState);
        return () => window.removeEventListener("popstate", onPopState);
    }, []);

    const navigate = useCallback(
        (to: string, options?: { replace?: boolean }) => {
            const url = new URL(to, window.location.origin);
            const nextPathname = normalizePath(url.pathname);
            const nextSearch = url.search;
            const nextHash = url.hash;
            const target = `${nextPathname}${nextSearch}${nextHash}`;

            if (options?.replace) {
                window.history.replaceState(null, "", target);
            } else {
                window.history.pushState(null, "", target);
            }

            setLocation({
                pathname: nextPathname,
                search: nextSearch,
            });

            if (nextHash) {
                const el = document.getElementById(nextHash.slice(1));
                if (el) {
                    el.scrollIntoView({ behavior: "smooth" });
                    return;
                }
            }

            window.scrollTo({ top: 0, behavior: "auto" });
        },
        [],
    );

    const value = useMemo(
        () => ({
            pathname: location.pathname,
            search: location.search,
            navigate,
        }),
        [location.pathname, location.search, navigate],
    );

    return (
        <RouterContext.Provider value={value}>
            {children}
        </RouterContext.Provider>
    );
}

export function useRouter(): RouterContextValue {
    const context = useContext(RouterContext);
    if (!context) {
        throw new Error("useRouter harus digunakan di dalam RouterProvider.");
    }
    return context;
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
    to: string;
    replace?: boolean;
}

export function Link({ to, replace, onClick, target, ...rest }: LinkProps) {
    const { navigate } = useRouter();

    const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(event);

        if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.altKey ||
            event.ctrlKey ||
            event.shiftKey ||
            (target && target !== "_self")
        ) {
            return;
        }

        if (to.startsWith("#")) {
            return;
        }

        event.preventDefault();
        navigate(to, { replace });
    };

    return <a href={to} target={target} onClick={handleClick} {...rest} />;
}
