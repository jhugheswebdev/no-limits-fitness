import React from "react";
const logoImage = import.meta.env.BASE_URL + "media/logo.webp";

export function Arrow() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
    <path d="M2 12h19m-8-8 8 8-8 8" />
  </svg>;
}

export function Stroke() {
  return <svg className="stroke" aria-hidden="true" viewBox="0 0 320 22" preserveAspectRatio="none">
    <path fill="currentColor" d="M0 19Q114 -7 275 4l-19 1q36 1 64 5l-41 -2 23 3Q183 3 109 15l21 -1 -32 7 -18 -1 4 -4 -72 5 25 -5z" />
    <path fill="currentColor" d="M146 14q68-9 148-1l-43-2q-46 0-105 3" />
  </svg>;
}

export function Logo({ onClick, href = "#top" }) {
  return <a className="site-logo" href={href} aria-label="No Limits Fitness home" onClick={onClick}>
    <img src={logoImage} width="600" height="600" alt="No Limits Fitness" />
  </a>;
}

const symbols = {
  member: <>
    <circle cx="24" cy="15" r="9" />
    <path d="M7 43v-3a17 13 0 0 1 34 0v3" />
  </>,
  training: <g transform="rotate(-27 24 24)" strokeWidth="3.8" strokeLinecap="round">
    <path d="M3 21v6m5-12v18m6-23v28m20-28v28m6-23v18m5-12v6M14 24h20" />
  </g>,
  community: <>
    <circle cx="24" cy="14" r="7" />
    <path d="M12 42v-5a12 12 0 0 1 24 0v5zM12 10a6 6 0 1 0 0 12M36 10a6 6 0 1 1 0 12M12 26Q2 26 2 36v3h5m29-13q10 0 10 10v3h-5" />
  </>,
  lifestyle: <path fill="currentColor" stroke="none" d="M22 2h18L25 20h14L10 47l9-21H7z" />,
  instagram: <>
    <rect x="4" y="4" width="40" height="40" rx="12" />
    <circle cx="24" cy="24" r="10" />
    <circle cx="36" cy="12" r="1.5" />
  </>,
};

export function SymbolIcon({ name }) {
  return <svg className="symbol" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3.2">
    {symbols[name]}
  </svg>;
}
