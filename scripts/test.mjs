import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function read(rel) {
  return readFileSync(join(root, rel), "utf8");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const html = read("index.html");
const css = read("css/site.css");
const theme = read("js/theme.js");
const app = read("app/index.html");
const missing = read("404.html");

const required = [
  "Know the place before you make the move.",
  "People. Data. A Bigger Picture.",
  "Open the web app",
  "Download for Android (test)",
  "https://devdrhow.github.io/poppattern-app/",
  "https://github.com/devdrhow/poppattern-app/releases/latest",
  "Coming soon to the App Store",
  "88 U.S. cities",
  "never a recommendation of where to live",
  "No realtor or lender partners",
  "Free for every user",
  "$60,714",
  "$44,253",
  "46.0%",
  "$51,167",
  "ACS 2020–2024",
  "BEA Regional Price Parities 2024",
  "never sells your location",
  "A project from The Upper Mint, LLC",
  "og:image",
  "favicon.svg",
];

for (const text of required) {
  assert(html.includes(text), "Landing page is missing: " + text);
}

assert(!html.includes("bottom-nav") && !html.includes("BottomNav"), "Marketing site must not include the app tab bar");
assert(!html.includes("Join the list"), "Outdated email signup should be gone");
assert(css.includes('[data-theme="light"]') && css.includes('[data-theme="dark"]'), "Theme tokens missing");
assert(css.includes("--bg: #ffffff"), "Light mode should use a white background");
assert(theme.includes("prefers-color-scheme"), "Theme should follow the system preference");
assert(theme.includes("localStorage"), "Theme toggle should remember the choice");
assert(app.includes("https://devdrhow.github.io/poppattern-app/"), "Old /app/ path must redirect");
assert(app.includes("refresh"), "Redirect page needs a meta refresh");
assert(missing.includes("/poppattern/app"), "404 page should send old app links onward");

for (const file of [
  "screens/search.png",
  "screens/story.png",
  "screens/compare.png",
  "screens/map.png",
  "logo.svg",
  "favicon.svg",
  "fonts/Inter-Regular.woff2",
]) {
  assert(existsSync(join(root, file)), "Missing asset " + file);
}

console.log("Marketing site checks passed.");
