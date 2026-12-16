import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { isAbsolute, join, relative, resolve } from "node:path";
import { StringDecoder } from "node:string_decoder";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

const root = resolve(process.env.GAME_ASSET_DIR || "game-assets");
const host = process.env.ASSET_HOST || "0.0.0.0";
const port = Number(process.env.ASSET_PORT || 8787);
const sources = new Set(["all-of-eaglercraft", "eaglercraft-versions"]);
const mimeTypes = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm", ".json": "application/json; charset=utf-8", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".otf": "font/otf", ".woff": "font/woff",
  ".woff2": "font/woff2", ".epk": "application/octet-stream", ".map": "application/json; charset=utf-8",
};

function escapeForScript(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

function parseInjection(searchParams) {
  const serversRaw = searchParams.get("nexoServers");
  const wisp = searchParams.get("nexoWisp");
  const bundle = searchParams.get("nexoWispBundle");
  if (!serversRaw && !wisp && !bundle) return "";

  let servers = [];
  if (serversRaw && serversRaw.length <= 7000) {
    try {
      const parsed = JSON.parse(serversRaw);
      if (Array.isArray(parsed)) servers = parsed.slice(0, 25).flatMap((item) => {
        if (!item || typeof item.name !== "string" || typeof item.addr !== "string" || item.name.length > 64 || item.addr.length > 300) return [];
        try {
          const address = new URL(item.addr);
          return address.protocol === "wss:" && address.hostname && !address.username && !address.password ? [{ name: item.name, addr: address.toString() }] : [];
        } catch { return []; }
      });
    } catch { /* Malformed launch configuration is ignored. */ }
  }

  let safeWisp = "";
  try {
    const address = new URL(wisp || "");
    if (address.protocol === "wss:" && address.hostname && !address.username && !address.password) safeWisp = address.toString();
  } catch { /* No valid Wisp endpoint. */ }

  let safeBundle = "";
  try {
    const url = new URL(bundle || "");
    if (url.protocol === "https:" && url.hostname && !url.username && !url.password) safeBundle = url.toString();
  } catch { /* No valid user-selected bundle. */ }

  const serversLiteral = escapeForScript(servers);
  const wispLiteral = escapeForScript(safeWisp);
  const injection = `<script>(function(){
try{if(${wispLiteral})localStorage.setItem('wispcraft_wispurl',${wispLiteral})}catch(e){}
var servers=${serversLiteral};function addServers(){var o=window.eaglercraftXOpts;if(!o)return false;var list=Array.isArray(o.servers)?o.servers:[];var seen=list.map(function(s){return s&&s.addr});servers.forEach(function(s){if(seen.indexOf(s.addr)<0){list.push(s);seen.push(s.addr)}});o.servers=list;return true}
if(servers.length){if(!addServers()){var n=0,t=setInterval(function(){if(addServers()||++n>200)clearInterval(t)},50)}}
})();</script>${safeBundle ? `<script src=${escapeForScript(safeBundle)}></script>` : ""}`;
  return injection;
}

function insertScriptStream(injection) {
  const decoder = new StringDecoder("utf8");
  let pending = "";
  let inserted = false;
  return new Transform({
    transform(chunk, _encoding, callback) {
      const text = decoder.write(chunk);
      if (inserted) { this.push(text); callback(); return; }
      pending += text;
      const match = /<head\b[^>]*>/i.exec(pending);
      if (match) {
        const end = match.index + match[0].length;
        this.push(pending.slice(0, end) + injection + pending.slice(end));
        pending = ""; inserted = true;
      } else if (pending.length > 1024 * 1024) {
        this.push(injection + pending); pending = ""; inserted = true;
      }
      callback();
    },
    flush(callback) {
      const remainder = decoder.end();
      if (!inserted) this.push(injection + pending + remainder);
      else if (remainder) this.push(remainder);
      callback();
    },
  });
}

const server = createServer(async (request, response) => {
  if (request.method === "OPTIONS") {
    response.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS" });
    response.end(); return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD, OPTIONS" }); response.end("Method not allowed"); return;
  }

  let requestUrl;
  try { requestUrl = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`); }
  catch { response.writeHead(400); response.end("Bad URL"); return; }
  let segments;
  try { segments = requestUrl.pathname.split("/").filter(Boolean).map(decodeURIComponent); }
  catch { response.writeHead(400); response.end("Bad path"); return; }
  if (segments.length < 2 || !sources.has(segments[0]) || segments.some((part) => part === "." || part === ".." || part.includes("\\") || part.includes("\0"))) {
    response.writeHead(404); response.end("Asset not found"); return;
  }
  const file = resolve(join(root, ...segments));
  const rel = relative(root, file);
  if (rel.startsWith("..") || isAbsolute(rel) || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404); response.end("Asset not found"); return;
  }

  const stat = statSync(file);
  const extension = file.slice(file.lastIndexOf(".")).toLowerCase();
  const headers = {
    "Content-Type": mimeTypes[extension] || "application/octet-stream",
    "Access-Control-Allow-Origin": "*",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=31536000, immutable",
  };
  if (requestUrl.searchParams.get("download") === "1") {
    const filename = segments.at(-1).replace(/[\r\n"\\]/g, "_");
    headers["Content-Disposition"] = `attachment; filename*=UTF-8''${encodeURIComponent(filename)}`;
    headers["Content-Type"] = "application/octet-stream";
  }
  const injection = extension === ".html" && requestUrl.searchParams.get("download") !== "1" ? parseInjection(requestUrl.searchParams) : "";
  if (!injection) headers["Content-Length"] = stat.size;
  if (request.method === "HEAD") { response.writeHead(200, headers); response.end(); return; }
  response.writeHead(200, headers);
  const stream = createReadStream(file);
  try {
    await pipeline(injection ? stream.pipe(insertScriptStream(injection)) : stream, response);
  } catch {
    if (!response.headersSent) { response.writeHead(500); response.end("Unable to serve asset"); }
    else response.destroy();
  }
});

server.listen(port, host, () => console.log(`Game assets: ${root}\nListening on http://${host}:${port}`));
