// DompetKeluarga — tiny static server for app/ (development + screenshots).
// Standard library only. Usage: node serve.ts [--port=8080]
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const APP = join(HERE, "app");
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
};

let port = 8080;
for (const arg of process.argv.slice(2)) {
  const m = arg.match(/^--port=(\d+)$/);
  if (m) port = Number(m[1]);
}

const server = createServer((req, res) => {
  const path = normalize("/" + (req.url || "/").split("?")[0]).replace(/^\/+/, "");
  const file = join(APP, path === "" ? "index.html" : path);
  if (!file.startsWith(APP) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("not found");
    return;
  }
  res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
});

server.listen(port, "127.0.0.1", () => {
  console.log(`DompetKeluarga at http://127.0.0.1:${port}/`);
});
