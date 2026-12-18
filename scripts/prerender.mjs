import { build } from "vite";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

// Render the same React tree with the same calendar snapshot as the browser.
// The server module stays in the local build cache, outside the published files.
export function prerender({ base, define }) {
  return {
    name: "homepage-html",
    apply: "build",
    async transformIndexHtml(html, context) {
      if (context.path !== "/index.html") return html;
      const outDir = resolve("node_modules/.no-limits");
      await build({
        configFile: false,
        base,
        define,
        publicDir: false,
        logLevel: "warn",
        build: {
          ssr: "src/Homepage.jsx",
          outDir,
          emptyOutDir: false,
          rollupOptions: { output: { entryFileNames: "homepage.mjs" } },
        },
      });
      const entry = pathToFileURL(resolve(outDir, "homepage.mjs"));
      entry.searchParams.set("build", define.__RENDERED_AT__);
      const { Homepage } = await import(entry.href);
      const markup = renderToString(createElement(Homepage));
      return html.replace('<div id="root"></div>', () => '<div id="root">' + markup + '</div>');
    },
  };
}
