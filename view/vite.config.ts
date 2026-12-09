import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

function cacheControlPlugin(): Plugin {
    return {
        name: "temukerja-cache-control",
        configureServer(server) {
            server.middlewares.use((_req, res, next) => {
                res.setHeader("Cache-Control", "no-store");
                next();
            });
        },
        configurePreviewServer(server) {
            server.middlewares.use((req, res, next) => {
                const url = req.url ?? "";
                if (url.startsWith("/assets/")) {
                    res.setHeader(
                        "Cache-Control",
                        "public, max-age=31536000, immutable",
                    );
                } else {
                    res.setHeader("Cache-Control", "no-store");
                }
                next();
            });
        },
    };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), "");
    const apiTarget =
        process.env.VITE_API_PROXY_TARGET ||
        env.VITE_API_PROXY_TARGET ||
        "http://localhost:8000";

    const proxy = {
        "/api": {
            target: apiTarget,
            changeOrigin: true,
            rewrite: (path: string) => path.replace(/^\/api/, ""),
        },
    };

    const allowedHosts = ["karierai.my.id", "www.karierai.my.id"];

    return {
        plugins: [react(), cacheControlPlugin()],
        server: {
            host: "0.0.0.0",
            port: 5173,
            allowedHosts,
            proxy,
        },
        preview: {
            host: "0.0.0.0",
            port: 5173,
            allowedHosts,
            proxy,
        },
    };
});
