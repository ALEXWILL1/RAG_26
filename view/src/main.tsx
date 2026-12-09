import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { RouterProvider } from "./router";
import "./styles/global.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
    throw new Error("Elemen root tidak ditemukan.");
}

createRoot(rootElement).render(
    <StrictMode>
        <RouterProvider>
            <App />
        </RouterProvider>
    </StrictMode>,
);