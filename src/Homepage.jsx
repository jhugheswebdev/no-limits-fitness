import React, { useEffect, useRef, useState } from "react";
import { Arrow, Logo, Stroke, SymbolIcon } from "./Artwork.jsx";
import { hero, instagram, pillars, questionnaires, skyline } from "./content.js";
import { Events } from "./Events.jsx";
import { useInstagramPosts } from "./useInstagramPosts.js";

const navigation = ["About", "Training", "Community", "Events"];

function Signup({ kind = "workout", children }) {
  return <a className="cta" href={questionnaires[kind]} target="_blank" rel="noopener noreferrer">{children}<Arrow /></a>;
}

// Training and Community share a row on wide screens. Respect the selected
// anchor until they separate into distinct sections on smaller screens.
function useActiveSection() {
  const [active, setActive] = useState("");
  useEffect(() => {
    const targets = navigation.map(label => document.getElementById(label.toLowerCase()));
    function update() {
      const line = Math.min(window.innerHeight * .36, 280);
      const visible = targets.filter(section => {
        const { top, bottom } = section.getBoundingClientRect();
        return top <= line && bottom > line;
      });
      const selected = visible.find(section => "#" + section.id === window.location.hash);
      setActive((selected ?? visible[0])?.id ?? "");
    }
    update();
    const changes = ["scroll", "resize", "hashchange"];
    changes.forEach(event => window.addEventListener(event, update));
    return () => changes.forEach(event => window.removeEventListener(event, update));
  }, []);
  return active;
}

function Header() {
  const active = useActiveSection();
  const [open, setOpen] = useState(false);
  const menu = useRef(null);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 821px)");
    const close = () => setOpen(false);
    const dismiss = event => {
      if (!event.target.closest("#navigation, .menu-toggle")) close();
    };
    document.addEventListener("pointerdown", dismiss);
    desktop.addEventListener("change", close);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      desktop.removeEventListener("change", close);
    };
  }, [open]);

  return <header onKeyDown={event => {
    if (open && event.key === "Escape") {
      setOpen(false);
      menu.current.focus();
    }
  }} onBlur={event => {
    if (event.relatedTarget && !event.relatedTarget.closest("#navigation, .menu-toggle")) setOpen(false);
  }}>
    <div className="wrap topbar">
      <Logo onClick={() => setOpen(false)} />
      <button className="menu-toggle" ref={menu} aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open} aria-controls="navigation" onClick={() => setOpen(!open)}>
        <span /><span />
      </button>
      <nav aria-label="Main" id="navigation" className={open ? "expanded" : ""}>
        {navigation.map(label => <a key={label} href={"#" + label.toLowerCase()}
          aria-current={active === label.toLowerCase() ? "location" : undefined}
          onClick={() => setOpen(false)}>{label}</a>)}
        <a className="member-link" href={import.meta.env.BASE_URL + "members.html"}>
          <SymbolIcon name="member" /> Member login
        </a>
      </nav>
      <Signup>Try a group workout</Signup>
    </div>
  </header>;
}

function HeroMedia() {
  const video = useRef(null);
  const manualPlay = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);

  function play(clip) {
    clip.play().catch(error => {
      // Keep the poster and Play button when the browser blocks autoplay.
      if (error.name !== "AbortError" && error.name !== "NotAllowedError") setFailed(true);
    });
  }

  useEffect(() => {
    const clip = video.current;
    if (!clip) return;
    clip.muted = true;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = false;
    function syncPlayback() {
      const enabled = manualPlay.current ?? !motion.matches;
      if (!enabled || !inView || document.hidden || document.querySelector("dialog[open]")) {
        clip.pause();
      } else if (clip.paused) {
        play(clip);
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(clip);
    motion.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    document.addEventListener("toggle", syncPlayback, true);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      document.removeEventListener("toggle", syncPlayback, true);
    };
  }, [failed]);

  function toggle() {
    const clip = video.current;
    manualPlay.current = clip.paused;
    if (clip.paused) play(clip);
    else clip.pause();
  }

  const poster = <picture>
    <source media="(max-width: 600px)" srcSet={hero.smallImage} />
    <img className="hero-media" src={hero.image} alt={hero.alt} fetchpriority="high" />
  </picture>;
  if (!hero.video || failed) return poster;
  return <>
    {poster}
    <video className={started ? "hero-media has-frame" : "hero-media"} ref={video} muted loop playsInline preload="none"
      src={hero.video} aria-label="No Limits workouts and community outings in Austin"
      onPlaying={() => { setStarted(true); setPlaying(true); }}
      onPause={() => setPlaying(false)} onError={() => setFailed(true)} />
    <button type="button" className="video-control" onClick={toggle}>
      <svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true">
        <path d={playing ? "M4 3h4v14H4zM12 3h4v14h-4z" : "M5 2l13 8L5 18z"} />
      </svg>
      {playing ? "Pause reel" : "Play reel"}
    </button>
  </>;
}

function Hero() {
  return <section className="hero" aria-labelledby="tagline">
    <HeroMedia />
    <div className="wrap hero-inner">
      <p className="location">
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path fillRule="evenodd" d="M12 1a8.5 8.5 0 0 0-8.5 8.5C3.5 15 12 23 12 23s8.5-8 8.5-13.5A8.5 8.5 0 0 0 12 1M12 6a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7" />
        </svg>
        Austin, TX
      </p>
      <h1 id="tagline">
        <span>Build a</span>{" "}
        <span>Stronger body.</span>{" "}
        <em>Live a bigger life.<Stroke /></em>
      </h1>
      <p className="summary">Join a group workout in Austin. Meet people who cheer you through the last rep and invite you out on Saturday.</p>
      <Signup>Try a group workout</Signup>
    </div>
    <div className="rip" aria-hidden="true" />
  </section>;
}

function Pillars() {
  return <section className="pillars" aria-label="What we do">
    <div className="wrap grid">
      {pillars.map(({ id, image, alt, title, text }) => (
        <article key={id} id={id} className="pillar">
          <img src={image} alt={alt} loading="lazy" decoding="async" />
          <h2><SymbolIcon name={id} /><span>{title}</span></h2>
          <p>{text}</p>
        </article>
      ))}
    </div>
  </section>;
}

function Mission() {
  return <section id="about" className="mission wrap" aria-labelledby="mission-title">
    <div>
      <p className="kicker">From the coach</p>
      <h2 id="mission-title">A place you can<br /><em>come back to.</em></h2>
    </div>
    <div className="mission-copy">
      <p>I love seeing somebody get stronger. My favorite part of coaching is watching them come out of their shell. They’re going out more and trying new things.</p>
      <p>I want you to have people around you who make it easy to be yourself and give you a little push when you need it. Even if it’s been months since we trained together, you’ve still got a place here.</p>
    </div>
  </section>;
}

function Social() {
  const instagramPosts = useInstagramPosts();
  return <section id="instagram" className="wrap social" aria-labelledby="social-title">
    <div>
      <p className="kicker">On Instagram</p>
      <h2 id="social-title">Life at No Limits</h2>
      <a className="instagram-profile" href={instagram} target="_blank" rel="noreferrer">
        <SymbolIcon name="instagram" /> @nolimits_atx <Arrow />
      </a>
    </div>
    <div className="instagram-feed">
      {instagramPosts.map(({ id, video, label, src }, index) => (
        <a key={id} href={`https://www.instagram.com/p/${id}/`} target="_blank" rel="noreferrer">
          <img src={src} loading="lazy" decoding="async"
            alt={`View Instagram ${video ? "reel" : "post"} — ${label || `No Limits ${index + 1}`}`} />
          {video && <svg viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
            <path d="M5 3.5a1.5 1.5 0 0 1 2.3-1.3l10.1 6.5a1.5 1.5 0 0 1 0 2.6L7.3 17.8A1.5 1.5 0 0 1 5 16.5Z" />
          </svg>}
        </a>
      ))}
    </div>
  </section>;
}

function FirstWorkout() {
  return <section className="wrap first-workout" aria-labelledby="first-title">
    <div>
      <p className="kicker">New here?</p>
      <h2 id="first-title">Getting started</h2>
    </div>
    <div className="questions">
      <details>
        <summary>Can I come on my own?</summary>
        <p>Absolutely. You don’t have to walk in ready to talk to everybody. Come say hey to the coach and we’ll make the introductions.</p>
      </details>
      <details>
        <summary>What if I can’t make every workout?</summary>
        <p>You don’t have to hit every workout or follow a meal plan perfectly to be part of No Limits. Tell us what your week looks like. We’ll help you figure out where training and recovery fit.</p>
      </details>
      <details>
        <summary>How do I try a workout or meet up with the group?</summary>
        <p>For a group workout, fill out the <a href={questionnaires.workout} target="_blank" rel="noopener noreferrer">No Limits questionnaire</a>. If you’d rather meet us out in Austin, check <a href="#events">upcoming events</a> for the next get-together. You can do both without Instagram.</p>
      </details>
    </div>
  </section>;
}

function Invitation() {
  return <section className="invitation" aria-labelledby="join-title">
    <img src={skyline} alt="" loading="lazy" />
    <div className="rip" aria-hidden="true" />
    <h2 id="join-title">Come hang with us.<br />Start your next chapter.</h2>
    <p>Want to get stronger, meet people in Austin or just get out of the house? Tell us what brought you here.</p>
    <Signup kind="community">Join the No Limits community</Signup>
  </section>;
}

function useScrollReveals() {
  useEffect(() => {
    if (!window.IntersectionObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("arrived");
        observer.unobserve(entry.target);
      }
    }, { threshold: .08 });
    document.querySelectorAll(".pillar, .mission, .events, .social, .first-workout, .invitation").forEach(section => {
      if (section.getBoundingClientRect().top > window.innerHeight) observer.observe(section);
    });
    return () => observer.disconnect();
  }, []);
}

export function Homepage() {
  useScrollReveals();
  return <div id="top">
    <a className="skip" href="#main">Skip to content</a>
    <Header />
    <main id="main" tabIndex={-1}>
      <Hero />
      <Pillars />
      <Mission />
      <Events />
      <Social />
      <FirstWorkout />
      <Invitation />
    </main>
    <footer className="wrap">
      <Logo />
      <small>© {new Date(__RENDERED_AT__ ?? Date.now()).getUTCFullYear()} No Limits Fitness · Austin, TX</small>
      <div className="contact-links">
        <a href={questionnaires.community} target="_blank" rel="noopener noreferrer">Contact the team</a>
        <a href={instagram} target="_blank" rel="noreferrer" aria-label="No Limits on Instagram"><SymbolIcon name="instagram" /></a>
      </div>
    </footer>
  </div>;
}
