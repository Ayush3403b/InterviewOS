import { rm } from "node:fs/promises";
import path from "node:path";

import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

/**
 * MediaPipe ships an ES-module variant of its runtime that this app
 * never requests (FilesetResolver only uses it when asked to), so it's
 * left out of the build: 11 MB less to upload and host.
 */
function dropUnusedWasm(): Plugin {
  let outDir = "";

  return {
    name: "drop-unused-wasm",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      for (const extension of ["js", "wasm"]) {
        await rm(
          path.join(outDir, "wasm", `vision_wasm_module_internal.${extension}`),
          { force: true }
        );
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), dropUnusedWasm()],
});
