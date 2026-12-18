# No Limits Fitness

The public homepage and member demo are separate React pages built with Vite. The previous design in `src/App.jsx` and `styles.css` remains available for reference.

## Local preview

Use Node 24. Run `npm ci` on a fresh checkout, then `npm run dev`. Open the URL Vite prints, including `/no-limits-fitness/`. Run `npm run build` to create `dist/` and `npm run preview` to test the build.

## Member demo

Open **Member login** in the main navigation or visit `/no-limits-fitness/members.html`. Both fields fill automatically with `nolimits`. Press **Log in** at any time. Reduced motion skips the typing animation. Logging out or refreshing the page returns you to the prefilled form. All bookings, guides and the gear store open in separate tabs.

The demo checks credentials in the browser. The shared guide links in `src/memberGuides.js` are accessible in the built JavaScript. Keep private material out of this demo. Private resources need server-side access controls before launch.

## Local checks

Run `npm test` for the calendar importer. Run `npm run build` and then `npm run check:site` for the built homepage. The browser checks use a locally installed Microsoft Edge by default. For Google Chrome, set `$env:BROWSER_CHANNEL = "chrome"` in PowerShell first.

The checks cover the static HTML, layout overflow at 13 widths, keyboard navigation, the hero reel, the first-workout questions and automated accessibility checks. They inspect the Typeform links, verify all four Instagram links and simulate a new post and a broken cover in an open tab. They also test demo login, error handling, member navigation, resource links and logout. They do not submit external forms or book sessions.

## Replace the preview content

- The photos in `public/media/` outside the Instagram gallery are placeholders. Replace them with approved photos and update the alt text in `src/content.js`. Include both `hero.webp` and `hero-small.webp` plus a 1200 × 630 `share.jpg` for link previews. Match the preload URLs and social metadata in `index.html`.
- The hero reel starts muted and loops while visible. Visitors can pause it. Reduced motion or blocked autoplay leaves the photo and Play reel button in place. Replace `public/media/preview.mp4` with an approved wide video or set `hero.video` to `null` for a poster alone. Keep the subjects on the right for the narrow mobile crop. Train, Connect and Live always use static photos.
- Both signup paths and the footer contact link point to the No Limits questionnaire linked by @nolimits_atx. The two destinations in `src/content.js` can be changed separately. Typeform handles responses.
- The header and footer use `public/media/logo.webp`, a smaller copy of `assets/no-limits-logo.png`. The browser icon uses the arrow mark from that logo.

## Instagram gallery

The page starts with four saved @nolimits_atx covers. It checks for updates on load, when the tab becomes visible and every five minutes while visible. It keeps the previous row until all new covers load. Visitors with JavaScript disabled see the saved row. The gallery follows the order of Instagram’s public profile preview, which can lag behind the account.

- Local Vite development and preview servers check Instagram on demand, at most once every 15 minutes across all tabs. No account credentials are needed.
- After release, `.github/workflows/instagram.yml` checks the public preview every 15 minutes. The workflow needs Actions enabled and permission to write the dedicated `instagram-feed` branch. Only the four JPEGs and `gallery/posts.json` go on that branch. The published site reads them from the public repository via `raw.githubusercontent.com`. Changes to that branch do not build or deploy Pages.
- To verify the first refresh after release, run **Refresh Instagram gallery** in Actions or wait for its next scheduled run. Check the run log if the feed stops changing. Instagram may block requests or change the preview format. [GitHub schedules](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) can run late or pause after 60 days of repository inactivity.
- `npm run sync:instagram` and the prebuild step refresh only the bundled fallback in `src/instagram.json` and `public/media/instagram/`. They are optional for routine gallery updates.

## Public event calendar

Use a dedicated public Google Calendar for website listings. No credentials or private calendars are required. The site publishes event titles, descriptions, locations and the optional links below. Keep private information out of these fields.

1. In the event calendar settings, find **Integrate calendar** and copy **Public address in iCal format**. Never use the secret address.
2. For local development, add `PUBLIC_CALENDAR_URL=https://calendar.google.com/calendar/ical/CALENDAR_ID/public/basic.ics` with the actual URL to `.env.local` and restart Vite.
3. For Pages, use the same value for the Actions repository variable `PUBLIC_CALENDAR_URL`. The workflow builds on changes to main, manual runs and hourly when the variable is configured. It leaves the last deployment intact if a configured feed fails to download.
4. Set each event’s date, time, title and location in Google Calendar. Put a public description first. The following lines in the description are optional. Use a direct HTTPS image link and an event-specific signup URL.

```text
Meet us on the trail for a group run.
Category: Outdoors
Image: https://example.org/trail.jpg
RSVP: https://example.org/register
```

The importer expands recurring events over the next year, displays times in Austin and excludes private or cancelled entries. The page removes expired listings every minute. New dates, edits and cancellations arrive on a successful rebuild and page refresh. Use `npm test` to check the importer.

Without a feed, both the local and live sites show three preview cards and an interactive calendar with clearly labeled sample dates. Connecting a calendar replaces the examples. If the connected calendar has no upcoming events, the site shows an invitation to try a group workout.

## Before publishing

- Confirm the trainer approves the copy, media, first-visit instructions and questionnaire for both paths. Check the public schedule if one is available.
- Confirm the final site address. The canonical, social preview and organization URLs in `index.html` assume `https://jhugheswebdev.github.io/no-limits-fitness/`. Keep the base in `vite.config.js` consistent with the hosting path.
- Review `npm run preview` on desktop and phone. The build renders the React homepage and calendar snapshot into `dist/index.html` before the browser adds interactivity. Local builds and preview commands do not deploy.
- Verify Pages uses GitHub Actions before release. A push to main can deploy the site through `.github/workflows/pages.yml`.
