import test from "node:test";
import assert from "node:assert/strict";
import { calendarEvents, readCalendar } from "./calendar.mjs";

const now = new Date("2026-03-01T14:00:00Z");
function parse(...entries) {
  const blocks = entries.map((fields, index) =>
    ["BEGIN:VEVENT", "UID:test" + index, "SUMMARY:Saturday sessions", ...fields, "END:VEVENT"].join("\r\n"));
  return calendarEvents(["BEGIN:VCALENDAR", "VERSION:2.0", ...blocks, "END:VCALENDAR"].join("\r\n"), now);
}

test("keeps the Austin start time across daylight saving and skips excluded sessions", () => {
  const list = parse(["DTSTART;TZID=America/Chicago:20260307T100000",
    "DTEND;TZID=America/Chicago:20260307T110000", "RRULE:FREQ=WEEKLY;COUNT=3",
    "EXDATE;TZID=America/Chicago:20260321T100000"]);
  assert.deepEqual(list.map(e => [e.date, e.time, e.ends]), [
    ["2026-03-07", "10:00 AM CT", "2026-03-07T17:00:00.000Z"],
    ["2026-03-14", "10:00 AM CT", "2026-03-14T16:00:00.000Z"],
  ]);
});

test("excludes ended, private, cancelled and confidential events but keeps current sessions", () => {
  const date = "DTSTART:20260301T133000Z";
  const list = parse([date, "DTEND:20260301T135900Z"], [date, "DTEND:20260301T143000Z"],
    [date, "CLASS:PRIVATE", "DTEND:20260301T150000Z"],
    ["DTSTART:20260302T140000Z", "STATUS:CANCELLED"],
    ["DTSTART:20260302T140000Z", "CLASS:CONFIDENTIAL"]);
  assert.equal(list.length, 1);
  assert.equal(list[0].ends, "2026-03-01T14:30:00.000Z");
});

test("all-day events retain their dates and only public display fields are copied", () => {
  const [e] = parse(["DTSTART;VALUE=DATE:20260303", "DTEND;VALUE=DATE:20260304",
    "ATTENDEE:mailto:private@example.com", "LOCATION:Austin",
    "DESCRIPTION:Come along<br>Category: Outdoors<br>Image: https://example.com/cover.jpg<br>RSVP: https://example.com/form"]);
  assert.equal(e.date, "2026-03-03");
  assert.equal(e.time, "All day");
  assert.equal(e.description, "Come along");
  assert.equal(e.category, "Outdoors");
  assert.equal(e.url, "https://example.com/form");
  assert.equal(e.image, "https://example.com/cover.jpg");
  assert.ok(!JSON.stringify(e).includes("private@example"));
});

test("rejects unsafe destinations and private feeds", async () => {
  assert.equal(await readCalendar(""), null);
  await assert.rejects(readCalendar("https://calendar.google.com/calendar/ical/id/private-token/basic.ics"));
  await assert.rejects(readCalendar("https://example.com/calendar/ical/id/public/basic.ics"));
  const [item] = parse(["DTSTART:20260303T110000Z", "DESCRIPTION:RSVP: javascript:alert(1)\\nImage: data:text/html,test"]);
  assert.equal(item.url, null);
  assert.equal(item.image, null);
  assert.deepEqual(parse(), []);
  assert.throws(() => calendarEvents("<html>Calendar unavailable</html>"));
});
