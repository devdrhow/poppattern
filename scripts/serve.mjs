import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const rootArg = process.argv[2] || ".";
const root = join(dirname(fileURLToPath(import.meta.url)), "..", rootArg);
const port = Number(process.env.PORT || 4173);
const base = "/poppattern";

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".woff2": "font/woff2",
  ".json": "application/json",
};

function send(res, status, body, type) {
  res.writeHead(status, { "content-type": type || "text/plain; charset=utf-8" });
  res.end(body);
}

createServer((req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  let path = decodeURIComponent(url.pathname);
  if (path === base) {
    res.writeHead(302, { location: base + "/" });
    res.end();
    return;
  }
  if (!path.startsWith(base + "/") && path !== base) {
    send(res, 404, "Not found");
    return;
  }
  let rel = path.slice(base.length) || "/";
  if (rel.endsWith("/")) rel += "index.html";
  const file = normalize(join(root, rel));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
    const fallback = join(root, "404.html");
    if (existsSync(fallback)) {
      send(res, 404, readFileSync(fallback), types[".html"]);
      return;
    }
    send(res, 404, "Not found");
    return;
  }
  send(res, 200, readFileSync(file), types[extname(file)] || "application/octet-stream");
}).listen(port, "0.0.0.0", () => {
  console.log("Serving " + root + " at http://localhost:" + port + base + "/");
});
