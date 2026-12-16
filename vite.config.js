import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  publicDir: false,
  plugins: [
    {
      name: "share-preview",
      transformIndexHtml(html) {
        const site = new URL(
          process.env.SITE_URL || "https://manishkumr.vercel.app/",
        );
        return html.replaceAll("__SITE__", site.href.replace(/\/$/, ""));
      },
      generateBundle() {
        this.emitFile({
          type: "asset",
          fileName: "share.png",
          source: readFileSync("src/assets/share.png"),
        });
      },
    },
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "three-core", test: /three[\\/]build[\\/]three.core/ },
          ],
        },
      },
    },
  },
});
