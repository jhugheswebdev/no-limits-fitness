const account = "nolimits_atx";
const options = () => ({ redirect: "error", signal: AbortSignal.timeout(10000) });

// Read only the public profile preview. Instagram's signed media URLs expire,
// so only the thumbnail files and stable post identifiers go into the site.
async function getPosts() {
  const response = await fetch(`https://www.instagram.com/${account}/embed/`, options());
  if (!response.ok) throw new Error("Profile unavailable");
  const html = await response.text();
  const match = html.match(/"contextJSON"\s*:\s*("(?:[^"\\]|\\.)*")/);
  if (!match) throw new Error("Profile preview unavailable");
  const { context } = JSON.parse(JSON.parse(match[1]));
  if (context.username !== account) throw new Error("Unexpected profile");

  const posts = context.graphql_media.map(item => item.shortcode_media)
    .filter(post => post.owner?.username === account && /^[\w-]{8,20}$/.test(post.shortcode))
    .slice(0, 4);
  if (new Set(posts.map(post => post.shortcode)).size !== 4) throw new Error("Incomplete gallery");
  return posts;
}

async function thumbnail(post) {
  const src = post.display_resources?.find(image => image.config_width >= 400)?.src || post.display_url;
  const url = new URL(src);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".cdninstagram.com") || url.port) {
    throw new Error("Unexpected thumbnail host");
  }
  const response = await fetch(url, options());
  if (!response.ok || response.headers.get("content-type") !== "image/jpeg") {
    throw new Error("Thumbnail unavailable");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > 3000000 || bytes[0] !== 255 || bytes[1] !== 216) throw new Error("Invalid thumbnail");
  return bytes;
}

function previewText(caption) {
  const firstLine = caption?.split("\n")[0].trim() || "";
  if (firstLine.length <= 90) return firstLine;
  return firstLine.slice(0, 90).replace(/\s+\S*$/, "") + "…";
}

export async function readInstagram() {
  const posts = await getPosts();
  const entries = posts.map(({ shortcode, is_video, edge_media_to_caption }) => ({
    id: shortcode,
    video: Boolean(is_video),
    label: previewText(edge_media_to_caption?.edges?.[0]?.node?.text),
  }));
  const images = await Promise.all(posts.map(thumbnail));
  return { entries, images };
}
