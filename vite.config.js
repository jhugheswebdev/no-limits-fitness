import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { readCalendar } from "./scripts/calendar.mjs";
import { instagramPreview } from "./scripts/instagram-preview.mjs";
import { prerender } from "./scripts/prerender.mjs";

export default defineConfig(async ({ mode, command }) => {
  const { PUBLIC_CALENDAR_URL } = loadEnv(mode, process.cwd(), "PUBLIC_CALENDAR_");
  const calendar = await readCalendar(PUBLIC_CALENDAR_URL);
  const base = "/no-limits-fitness/";
  const define = {
    __CALENDAR_EVENTS__: JSON.stringify(calendar),
    __RENDERED_AT__: JSON.stringify(command === "build" ? Date.now() : null),
  };
  return {
    base,
    build: { rollupOptions: { input: ["index.html", "members.html"] } },
    plugins: [
      react(),
      instagramPreview(base),
      prerender({ base, define }),
    ],
    define,
  };
});
