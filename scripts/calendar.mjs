import ical from "node-ical";
import { austinDay as day, upcoming } from "../src/schedule.js";

const zone = "America/Chicago";
const localDay = new Intl.DateTimeFormat("sv-SE");
const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: zone });

function text(value) {
  return String(value?.val ?? value ?? "").trim();
}

function https(value) {
  if (!URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
}

function publishable(event) {
  return !["PRIVATE", "CONFIDENTIAL"].includes(text(event.class).toUpperCase()) &&
    text(event.status).toUpperCase() !== "CANCELLED";
}

// Only publish display fields. Never copy organizer, attendee or conferencing data.
function listing({ event, summary, start, end, isFullDay }) {
  const description = text(event.description)
    .replace(/<br\s*\/?>|<\/div>|<\/p>/gi, "\n")
    .replace(/<[^>]*>/g, "").replaceAll("&amp;", "&");
  const lines = description.split(/\r?\n/).map(line => line.trim());
  const field = name => lines.find(line => line.toLowerCase().startsWith(name + ":"))?.slice(name.length + 1).trim();
  const date = isFullDay ? localDay.format(start) : day.format(start);
  const dateEnd = isFullDay ? localDay.format(end) : null;
  return {
    title: text(summary),
    category: field("category") || text(event.categories?.[0]) || "Community",
    date,
    time: isFullDay ? "All day" : clock.format(start) + " CT",
    ends: !isFullDay && end > start ? end.toISOString() : null,
    dateEnd,
    location: text(event.location),
    description: lines.filter(line => !/^(rsvp|image|category):/i.test(line)).join("\n").trim(),
    image: https(field("image")),
    url: https(field("rsvp")) || https(text(event.url)),
  };
}

export function calendarEvents(source, now = new Date()) {
  if (!/^BEGIN:VCALENDAR\s*$/mi.test(source) || !/^END:VCALENDAR\s*$/mi.test(source)) {
    throw new Error("Expected an iCalendar feed");
  }
  const calendar = ical.sync.parseICS(source);
  const from = new Date(now.getTime() - 86400000);
  const to = new Date(now.getTime() + 366 * 86400000);
  const instances = Object.values(calendar)
    .filter(event => event?.type === "VEVENT" && event.start && publishable(event))
    .flatMap(event => ical.expandRecurringEvent(event, { from, to, expandOngoing: true }))
    .filter(item => publishable(item.event) && text(item.summary))
    .sort((a, b) => a.start - b.start);
  return instances.map(listing).filter(event => upcoming(event, now));
}

export async function readCalendar(address) {
  if (!address) return null;
  const url = new URL(address);
  if (url.origin !== "https://calendar.google.com" || url.username || url.password ||
      !/^\/calendar\/ical\/[^/]+\/public\/basic\.ics$/.test(url.pathname) || url.search || url.hash) {
    throw new Error("Use the dedicated Google Calendar public iCal address.");
  }
  const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Calendar download failed (" + response.status + ")");
  return calendarEvents(await response.text());
}
