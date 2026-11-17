import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Lets tests resolve the "@/..." import alias the same way tsconfig.json does.
export default defineConfig({
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
});
