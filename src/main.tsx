import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import { App } from "./App";
import { APP_NAME } from "./config";
import "./styles.css";

document.title = APP_NAME;

const root = document.getElementById("root");
if (!root) throw new Error("Missing root element");

const routerBasename = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/app`;

createRoot(root).render(
  <StrictMode>
    <BrowserRouter basename={routerBasename}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
