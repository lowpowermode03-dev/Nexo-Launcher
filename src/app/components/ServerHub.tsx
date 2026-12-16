"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Activity, ArrowDownToLine, ArrowRight, Check, CircleHelp, ExternalLink, Gauge, Globe2, Plus, Radio, RefreshCw, ShieldCheck, Trash2, Wifi, WifiOff, X } from "lucide-react";

const SERVERS_KEY = "nexo-server-monitor-v1";
const WISP_KEY = "nexo-wisp-setup-v1";

type ServerEntry = { id: string; name: string; address: string };
type LiveStatus = { state: "connecting" | "online" | "offline"; ping?: number; players?: number; maxPlayers?: number; motd?: string[] };

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function normalizeWssAddress(value: string) {
  const raw = value.trim();
  if (!raw) throw new Error("Enter a server WebSocket address.");
  const address = /^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `wss://${raw}`;
  const url = new URL(address);
  if (url.protocol !== "wss:" && !(url.protocol === "ws:" && window.location.protocol === "http:")) {
    throw new Error("Use a secure wss:// address in this browser.");
  }
  if (!url.hostname || url.username || url.password) throw new Error("Enter a valid WebSocket address.");
  return url.toString();
}

function readMotd(data: unknown): { players: number; maxPlayers: number; motd: string[] } | null {
  if (!data || typeof data !== "object") return null;
  const packet = data as { type?: unknown; data?: { online?: unknown; max?: unknown; motd?: unknown } };
  if (typeof packet.type !== "string" || packet.type.toLowerCase() !== "motd" || !packet.data) return null;
  const lines = Array.isArray(packet.data.motd) ? packet.data.motd.filter((line): line is string => typeof line === "string").slice(0, 2) : [];
  return {
    players: typeof packet.data.online === "number" ? packet.data.online : 0,
    maxPlayers: typeof packet.data.max === "number" ? packet.data.max : 0,
    motd: lines,
  };
}

function LiveServerCard({ server, onStatus, onRemove }: { server: ServerEntry; onStatus: (id: string, status: LiveStatus) => void; onRemove: (id: string) => void }) {
  const [status, setStatus] = useState<LiveStatus>({ state: "connecting" });
  const publish = useCallback((next: LiveStatus) => { setStatus(next); onStatus(server.id, next); }, [onStatus, server.id]);

  useEffect(() => {
    let active = true;
    let socket: WebSocket | null = null;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let interval: ReturnType<typeof setInterval> | undefined;

    const probe = () => {
      if (!active) return;
      publish({ state: "connecting" });
      let started = Date.now();
      let answered = false;
      try {
        socket = new WebSocket(normalizeWssAddress(server.address));
        socket.onopen = () => {
          started = Date.now();
          try { socket?.send("Accept: MOTD"); } catch { /* onerror/timeout will report the failure */ }
        };
        socket.onmessage = (event) => {
          if (typeof event.data !== "string") return;
          let parsed: unknown;
          try { parsed = JSON.parse(event.data); } catch { return; }
          const result = readMotd(parsed);
          if (!result || answered || !active) return;
          answered = true;
          if (timeout) clearTimeout(timeout);
          publish({ state: "online", ping: Date.now() - started, ...result });
          socket?.close();
        };
        socket.onerror = () => {
          if (answered || !active) return;
          answered = true;
          if (timeout) clearTimeout(timeout);
          publish({ state: "offline" });
        };
        socket.onclose = () => {
          if (!answered && active) {
            answered = true;
            if (timeout) clearTimeout(timeout);
            publish({ state: "offline" });
          }
        };
        timeout = setTimeout(() => {
          if (!answered && active) {
            answered = true;
            publish({ state: "offline" });
            socket?.close();
          }
        }, 7000);
      } catch {
        publish({ state: "offline" });
      }
    };

    probe();
    interval = setInterval(probe, 45_000);
    return () => {
      active = false;
      if (timeout) clearTimeout(timeout);
      if (interval) clearInterval(interval);
      socket?.close();
    };
  }, [server.address, publish]);

  const label = status.state === "online" ? "Online" : status.state === "connecting" ? "Checking" : "Offline";
  return <article className="monitor-card">
    <div className="monitor-card-top"><div className={`monitor-indicator ${status.state}`}><span />{label}</div><button className="monitor-remove" onClick={() => onRemove(server.id)} aria-label={`Remove ${server.name}`} title="Remove server"><Trash2 size={15} /></button></div>
    <div className="monitor-name-row"><div className="server-symbol"><Globe2 size={19} /></div><div className="monitor-name"><h3>{server.name}</h3><span title={server.address}>{server.address}</span></div></div>
    <p className="monitor-motd">{status.motd?.length ? status.motd.join(" · ") : status.state === "connecting" ? "Waiting for server response…" : status.state === "offline" ? "No Eaglercraft WebSocket response. Check the address or try a Wisp-compatible client." : "Server responded."}</p>
    <div className="monitor-stats"><span><Activity size={14} /><strong>{status.state === "online" ? `${status.ping} ms` : "—"}</strong><small>latency</small></span><span><Wifi size={14} /><strong>{status.state === "online" ? `${status.players ?? 0}/${status.maxPlayers ?? 0}` : "—"}</strong><small>players</small></span><a href={server.address.replace(/^wss:/i, "https:").replace(/^ws:/i, "http:")} target="_blank" rel="noreferrer" title="Open server address"><ExternalLink size={14} /></a></div>
  </article>;
}

export function ServerHub({ onLaunchWisp }: { onLaunchWisp: () => void }) {
  const [servers, setServers] = useState<ServerEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, LiveStatus>>({});
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [wispEndpoint, setWispEndpoint] = useState("");
  const [wispBundleUrl, setWispBundleUrl] = useState("");
  const [javaHost, setJavaHost] = useState("");
  const [javaPort, setJavaPort] = useState("25565");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SERVERS_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) setServers(parsed.filter((item): item is ServerEntry => item && typeof item.id === "string" && typeof item.name === "string" && typeof item.address === "string"));
      const setup = localStorage.getItem(WISP_KEY);
      if (setup) {
        const saved = JSON.parse(setup) as { endpoint?: string; bundle?: string; host?: string; port?: string };
        setWispEndpoint(saved.endpoint ?? ""); setWispBundleUrl(saved.bundle ?? ""); setJavaHost(saved.host ?? ""); setJavaPort(saved.port ?? "25565");
      }
    } catch { /* Use an empty local library when storage is unavailable. */ }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(SERVERS_KEY, JSON.stringify(servers));
  }, [loaded, servers]);

  const updateStatus = useCallback((id: string, status: LiveStatus) => {
    setStatuses((current) => ({ ...current, [id]: status }));
  }, []);
  const onlineCount = useMemo(() => servers.filter((server) => statuses[server.id]?.state === "online").length, [servers, statuses]);

  const addServer = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError("");
    let safeAddress = "";
    try { safeAddress = normalizeWssAddress(address); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Enter a valid server address."); return; }
    if (servers.some((server) => server.address.toLowerCase() === safeAddress.toLowerCase())) { setError("That server is already on your watchlist."); return; }
    setServers((current) => [{ id: makeId(), name: name.trim() || new URL(safeAddress).hostname, address: safeAddress }, ...current]);
    setName(""); setAddress("");
  };

  const removeServer = (id: string) => {
    setServers((current) => current.filter((server) => server.id !== id));
    setStatuses((current) => { const next = { ...current }; delete next[id]; return next; });
  };

  const copyWispDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError(""); setCopied(false);
    let endpoint = "";
    try { endpoint = normalizeWssAddress(wispEndpoint); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Enter a valid Wisp WebSocket endpoint."); return; }
    if (!javaHost.trim() || !/^\d+$/.test(javaPort) || Number(javaPort) < 1 || Number(javaPort) > 65535) {
      setError("Enter a Java server host and a port from 1 to 65535."); return;
    }
    let bundle = "";
    if (wispBundleUrl.trim()) {
      try {
        const parsed = new URL(wispBundleUrl.trim());
        if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password) throw new Error();
        bundle = parsed.toString();
      } catch { setError("The optional Wisp bundle must be a valid HTTPS URL from a source you trust."); return; }
    }
    const setup = { endpoint, bundle, host: javaHost.trim(), port: javaPort };
    localStorage.setItem(WISP_KEY, JSON.stringify(setup));
    try {
      await navigator.clipboard.writeText(`Java server: ${setup.host}:${setup.port}\nWisp WebSocket: ${endpoint}${bundle ? `\nWisp injector bundle: ${bundle}` : ""}`);
      setCopied(true);
    } catch {
      setError("Clipboard access was blocked. Copy the endpoint and host from the fields instead.");
    }
  };

  return <section className="server-hub">
    <div className="hub-heading"><div><div className="section-overline"><Radio size={13} /> LIVE NETWORK <span className="title-line" /></div><h2>Server monitor</h2><p>Watch Eaglercraft WebSocket servers from your browser. Your watchlist stays on this device.</p></div><a className="directory-link" href="https://topeaglerservers.com" target="_blank" rel="noreferrer">Find community servers <ExternalLink size={14} /></a></div>

    <div className="monitor-summary"><div className="summary-symbol"><Activity size={20} /></div><div className="summary-copy"><strong>{servers.length ? `${onlineCount} of ${servers.length} online` : "Your server watchlist"}</strong><span>Live MOTD ping · refreshes every 45 seconds</span></div><span className="summary-live"><i />LIVE MONITOR</span></div>

    <div className="server-controls"><form className="add-server-form" onSubmit={addServer}>
      <div className="form-heading"><div><strong>Add a server to monitor</strong><span>Paste an Eaglercraft WSS address or a host with a WebSocket endpoint.</span></div><Plus size={17} /></div>
      <div className="server-form-grid"><label>Server name<input value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. My favorite server" maxLength={48} /></label><label>WSS server address<input value={address} onChange={(event) => setAddress(event.target.value)} placeholder="wss://play.example.net" required maxLength={240} /></label><button type="submit" className="add-server-button"><Plus size={15} /> Add to monitor</button></div>
      <div className="form-hint"><ShieldCheck size={13} /> The monitor connects directly from your browser. Only add servers you trust.</div>
    </form>

    {servers.length ? <div className="monitor-grid">{servers.map((server) => <LiveServerCard key={server.id} server={server} onStatus={updateStatus} onRemove={removeServer} />)}</div> : <div className="monitor-empty"><div className="empty-icon"><Radio size={21} /></div><strong>No servers on your watchlist yet</strong><span>Find an Eaglercraft server, paste its secure WebSocket address above, and Nexo will check its ping and player count.</span></div>}
    </div>

    <div className="wisp-card">
      <div className="wisp-card-heading"><div className="wisp-icon">⌁</div><div><div className="wisp-kicker">JAVA SERVER BRIDGE</div><h3>Connect through Wisp</h3><p>Use a Wisp-compatible Eaglercraft build with a bridge you trust.</p></div><a className="wisp-badge" href="https://github.com/MercuryWorkshop/wisp-js" target="_blank" rel="noreferrer">WISP DOCS <ExternalLink size={11} /></a></div>
      <form className="wisp-form" onSubmit={copyWispDetails}>
        <label>Wisp WebSocket endpoint<input value={wispEndpoint} onChange={(event) => setWispEndpoint(event.target.value)} placeholder="wss://your-wisp-host.example/wisp/" required maxLength={240} /></label>
        <div className="wisp-target-row"><label>Java server host<input value={javaHost} onChange={(event) => setJavaHost(event.target.value)} placeholder="mc.example.net" required maxLength={253} /></label><label>Port<input type="number" min="1" max="65535" value={javaPort} onChange={(event) => setJavaPort(event.target.value)} required /></label></div>
        <label className="wisp-bundle-input">Optional Wisp injection bundle<input value={wispBundleUrl} onChange={(event) => setWispBundleUrl(event.target.value)} placeholder="https://trusted-host.example/wisp-bundle.js" maxLength={500} /></label>
        <div className="wisp-actions"><button className="copy-setup-button" type="submit">{copied ? <Check size={15} /> : <ArrowDownToLine size={15} />}{copied ? "Copied connection details" : "Copy connection details"}</button><button className="launch-wisp-button" type="button" onClick={onLaunchWisp}>Launch WispCraft <ArrowRight size={15} /></button></div>
      </form>
      <div className="wisp-notice"><CircleHelp size={15} /><span>When a separate asset host is configured, its launcher can add the saved server list and Wisp settings to supported clients; an optional bundle runs inside that isolated game origin. This is not compatible with every client, and Nexo does not host a public proxy. Only use Wisp endpoints and injector bundles you trust—they can relay or inspect connection traffic.</span></div>
    </div>

    {error && <div className="hub-error" role="alert"><X size={15} />{error}<button onClick={() => setError("")} aria-label="Dismiss"><X size={14} /></button></div>}
  </section>;
}

const performanceTips = [
  { id: "render", title: "Lower render distance", note: "Try 4–6 chunks first. This is usually the biggest FPS gain." },
  { id: "graphics", title: "Set graphics to Fast", note: "Reduce visual effects and avoid fancy graphics if frame rate is low." },
  { id: "clouds", title: "Turn clouds and smooth lighting off", note: "These effects cost GPU time on older or integrated graphics." },
  { id: "particles", title: "Reduce particles", note: "Choose Minimal in the client's video settings." },
  { id: "fullscreen", title: "Try fullscreen and close heavy tabs", note: "Give the browser more room and free system memory for the game." },
];

export function PerformancePanel() {
  const [checked, setChecked] = useState<string[]>([]);
  useEffect(() => {
    try { const saved: unknown = JSON.parse(localStorage.getItem("nexo-fps-checklist") ?? "[]"); if (Array.isArray(saved)) setChecked(saved.filter((item): item is string => typeof item === "string")); } catch { /* Start fresh. */ }
  }, []);
  const toggle = (id: string) => setChecked((current) => {
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    localStorage.setItem("nexo-fps-checklist", JSON.stringify(next));
    return next;
  });

  return <section className="performance-page">
    <div className="hub-heading"><div><div className="section-overline"><Gauge size={13} /> PERFORMANCE <span className="title-line" /></div><h2>FPS tune-up</h2><p>Practical settings to try inside the game client. Your checklist saves on this device.</p></div></div>
    <div className="fps-hero"><div className="fps-icon"><Gauge size={23} /></div><div><strong>Get smoother gameplay</strong><p>Game builds are separate third-party HTML files, so Nexo cannot safely inject a generic FPS hack or change each client's internal settings. These in-game adjustments are the reliable place to start.</p></div><span className="fps-progress">{checked.length}/{performanceTips.length} DONE</span></div>
    <div className="fps-checklist">{performanceTips.map((tip, index) => <button key={tip.id} className={`fps-tip ${checked.includes(tip.id) ? "tip-done" : ""}`} onClick={() => toggle(tip.id)}><span className="tip-number">{String(index + 1).padStart(2, "0")}</span><span className="tip-copy"><strong>{tip.title}</strong><small>{tip.note}</small></span><span className="tip-check">{checked.includes(tip.id) && <Check size={15} />}</span></button>)}</div>
    <div className="fps-footnote"><ShieldCheck size={15} /><span>Avoid browser “FPS booster” extensions and unknown injected scripts. They cannot reliably optimize every client and may compromise your game data.</span></div>
  </section>;
}
