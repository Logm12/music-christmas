import path from "path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    environment: "node",
    setupFiles: ["tests/unit/vitest.setup.ts"],
    include: ["tests/unit/**/*.test.ts", "supabase/tests/**/*.test.ts"],
    exclude: ["node_modules", ".next", "tests/e2e"],
  },
});
