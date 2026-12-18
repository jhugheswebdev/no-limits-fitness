import { mkdir, readFile, writeFile } from "node:fs/promises";
import { readInstagram } from "./instagram-feed.mjs";

const feed = process.argv.includes("--feed");
const directory = feed ? new URL("../.instagram-feed/", import.meta.url) : new URL("../public/media/instagram/", import.meta.url);
const manifest = feed ? new URL("posts.json", directory) : new URL("../src/instagram.json", import.meta.url);

async function refresh() {
  const { entries, images } = await readInstagram();
  await mkdir(directory, { recursive: true });
  await Promise.all(entries.map(async ({ id }, i) => {
    const file = new URL(id + ".jpg", directory);
    const saved = await readFile(file).catch(() => null);
    if (!saved?.equals(images[i])) await writeFile(file, images[i]);
  }));
  const json = JSON.stringify(entries, null, 2) + "\n";
  if (await readFile(manifest, "utf8").catch(() => "") !== json) await writeFile(manifest, json);
  console.log(`Updated ${entries.length} posts from @nolimits_atx.`);
}

try {
  await refresh();
} catch {
  if (feed || !process.argv.includes("--allow-cached")) throw new Error("Could not refresh the public Instagram preview.");
  const saved = JSON.parse(await readFile(manifest, "utf8"));
  if (saved.length !== 4) throw new Error("No complete Instagram gallery available.");
  for (const { id } of saved) await readFile(new URL(id + ".jpg", directory));
  console.warn("Instagram unavailable. Keeping the last four saved posts.");
}
