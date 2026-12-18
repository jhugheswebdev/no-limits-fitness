import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/anton/latin-400.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource-variable/dm-sans";
import "./homepage.css";
import "./members.css";
import { Arrow, Logo, Stroke, SymbolIcon } from "./Artwork.jsx";
import { instagram, pillars, skyline, eventCover } from "./content.js";
import { memberGuides } from "./memberGuides.js";
import coachPhoto from "../assets/hero-fitness-trainer-face.jpg";

const home = import.meta.env.BASE_URL;
const sessions = [
  { title: "Gym session", description: "Book a semi-private lift with your coach.",
    image: pillars[0].image, slug: "lit-fitness-pocketlifts" },
  { title: "Group workout", description: "Grab a spot and train alongside the crew.",
    image: eventCover, slug: "lit-fitness-group-workout" },
  { title: "Coach check-in", description: "Review your progress and adjust your plan.",
    image: coachPhoto, slug: "15min" },
];

const demo = "nolimits";

function Login({ onLogin }) {
  const [error, setError] = useState(false);
  const [visible, setVisible] = useState(false);
  const form = useRef(null);
  const [typing, setTyping] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (!typing) return;
    const { username, password } = form.current.elements;
    let step = 0;
    const timer = setInterval(() => {
      step++;
      if (step <= demo.length) username.value = demo.slice(0, step);
      else password.value = demo.slice(0, step - demo.length);
      if (step === demo.length * 2) setTyping(false);
    }, 50);
    return () => clearInterval(timer);
  }, [typing]);

  // Finish before focus or submission so a quick click works and edits stick.
  function finishTyping() {
    if (!typing) return;
    const { username, password } = form.current.elements;
    username.value = password.value = demo;
    setTyping(false);
  }

  function submit(event) {
    event.preventDefault();
    const { username, password } = event.currentTarget.elements;
    // Demo only. No credentials are submitted or persisted.
    if (username.value.trim() === demo && password.value === demo) {
      onLogin();
      return;
    }
    setError(true);
    password.value = "";
    password.focus();
  }
  return <section className="login-scene" aria-labelledby="login-title">
    <img className="login-photo" src={pillars[0].image} alt="" />
    <div className="wrap">
      <form className="member-form" ref={form} onFocus={finishTyping} onSubmit={submit}
        autoComplete="off" onInput={() => setError(false)}>
        <p className="kicker">Welcome back</p>
        <h1 id="login-title">Member <em>login.<Stroke /></em></h1>
        <label htmlFor="username">Username</label>
        <input id="username" name="username" defaultValue={typing ? "" : demo} autoCapitalize="none" spellCheck="false" required />
        <label htmlFor="password">Password</label>
        <div className="password-entry">
          <input id="password" name="password" defaultValue={typing ? "" : demo} type={visible ? "text" : "password"} required />
          <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Hide password" : "Show password"}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" /><circle cx="12" cy="12" r="3" />
              {visible && <path d="M3 3l18 18" />}
            </svg>
          </button>
        </div>
        {error && <p className="login-error" role="alert">Incorrect username or password. Try again.</p>}
        <button className="cta" type="submit" onClick={finishTyping}>Log in <Arrow /></button>
        <p className="demo-note">Demo access · Just press Log in.</p>
      </form>
    </div>
    <div className="rip" aria-hidden="true" />
  </section>;
}

function Dashboard() {
  return <>
    <section className="dashboard-banner" aria-labelledby="welcome">
      <img src={skyline} alt="" />
      <div className="wrap">
        <p className="kicker">Member dashboard</p>
        <h1 id="welcome">Welcome <em>back.<Stroke /></em></h1>
      </div>
      <div className="rip" aria-hidden="true" />
    </section>
    <section className="booking-section pillars" id="booking" aria-labelledby="booking-title">
      <div className="wrap">
        <h2 id="booking-title">Book a session</h2>
        <div className="grid">
          {sessions.map(({ title, description, image, slug }) =>
            <a key={slug} className="session-link" href={`https://calendly.com/ltrain-litfitness/${slug}`}
              target="_blank" rel="noopener noreferrer">
              <img src={image} alt="" />
              <div><h3>{title}</h3><Arrow /></div>
              <p>{description}</p>
            </a>
          )}
        </div>
      </div>
    </section>
    <div className="member-tools wrap">
      <section id="guides" aria-labelledby="guides-title">
        <p className="kicker">From the coach</p>
        <h2 id="guides-title">Member guides</h2>
        {memberGuides.map(({ title, href }) =>
          <a key={title} className="guide" href={href} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
              <path d="M5 2h9l5 5v15H5zM13 2v6h6M8 12h8m-8 4h6" />
            </svg>
            {title}<Arrow />
          </a>
        )}
      </section>
      <section id="gear" aria-labelledby="gear-title">
        <p className="kicker">Coach’s picks</p>
        <h2 id="gear-title">Recommended<br /><em>gear.</em></h2>
        <p>Shop the coach’s picks for training, recovery and everyday wear.</p>
        <a className="cta" href="https://a.co/d/0iSRl1Gx" target="_blank" rel="noopener noreferrer">
          Shop on Amazon <Arrow />
        </a>
      </section>
    </div>
  </>;
}

function Members() {
  const [loggedIn, setLoggedIn] = useState(false);
  const main = useRef(null);
  useEffect(() => {
    document.title = (loggedIn ? "Member Dashboard" : "Member Login") + " | No Limits Fitness";
    window.scrollTo({ top: 0, behavior: "instant" });
    main.current.focus({ preventScroll: true });
  }, [loggedIn]);
  function logout() {
    history.replaceState(null, "", location.pathname);
    setLoggedIn(false);
  }
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header>
      <div className="topbar wrap member-bar">
        <Logo href={home} />
        {loggedIn ? <>
          <nav aria-label="Members">
            <a href="#booking">Book a session</a>
            <a href="#guides">Guides</a>
            <a href="#gear">Gear</a>
          </nav>
          <button className="log-out" type="button" onClick={logout}>Log out
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="2">
              <path d="M10 3H3v18h7m-1-9h13m-5-5 5 5-5 5" />
            </svg>
          </button>
        </> : <a className="back-home" href={home}><Arrow /> Back to site</a>}
      </div>
    </header>
    <main className="member-main" id="main" ref={main} tabIndex={-1}>
      {loggedIn ? <Dashboard /> : <Login onLogin={() => setLoggedIn(true)} />}
    </main>
    <footer className="wrap">
      <Logo href={home} />
      <small>© {new Date().getFullYear()} No Limits Fitness · Austin, TX</small>
      <div className="contact-links">
        <a href={home + "#events"}>Upcoming events</a>
        <a href={instagram} target="_blank" rel="noreferrer" aria-label="No Limits on Instagram"><SymbolIcon name="instagram" /></a>
      </div>
    </footer>
  </>;
}

createRoot(document.getElementById("root")).render(<Members />);
