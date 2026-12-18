import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "@fontsource/anton/latin-400.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource-variable/dm-sans";
import "./homepage.css";
import { Homepage } from "./Homepage.jsx";

const root = document.getElementById("root");
const app = (
  <React.StrictMode>
    <Homepage />
  </React.StrictMode>
);
if (root.hasChildNodes()) {
  hydrateRoot(root, app);
} else {
  createRoot(root).render(app);
}
