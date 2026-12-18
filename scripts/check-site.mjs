import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { preview } from "vite";
import { chromium } from "playwright-core";
import { AxeBuilder } from "@axe-core/playwright";

// Exercise dist/ locally. Keep third-party requests and form submissions offline.
const server = await preview({ preview: { host: "127.0.0.1" }, logLevel: "error" });
const url = server.resolvedUrls.local[0];
const errors = [];
const galleryPath = "instagram-feed/posts.json";
let browser;

async function audit(page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  for (const issue of violations) {
    for (const node of issue.nodes) errors.push([issue.id, node.target, node.failureSummary]);
  }
}

async function checkHomepage(width, height) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
  const requests = [];
  await context.route("**/*", route => {
    const request = route.request().url();
    requests.push(request);
    if (request === url + galleryPath) return route.fulfill({ json: [] });
    if (request.startsWith(url)) return route.continue();
    return route.fulfill({ contentType: "text/html", body: "<p>Offline test</p>" });
  });
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  assert.ok(!requests.some(r => r.includes("instagram.com") || new URL(r).pathname.endsWith(".mp4")));
  assert.equal(await page.locator(".pillar img").count(), 3);
  assert.equal(await page.locator(".pillar :is(video,button)").count(), 0);
  assert.equal(await page.locator(".site-logo img").count(), 2);
  assert.ok(await page.locator(".site-logo img").evaluateAll(imgs => imgs.every(img => img.naturalWidth)));
  const links = page.locator(".topbar .cta, .hero .cta, .empty-schedule .cta, .questions a:first-of-type, .invitation .cta, .contact-links a:first-child");
  assert.equal(await links.count(), 5 + await page.locator(".empty-schedule").count());
  for (const link of await links.all()) {
    assert.match(await link.getAttribute("href"), /^https:\/\/.+\.typeform\.com\/to\/.+/);
    assert.equal(await link.getAttribute("target"), "_blank");
    assert.match(await link.getAttribute("rel"), /\bnoopener\b/);
  }
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await page.locator("main:focus").waitFor();
  await page.locator(".video-control").click();
  await page.locator("video.has-frame").waitFor();
  await page.getByRole("button", { name: "Pause reel" }).click();
  assert.ok(await page.locator("video").evaluate(v => v.paused));
  if (width <= 820) {
    const menu = page.locator(".menu-toggle");
    await menu.click();
    await page.keyboard.press("Escape");
    assert.equal(await menu.getAttribute("aria-expanded"), "false");
    await menu.click();
  }
  await page.locator('nav a[href="#events"]').click();
  await page.waitForURL(url + "#events");
  assert.ok(await page.evaluate(() =>
    document.querySelector("#events").getBoundingClientRect().top >= document.querySelector("header").offsetHeight));
  if (server.config.define.__CALENDAR_EVENTS__ === "null") {
    await checkEventPreview(page);
  } else {
    assert.equal(await page.locator(".preview-note").count(), 0);
  }
  const profile = "https://www.instagram.com/nolimits_atx/";
  const feed = page.locator("#instagram");
  await feed.scrollIntoViewIfNeeded();
  assert.equal(await feed.locator(".instagram-profile").getAttribute("href"), profile);
  assert.equal(await feed.locator("iframe, dialog").count(), 0);
  const posts = feed.locator(".instagram-feed a");
  const hrefs = await posts.evaluateAll(links => links.map(link => link.href));
  assert.equal(hrefs.length, 4);
  assert.equal(new Set(hrefs).size, 4);
  for (const link of await posts.all()) {
    const href = await link.getAttribute("href");
    assert.match(href, /^https:\/\/www\.instagram\.com\/p\/[\w-]+\/$/);
    const cover = link.locator("img");
    const id = new URL(href).pathname.split("/")[2];
    assert.equal(await cover.evaluate(img => img.src), url + "media/instagram/" + id + ".jpg");
    await cover.evaluate(img => img.decode());
  }
  assert.ok(!requests.some(r => r.includes("instagram.com")));
  for (const question of await page.locator("summary").all()) await question.click();
  assert.equal(await page.locator("details[open]").count(), 3);
  const originalUrl = page.url();
  const questionnaire = page.getByRole("link", { name: "No Limits questionnaire" });
  const [tab] = await Promise.all([page.waitForEvent("popup"), questionnaire.click()]);
  await tab.waitForURL(await questionnaire.getAttribute("href"));
  assert.equal(await tab.evaluate(() => window.opener), null);
  await tab.close();
  assert.equal(page.url(), originalUrl);
  assert.equal(await page.locator("details[open]").count(), 3);
  await audit(page);
  for (const w of width < 700 ? [320, 375, 390, 600, 700] : [701, 768, 820, 821, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width: w, height });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Overflow at " + w);
    const gaps = await page.evaluate(() => {
      const coach = document.querySelector(".mission");
      const faq = document.querySelector(".first-workout");
      return [
        coach.getBoundingClientRect().left + parseFloat(getComputedStyle(coach, "::before").left),
        document.documentElement.clientWidth - faq.getBoundingClientRect().right +
          parseFloat(getComputedStyle(faq, "::before").right),
      ];
    });
    assert.ok(gaps.every(gap => Math.abs(gap) < 1), "Cheetah print inset at " + w + "px");
  }
  await page.setViewportSize({ width, height });
  await checkMembers(page, width);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await page.waitForFunction(() => {
    const clip = document.querySelector("video.has-frame");
    return clip && !clip.paused && clip.currentTime > 0 && clip.muted && clip.loop && clip.playsInline;
  });
  const reel = page.locator("video");
  const scroll = atTop => page.evaluate(top => {
    window.scrollTo({ top: top ? 0 : document.body.scrollHeight, behavior: "instant" });
  }, atTop);
  await scroll(false);
  await page.waitForFunction(() => document.querySelector("video").paused);
  await scroll(true);
  await page.getByRole("button", { name: "Pause reel" }).click();
  await page.getByRole("button", { name: "Play reel" }).waitFor();
  await scroll(false);
  await page.waitForFunction(() => document.querySelector("video").getBoundingClientRect().bottom < 0);
  await scroll(true);
  await page.waitForFunction(() => document.querySelector("video").getBoundingClientRect().bottom > 0);
  assert.ok(await reel.evaluate(v => v.paused), "Manual pause should persist");
  await context.close();
}

async function checkEventPreview(page) {
  const events = page.locator("#events");
  const note = events.locator(".preview-note");
  assert.equal(await note.innerText(), "Event preview · Dates to come");
  assert.deepEqual(await events.locator(".event-name").allTextContents(),
    ["Trail run & coffee", "Cold plunge social", "No Limits field day"]);
  await events.locator(".event img").evaluateAll(images => Promise.all(images.map(img => img.decode())));
  await events.getByRole("button", { name: "View calendar" }).click();
  assert.match(await note.innerText(), /dates are for preview only/i);
  assert.equal(await events.locator(".agenda-item").count(), 3);
  await events.locator(".days button").first().click();
  await events.locator(".agenda-item").click();
  const dialog = events.getByRole("dialog");
  assert.match(await dialog.innerText(), /this date is unconfirmed/i);
  assert.equal(await dialog.locator("a").count(), 0);
  await page.keyboard.press("Escape");
  await events.getByRole("button", { name: "View cards" }).click();
}

async function checkMembers(page, width) {
  if (width <= 820) await page.locator(".menu-toggle").click();
  await page.getByRole("link", { name: "Member login" }).click();
  await page.waitForURL(url + "members.html");
  const username = page.getByLabel("Username", { exact: true });
  const password = page.getByLabel("Password", { exact: true });
  await username.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await audit(page);
  assert.equal(await username.inputValue(), "nolimits");
  assert.equal(await password.inputValue(), "nolimits");
  await password.fill("wrong");
  await page.getByRole("button", { name: "Show password" }).click();
  assert.equal(await password.getAttribute("type"), "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await password.press("Enter");
  await page.getByRole("alert").waitFor();
  assert.equal(await password.inputValue(), "");
  assert.equal(await page.locator(".session-link").count(), 0);
  await password.fill("nolimits");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await page.locator("#welcome").waitFor();
  await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())));
  assert.equal(await page.locator('.session-link[href^="https://calendly.com/"]').count(), 3);
  assert.equal(await page.locator('.guide[href^="https://firebasestorage.googleapis.com/"]').count(), 5);
  assert.equal(await page.locator('#gear a[href^="https://a.co/"]').count(), 1);
  assert.equal(await page.locator('main a[target="_blank"][rel~="noopener"]').count(), 9);
  assert.equal(await page.locator('.session-link[href*="month="]').count(), 0);
  await audit(page);
  for (const w of width < 700 ? [320, 375, 390] : [701, 820, 821, 1440]) {
    await page.setViewportSize({ width: w, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Member overflow at " + w);
  }
  for (const id of ["booking", "guides", "gear"]) {
    await page.locator(`nav a[href="#${id}"]`).click();
    await page.waitForURL(url + "members.html#" + id);
    assert.ok(await page.locator("#" + id + " h2").evaluate(el => {
      const box = el.getBoundingClientRect();
      return box.top >= document.querySelector("header").getBoundingClientRect().bottom && box.bottom <= innerHeight;
    }), "Hidden member heading for " + id);
  }
  await page.getByRole("button", { name: "Log out" }).click();
  await username.waitFor();
  assert.equal(await username.inputValue(), "nolimits");
  assert.equal(await password.inputValue(), "nolimits");
  assert.equal(await page.locator(".guide").count(), 0);
  await page.getByText("Back to site").click();
  await page.waitForURL(url);
}

async function checkDemoTyping() {
  const page = await browser.newPage({ reducedMotion: "no-preference" });
  page.setDefaultTimeout(5000);
  await page.clock.install({ time: new Date("2026-01-01T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T12:00:05Z"));
  await page.goto(url + "members.html");
  const username = page.locator("#username");
  const password = page.locator("#password");
  const login = page.getByRole("button", { name: "Log in", exact: true });
  await username.waitFor();
  await page.clock.runFor(200);
  assert.equal(await username.inputValue(), "noli");
  assert.equal(await password.inputValue(), "");
  await page.clock.runFor(400);
  assert.equal(await username.inputValue(), "nolimits");
  assert.equal(await password.inputValue(), "noli");
  assert.equal(await password.getAttribute("type"), "password");
  await page.clock.runFor(300);
  assert.equal(await password.inputValue(), "nolimits");
  await login.click();
  await page.locator("#welcome").waitFor();
  await page.getByRole("button", { name: "Log out" }).click();
  await login.click();
  await page.locator("#welcome").waitFor();
  await page.close();
}

async function checkGalleryRefresh() {
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.clock.install();
  const saved = JSON.parse(await readFile("src/instagram.json", "utf8"));
  const jpeg = await readFile("public/media/instagram/" + saved[0].id + ".jpg");
  const post = { id: "NewPost1234", label: "New workout", video: false };
  const gallery = [post, ...saved.slice(0, 3)];
  let data = [];
  let checks = 0;
  await page.route("**/*", route => {
    const request = route.request().url();
    if (request === url + galleryPath) {
      checks++;
      return route.fulfill({ json: data });
    }
    if (request.startsWith(url + "instagram-feed/")) {
      return route.fulfill({ contentType: "image/jpeg", body: request.endsWith(post.id + ".jpg") ? jpeg : "broken" });
    }
    return request.startsWith(url) ? route.continue() : route.abort();
  });
  await page.goto(url + "#instagram");
  const first = page.locator(".instagram-feed a").first();
  const href = id => "https://www.instagram.com/p/" + id + "/";
  assert.equal(await first.getAttribute("href"), href(saved[0].id));
  data = gallery;
  await page.clock.fastForward(300_000);
  await page.getByRole("link", { name: "View Instagram post — New workout" }).waitFor();
  assert.equal(await first.getAttribute("href"), href(post.id));
  await first.locator("img").evaluate(img => img.decode());
  data = [{ ...post, id: "BrokenCover" }, ...gallery.slice(0, 3)];
  const failedCover = page.waitForResponse(r => r.url().endsWith("BrokenCover.jpg"));
  await page.clock.fastForward(300_000);
  await failedCover;
  await page.waitForLoadState("networkidle");
  assert.equal(await first.getAttribute("href"), href(post.id));
  assert.equal(await page.locator(".instagram-feed a").count(), 4);
  assert.ok(checks >= 3);
  await page.close();
}

try {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "msedge" });
  const staticPage = await browser.newPage({ javaScriptEnabled: false });
  await staticPage.goto(url);
  assert.ok(await staticPage.locator("h1").isVisible());
  assert.ok(await staticPage.locator(".hero .cta[href]").isVisible());
  assert.ok(await staticPage.locator(".instagram-profile").isVisible());
  assert.equal(await staticPage.locator(".instagram-feed a:visible").count(), 4);
  await staticPage.close();
  await checkHomepage(390, 844);
  await checkHomepage(1440, 900);
  await checkDemoTyping();
  await checkGalleryRefresh();
  assert.deepEqual(errors, []);
  console.log("Static HTML, keyboard, signup links, media, Instagram, menu, FAQ, members, 13 widths and axe checks passed.");
} finally {
  await browser?.close();
  await server.close();
}
