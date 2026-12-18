import tailwindcss from "@tailwindcss/vite";
import { vela } from "vela/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    tailwindcss(),
    vela({
      aliases: {
        "@": "./src",
      },
    }),
  ],
});
