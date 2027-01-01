import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

const files = [
  "index.html",
  "404.html",
  "favicon.svg",
  "logo.svg",
  "icon-dark.svg",
  "icon-light.svg",
  "og.jpg",
];
const dirs = ["css", "js", "fonts", "screens", "ar", "app"];

for (const file of files) {
  const from = join(root, file);
  if (!existsSync(from)) {
    if (file === "og.jpg") continue;
    throw new Error("Missing " + file);
  }
  cpSync(from, join(dist, file));
}
for (const dir of dirs) {
  cpSync(join(root, dir), join(dist, dir), { recursive: true });
}

writeFileSync(join(dist, ".nojekyll"), "");
console.log("Built marketing site to dist/");
