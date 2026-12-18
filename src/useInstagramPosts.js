import { useEffect, useState } from "react";
import savedPosts from "./instagram.json";

const fallback = savedPosts.map(post => ({
  ...post,
  src: `${import.meta.env.BASE_URL}media/instagram/${post.id}.jpg`,
}));

export function useInstagramPosts() {
  const [posts, setPosts] = useState(fallback);
  useEffect(() => {
    const local = import.meta.env.DEV || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
    const feed = local ? import.meta.env.BASE_URL + "instagram-feed/"
      : "https://raw.githubusercontent.com/jhugheswebdev/no-limits-fitness/instagram-feed/gallery/";
    let current = fallback;
    let stopped = false;
    let checking = false;

    async function refresh() {
      if (document.hidden || checking) return;
      checking = true;
      try {
        const response = await fetch(feed + "posts.json", {
          cache: "no-cache", signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!Array.isArray(data) || data.length !== 4 ||
          !data.every(p => typeof p?.id === "string" && /^[\w-]{8,20}$/.test(p.id)
            && typeof p.label === "string" && typeof p.video === "boolean") ||
          new Set(data.map(p => p.id)).size !== 4) return;

        // Keep the whole previous row until every new cover is ready.
        const next = await Promise.all(data.map(async ({ id, label, video }) => {
          const known = current.find(p => p.id === id) || fallback.find(p => p.id === id);
          const src = known?.src ?? feed + id + ".jpg";
          if (!known) {
            const cover = new Image();
            cover.src = src;
            await cover.decode();
          }
          return { id, label, video, src };
        }));
        if (stopped || next.every((p, i) => p.id === current[i].id &&
          p.label === current[i].label && p.video === current[i].video)) return;
        current = next;
        setPosts(next);
      } catch {
        // A failed check must leave the last working links and images together.
      } finally {
        checking = false;
      }
    }
    refresh();
    const timer = setInterval(refresh, 5 * 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return posts;
}
