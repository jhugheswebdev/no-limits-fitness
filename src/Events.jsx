import React, { useEffect, useRef, useState } from "react";
import { Arrow } from "./Artwork.jsx";
import { events, eventCover, questionnaires } from "./content.js";
import { austinDay, upcoming } from "./schedule.js";
import "./events.css";

function EventPhoto({ event, loading }) {
  return <img src={event.image || eventCover} loading={loading} alt="" referrerPolicy="no-referrer"
    onError={e => {
      if (e.currentTarget.getAttribute("src") !== eventCover) e.currentTarget.src = eventCover;
    }} />;
}
const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const dayName = new Intl.DateTimeFormat("en-US", { month: "short", weekday: "short", day: "numeric", timeZone: "UTC" });
const dayKey = date => date.toISOString().slice(0, 10);

function shiftMonth(date, delta) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta, 1));
}

// Illustrate the calendar without assigning real dates to the concept cards.
function previewSchedule(today) {
  const first = shiftMonth(new Date(today), 1);
  const saturday = 7 - first.getUTCDay();
  return events.map((event, index) => {
    const date = new Date(first);
    date.setUTCDate(saturday + 7 * index);
    return { ...event, key: index, date: dayKey(date), sample: true };
  });
}

function Calendar({ schedule, onDetails }) {
  const [month, setMonth] = useState(() => shiftMonth(new Date(schedule[0].date), 0));
  const [selected, setSelected] = useState(null);
  const monthKey = dayKey(month).slice(0, 7);
  const monthEvents = schedule.filter(event => event.date.startsWith(monthKey));
  const visible = monthEvents.filter(event => !selected || event.date === selected);
  const length = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();

  function changeMonth(next) {
    setSelected(null);
    setMonth(next);
  }

  return <div className="calendar">
    <div className="month-panel">
      <div className="month-heading">
        <button aria-label="Previous month" onClick={() => changeMonth(shiftMonth(month, -1))}><Arrow /></button>
        <h3 aria-live="polite">{monthName.format(month)}</h3>
        <button aria-label="Next month" onClick={() => changeMonth(shiftMonth(month, 1))}><Arrow /></button>
      </div>
      <div className="days">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => <span key={day}>{day}</span>)}
        {Array.from({ length }, (_, index) => {
          const date = monthKey + "-" + String(index + 1).padStart(2, "0");
          const style = index === 0 ? { gridColumnStart: month.getUTCDay() + 1 } : undefined;
          const matches = monthEvents.filter(event => event.date === date);
          if (!matches.length) return <span key={date} style={style}>{index + 1}</span>;
          return <button key={date} style={style} aria-pressed={selected === date}
            aria-label={dayName.format(new Date(date)) + ", " + matches.map(item => item.title).join(", ")}
            onClick={() => setSelected(date === selected ? null : date)}>{index + 1}</button>;
        })}
      </div>
    </div>
    <div className="agenda">
      <div className="agenda-heading">
        <p className="kicker" aria-live="polite">{selected ? dayName.format(new Date(selected)) : "Agenda"}</p>
        {selected && <button onClick={() => setSelected(null)}>Show all</button>}
      </div>
      {visible.map(event => <button key={event.key} className="agenda-item" aria-haspopup="dialog"
        onClick={() => onDetails(event)}>
        <EventPhoto event={event} />
        <span><small>{dayName.format(new Date(event.date))}{event.time && " · " + event.time}</small>
          {event.title}</span>
        <Arrow />
      </button>)}
      {!visible.length && <div className="empty-month">
        <p>No events listed for {monthName.format(month)}.</p>
        <button onClick={() => changeMonth(shiftMonth(new Date(schedule[0].date), 0))}>Back to upcoming events</button>
      </div>}
    </div>
  </div>;
}

function EventDetails({ event }) {
  const date = event.date && dayName.format(new Date(event.startDate || event.date));
  return <>
    <EventPhoto event={event} />
    <div className="dialog-content">
      <p className="kicker">{event.category}</p>
      <h2 id="event-title">{event.title}</h2>
      <p>{event.description}</p>
      <dl>
        <dt>When</dt>
        <dd>{event.sample && "Sample date · "}{date || "Date to come"}{event.time && " · " + event.time}</dd>
        <dt>Where</dt><dd>{event.location || "Austin, TX · Location to come"}</dd>
      </dl>
      {event.url && !event.sample && upcoming(event, new Date())
        ? <a className="cta" href={event.url}>Sign up <Arrow /></a>
        : <p className="event-note">{event.sample ? "Preview only. This date is unconfirmed." : "Registration isn’t open yet."}</p>}
    </div>
  </>;
}

export function Events() {
  const [calendar, setCalendar] = useState(false);
  const [detail, setDetail] = useState(null);
  const dialog = useRef(null);
  const [now, setNow] = useState(() => new Date(__RENDERED_AT__ ?? Date.now()));
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);
  const today = austinDay.format(now);
  const preview = events.length > 0 && events.every(event => !event.date);
  const scheduled = events.filter(event => event.date && upcoming(event, now))
    .map((event, key) => event.date < today
      ? { ...event, key, startDate: event.date, date: today, time: "In progress" }
      : { ...event, key });
  const cards = preview ? events.map((event, key) => ({ ...event, key })) : scheduled.slice(0, 3);
  const schedule = preview ? previewSchedule(today) : scheduled;
  useEffect(() => {
    if (detail) dialog.current.showModal();
  }, [detail]);

  return <section className="wrap events" id="events" aria-labelledby="events-title">
    <div className="section-heading">
      <h2 id="events-title">Upcoming events</h2>
      {schedule.length > 0 && <button className="view-switch" aria-controls="schedule"
        onClick={() => setCalendar(!calendar)}>
        <svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
          {calendar ? <path d="M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z" /> :
            <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 2v6m10-6v6M3 11h18" /></>}
        </svg>
        {calendar ? "View cards" : "View calendar"}
      </button>}
    </div>
    <div id="schedule">
      {preview && <p className="preview-note">{calendar
        ? "Sample calendar · These dates are for preview only."
        : "Event preview · Dates to come"}</p>}
      {calendar && schedule.length ? <Calendar schedule={schedule} onDetails={setDetail} /> :
        <div className="grid">
          {cards.map(event => (
            <button type="button" className="event" key={event.key} aria-haspopup="dialog" onClick={() => setDetail(event)}>
              <EventPhoto event={event} loading="lazy" />
              <span className="event-meta">{event.date ? dayName.format(new Date(event.date)) : event.category}</span>
              <span className="event-name">{event.title}<Arrow /></span>
            </button>
          ))}
          {!cards.length && <div className="empty-schedule">
            <p>More Austin events are in the works. Want to meet the crew sooner?</p>
            <a className="cta" href={questionnaires.workout} target="_blank" rel="noopener noreferrer">Try a group workout <Arrow /></a>
          </div>}
        </div>}
    </div>
    <dialog className="event-dialog" ref={dialog} aria-labelledby="event-title" onClose={() => setDetail(null)}
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <button className="close" aria-label="Close event" onClick={() => dialog.current.close()}>×</button>
      {detail && <EventDetails event={detail} />}
    </dialog>
  </section>;
}
