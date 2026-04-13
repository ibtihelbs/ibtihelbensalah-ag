import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: [["babel-plugin-react-compiler"]],
      },
    }),
  ],
  // SSR: tell Vite which file is the server entry
  // (used by `vite build --ssr`)
  ssr: {
    // Keep node built-ins external; bundle everything else
    noExternal: [],
  },
});
