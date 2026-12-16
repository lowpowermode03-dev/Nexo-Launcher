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
  const gameIdLiteral = escapeForScript(searchParams.get("nexoGameId") || "");
  const integrations = `<script>(function(){
try{if(${wispLiteral})localStorage.setItem('wispcraft_wispurl',${wispLiteral})}catch(e){}
var servers=${serversLiteral};function addServers(){var o=window.eaglercraftXOpts;if(!o)return false;var list=Array.isArray(o.servers)?o.servers:[];var seen=list.map(function(s){return s&&s.addr});servers.forEach(function(s){if(seen.indexOf(s.addr)<0){list.push(s);seen.push(s.addr)}});o.servers=list;return true}
if(servers.length){if(!addServers()){var n=0,t=setInterval(function(){if(addServers()||++n>200)clearInterval(t)},50)}}
})();</script>${safeBundle ? `<script src=${escapeForScript(safeBundle)}></script>` : ""}`;
  const offlineBootstrap = `<script>(function(){if(!('serviceWorker'in navigator)||!window.isSecureContext)return;var gameId=${gameIdLiteral};navigator.serviceWorker.addEventListener('message',function(e){if(e.data&&e.data.type==='NEXO_GAME_CACHED'&&window.parent!==window)window.parent.postMessage(e.data,'*')});navigator.serviceWorker.register('/nexo-offline-sw.js',{scope:'/'}).then(function(){return navigator.serviceWorker.ready}).then(function(){function cachePage(){var worker=navigator.serviceWorker.controller;if(!worker)return false;worker.postMessage({type:'CACHE_CURRENT_PAGE',url:location.href,gameId:gameId});return true}if(!cachePage())navigator.serviceWorker.addEventListener('controllerchange',cachePage,{once:true})}).catch(function(){})})();</script>`;
  return integrations + offlineBootstrap;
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

const offlineWorker = `const CACHE_NAME = "nexo-game-pages-v1";
const MAX_PAGES = 3;
function isGamePage(value) {
  try {
    const url = new URL(value);
    return url.origin === self.location.origin && /^\\/(all-of-eaglercraft|eaglercraft-versions)\\//.test(url.pathname) && url.pathname.toLowerCase().endsWith(".html");
  } catch { return false; }
}
async function storePage(request, response) {
  if (!response.ok || !(response.headers.get("content-type") || "").includes("text/html")) return false;
  const cache = await caches.open(CACHE_NAME);
  try { await cache.put(request, response.clone()); }
  catch {
    const keys = await cache.keys();
    if (keys.length) await cache.delete(keys[0]);
    await cache.put(request, response.clone());
  }
  const keys = await cache.keys();
  while (keys.length > MAX_PAGES) await cache.delete(keys.shift());
  return true;
}
self.addEventListener("install", event => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate" || !isGamePage(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      await storePage(request, response);
      return response;
    } catch {
      return new Response("This game has not been cached on this device yet. Connect once and open it in Nexo to prepare offline play.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
  })());
});
self.addEventListener("message", event => {
  const data = event.data;
  if (!data || data.type !== "CACHE_CURRENT_PAGE" || typeof data.url !== "string" || !isGamePage(data.url)) return;
  event.waitUntil((async () => {
    try {
      const url = new URL(data.url);
      const request = new Request(url, { method: "GET", credentials: "same-origin", cache: "reload" });
      const response = await fetch(request);
      const saved = await storePage(request, response);
      if (saved && event.source && "postMessage" in event.source) event.source.postMessage({ type: "NEXO_GAME_CACHED", gameId: typeof data.gameId === "string" ? data.gameId : "", cachedAt: Date.now() });
    } catch { /* Offline cache is best-effort and must never block the running game. */ }
  })());
});`;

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
  if (requestUrl.pathname === "/nexo-offline-sw.js") {
    response.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache", "Service-Worker-Allowed": "/", "X-Content-Type-Options": "nosniff" });
    response.end(request.method === "HEAD" ? undefined : offlineWorker);
    return;
  }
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
  const injection = extension === ".html" ? parseInjection(requestUrl.searchParams) : "";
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
