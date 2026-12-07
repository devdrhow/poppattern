import { copyFileSync } from "node:fs";

// GitHub Pages serves this file at the original URL for missing paths.
// It is a copy of the app shell so /app/city/... and /app/compare keep working.
copyFileSync("dist/app/index.html", "dist/404.html");
