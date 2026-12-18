import { readInstagram } from "./instagram-feed.mjs";

// Local previews don't need a published feed. Share one refresh across all tabs.
export function instagramPreview(base, read = readInstagram) {
  function install(server) {
    let gallery;
    let pending;
    let nextCheck = 0;
    server.middlewares.use(base + "instagram-feed/", async (req, res) => {
      const path = req.url.split("?")[0];
      if (path === "/posts.json" && Date.now() >= nextCheck) {
        nextCheck = Date.now() + 15 * 60_000;
        pending = read().then(result => { gallery = result; }).catch(() => {
          console.warn("Instagram unavailable. Keeping the previous gallery.");
        });
      }
      await pending;
      if (path === "/posts.json") {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("Content-Type", "application/json");
        return res.end(JSON.stringify(gallery?.entries ?? []));
      }
      const index = gallery?.entries.findIndex(post => path === "/" + post.id + ".jpg");
      if (!(index >= 0)) {
        res.statusCode = 404;
        return res.end();
      }
      res.setHeader("Content-Type", "image/jpeg");
      res.end(gallery.images[index]);
    });
  }
  return { name: "instagram-preview", configureServer: install, configurePreviewServer: install };
}
