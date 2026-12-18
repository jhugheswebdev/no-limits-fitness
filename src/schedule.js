export const austinDay = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Chicago" });

export function upcoming(event, now) {
  if (event.ends) return Date.parse(event.ends) > now.getTime();
  if (event.dateEnd) return event.dateEnd > austinDay.format(now);
  return event.date >= austinDay.format(now);
}
