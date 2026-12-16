"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownUp, ArrowRight, Bookmark, ChevronDown, CircleHelp, Command, Download, ExternalLink, Gamepad2, Gauge, Grid2X2, Heart, Info, Menu, RadioTower, Search, Settings2, ShieldCheck, Sparkles, X } from "lucide-react";
import { Game, games } from "@/data/games";
import { PerformancePanel, ServerHub } from "@/app/components/ServerHub";

const tabs = ["Discover", "Vanilla", "Clients", "Servers", "Performance", "Favorites"] as const;
type Tab = typeof tabs[number];

function buildDownloadHref(game: Game) {
  const base = process.env.NEXT_PUBLIC_GAME_ASSET_BASE_URL?.trim();
  if (!base) return `/api/download/${encodeURIComponent(game.id)}`;
  const filePath = `${game.source}/${game.path}`.split("/").map(encodeURIComponent).join("/");
  return `${base.replace(/\/+$/, "")}/${filePath}?download=1`;
}

function buildLaunchHref(game: Game) {
  const params = new URLSearchParams();
  try {
    const rawServers = localStorage.getItem("nexo-server-monitor-v1");
    const parsed: unknown = rawServers ? JSON.parse(rawServers) : [];
    if (Array.isArray(parsed)) {
      const servers = parsed.slice(0, 25).flatMap((item) => item && typeof item.name === "string" && typeof item.address === "string" ? [{ name: item.name.slice(0, 64), addr: item.address }] : []);
      if (servers.length) params.set("servers", JSON.stringify(servers));
    }
    const rawWisp = localStorage.getItem("nexo-wisp-setup-v1");
    if (rawWisp) {
      const config = JSON.parse(rawWisp) as { endpoint?: string; bundle?: string };
      if (config.endpoint) params.set("wisp", config.endpoint);
      if (config.bundle) params.set("bundle", config.bundle);
    }
  } catch { /* Launch without optional local integrations if storage is unavailable. */ }
  const query = params.toString();
  return `/api/launch/${encodeURIComponent(game.id)}${query ? `?${query}` : ""}`;
}

function AppMark() {
  return <div className="brand-mark" aria-hidden="true"><span /><span /><span /><span /><span /><span /><span /></div>;
}

export default function Home() {
  const [tab, setTab] = useState<Tab>("Discover");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("Featured");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoritesLoaded, setFavoritesLoaded] = useState(false);
  const [activeGame, setActiveGame] = useState<Game | null>(null);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [showCount, setShowCount] = useState(24);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("nexo-favorites");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) setFavorites(parsed.filter((id): id is string => typeof id === "string" && games.some((game) => game.id === id)));
      }
    } catch {
      // Ignore malformed or unavailable browser storage and keep an empty list.
    }
    setFavoritesLoaded(true);
  }, []);

  useEffect(() => {
    if (favoritesLoaded) localStorage.setItem("nexo-favorites", JSON.stringify(favorites));
  }, [favorites, favoritesLoaded]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>(".search-box input")?.focus();
      }
      if (event.key === "Escape") {
        setActiveGame(null);
        setShowMobileNav(false);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    setShowCount(24);
  }, [tab, query, sort]);

  const filtered = useMemo(() => {
    let list = games.filter((game) => {
      const matchesTab = tab === "Vanilla" ? game.category === "Vanilla" : tab === "Clients" ? game.category === "Client" : tab === "Favorites" ? favorites.includes(game.id) : true;
      const haystack = `${game.title} ${game.version} ${game.category} ${game.tag}`.toLowerCase();
      return matchesTab && haystack.includes(query.toLowerCase());
    });
    if (sort === "A–Z") list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "Version") list = [...list].sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }));
    if (sort === "Featured" && tab === "Discover") list = [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    return list;
  }, [tab, query, sort, favorites]);
  const visibleGames = filtered.slice(0, showCount);

  const toggleFavorite = (id: string) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const launch = (game: Game) => setActiveGame(game);

  return (
    <main className="app-shell">
      <aside className={`sidebar ${showMobileNav ? "sidebar-open" : ""}`}>
        <div className="brand"><AppMark /><span className="brand-name">nexo<span className="brand-dot">.</span></span><button className="mobile-close icon-button" onClick={() => setShowMobileNav(false)} aria-label="Close menu"><X size={18} /></button></div>
        <div className="workspace-label">YOUR LIBRARY</div>
        <nav className="main-nav" aria-label="Game library">
          {tabs.map((item) => <button key={item} onClick={() => { setTab(item); setShowMobileNav(false); }} className={`nav-item ${tab === item ? "selected" : ""}`}>
            {item === "Discover" ? <Grid2X2 size={17} /> : item === "Vanilla" ? <Gamepad2 size={17} /> : item === "Clients" ? <Command size={17} /> : item === "Servers" ? <RadioTower size={17} /> : item === "Performance" ? <Gauge size={17} /> : <Heart size={17} />}
            <span>{item}</span>{item === "Favorites" && favorites.length > 0 && <span className="nav-count">{favorites.length}</span>}
          </button>)}
        </nav>
        <div className="sidebar-rule" />
        <div className="workspace-label source-label">GAME SOURCES</div>
        <a className="source-link" href="https://github.com/MilkdromedaStudios/all-of-eaglercraft" target="_blank" rel="noreferrer"><span className="source-dot dot-green" />all-of-eaglercraft<ExternalLink size={12} /></a>
        <a className="source-link" href="https://github.com/TheScrunkliest82/eaglercraft-versions" target="_blank" rel="noreferrer"><span className="source-dot dot-blue" />eaglercraft-versions<ExternalLink size={12} /></a>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><div><strong>Need a hand?</strong><span>Tips for getting started</span></div><ArrowRight size={14} /></div>
          <div className="profile-row"><div className="avatar">N</div><div className="profile-text"><strong>Player one</strong><span>Local profile</span></div><Settings2 size={17} className="profile-settings" /></div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={() => setShowMobileNav(true)} aria-label="Open menu"><Menu size={19} /></button>
          <div className="breadcrumb">Launcher <span>/</span> <strong>{tab}</strong></div>
          <div className="topbar-right"><div className="status-pill"><span className="live-dot" />All systems ready</div><div className="top-avatar">N</div></div>
        </header>

        <div className="content">
          {tab === "Discover" && <section className="hero">
            <div className="hero-copy"><div className="eyebrow"><Sparkles size={13} /> YOUR NEXT WORLD AWAITS</div><h1>Pick a world.<br /><span>Make it yours.</span></h1><p>All your favorite Eaglercraft builds, one click away. Find your version and jump right in.</p><button className="hero-cta" onClick={() => document.getElementById("library")?.scrollIntoView({ behavior: "smooth" })}>Explore library <ArrowRight size={16} /></button><div className="hero-note"><ShieldCheck size={14} /> No install. Just play.</div></div>
            <div className="hero-art" aria-hidden="true"><div className="art-glow" /><div className="pixel-cube cube-back"><i /><i /><i /></div><div className="pixel-cube cube-front"><i /><i /><i /></div><div className="floating-block block-one" /><div className="floating-block block-two" /><div className="floating-block block-three" /><div className="art-ground" /><div className="art-label"><span className="live-dot" /> READY WHEN YOU ARE</div></div>
            <div className="hero-index">01 <span>/</span> 04</div>
          </section>}

          {tab === "Servers" ? <ServerHub onLaunchWisp={() => { const client = games.find((game) => game.id === "wisp-craft-262u2"); if (client) launch(client); }} /> : tab === "Performance" ? <PerformancePanel /> : <section className={`library-section ${tab !== "Discover" ? "library-focused" : ""}`} id="library">
            <div className="section-heading"><div><div className="section-overline">THE COLLECTION <span className="title-line" /></div><h2>{tab === "Discover" ? "Find your game" : tab === "Favorites" ? "Your favorites" : `${tab} games`}<span className="result-count">{filtered.length.toString().padStart(2, "0")}</span></h2><p className="section-subtitle">Search every client and version in the community archives.</p></div><div className="collection-note"><span className="collection-graphic"><Grid2X2 size={18} /></span><div><strong>{games.length} builds</strong><span>across 2 community archives</span></div></div></div>
            <div className="toolbar"><div className="filter-tabs" role="tablist" aria-label="Filter games">{(["All games", "Vanilla", "Clients"] as const).map((item) => <button key={item} className={(item === "All games" ? tab === "Discover" || tab === "Favorites" : tab === item) ? "filter-active" : ""} onClick={() => setTab(item === "All games" ? "Discover" : item)}>{item}</button>)}</div><div className="toolbar-actions"><label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search games..." aria-label="Search games" />{query && <button onClick={() => setQuery("")} aria-label="Clear search"><X size={14} /></button>}<kbd>⌘ K</kbd></label><label className="sort-select"><ArrowDownUp size={14} /><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort games"><option>Featured</option><option>A–Z</option><option>Version</option></select><ChevronDown size={13} /></label></div></div>
            {filtered.length > 0 ? <div className="game-grid">{visibleGames.map((game, index) => <GameCard key={game.id} game={game} index={index} isFavorite={favorites.includes(game.id)} onFavorite={() => toggleFavorite(game.id)} onLaunch={() => launch(game)} />)}</div> : <div className="empty-state"><div className="empty-icon"><Search size={22} /></div><h3>{tab === "Favorites" && favorites.length === 0 ? "Your favorites live here" : "No games found"}</h3><p>{tab === "Favorites" && favorites.length === 0 ? "Tap the bookmark on any game to save it here." : "Try a different search or browse all games."}</p><button onClick={() => { setTab("Discover"); setQuery(""); }}>Browse all games <ArrowRight size={15} /></button></div>}
            {filtered.length > showCount && <button className="load-more" onClick={() => setShowCount((count) => count + 24)}>Show more games <span>{Math.min(filtered.length - showCount, 24)} more</span><ArrowDownUp size={14} /></button>}
          </section>}
          <footer className="page-footer"><div><AppMark /><span>Made for the love of the game.</span></div><div className="footer-links"><a href="https://github.com/MilkdromedaStudios/all-of-eaglercraft" target="_blank" rel="noreferrer">Sources <ExternalLink size={12} /></a><span>Community game files are hosted by their respective repositories.</span></div></footer>
        </div>
      </section>

      {activeGame && <div className="player-overlay" role="dialog" aria-modal="true" aria-label={`Playing ${activeGame.title}`}>
        <div className="player-topbar"><button className="player-brand" onClick={() => setActiveGame(null)}><AppMark /><span>nexo<span className="brand-dot">.</span></span></button><div className="player-title"><strong>{activeGame.title}</strong><span>{activeGame.version} · {process.env.NEXT_PUBLIC_GAME_ASSET_BASE_URL ? "self-hosted asset origin" : "community source"}</span></div><div className="player-actions"><a href={buildLaunchHref(activeGame)} target="_blank" rel="noreferrer" className="player-open"><ExternalLink size={15} /><span>Open in new tab</span></a><button className="player-close" onClick={() => setActiveGame(null)}><X size={18} /><span>Exit game</span></button></div></div>
        <div className="player-stage"><div className="player-loading"><div className="loading-spinner" /><strong>Loading your world</strong><span>Large game files can take a moment to start.</span><a href={buildLaunchHref(activeGame)} target="_blank" rel="noreferrer">Taking too long? Open the game directly <ArrowRight size={13} /></a></div><iframe key={activeGame.id} src={buildLaunchHref(activeGame)} title={activeGame.title} allow="fullscreen; gamepad; autoplay" allowFullScreen onLoad={(event) => event.currentTarget.parentElement?.classList.add("player-loaded")} /></div>
        <div className="player-foot"><div><Info size={14} />{process.env.NEXT_PUBLIC_GAME_ASSET_BASE_URL ? "Game files are served from your configured isolated asset origin." : "Game files currently use the community source; self-host by mirroring assets and setting the asset origin."}</div><button onClick={() => toggleFavorite(activeGame.id)}><Bookmark size={14} fill={favorites.includes(activeGame.id) ? "currentColor" : "none"} />{favorites.includes(activeGame.id) ? "Saved" : "Save to favorites"}</button></div>
      </div>}
    </main>
  );
}

function GameCard({ game, index, isFavorite, onFavorite, onLaunch }: { game: Game; index: number; isFavorite: boolean; onFavorite: () => void; onLaunch: () => void }) {
  return <article className={`game-card ${index === 0 ? "card-featured" : ""}`} style={{ "--card-index": index } as React.CSSProperties}>
    <div className={`game-art art-${game.color}`}><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="game-emblem"><span>{game.icon}</span></div><span className="game-tag">{game.tag}</span><button className={`favorite-button ${isFavorite ? "is-favorite" : ""}`} onClick={onFavorite} aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}><Bookmark size={15} fill={isFavorite ? "currentColor" : "none"} /></button><div className="art-pixel pixel-a" /><div className="art-pixel pixel-b" /><div className="art-pixel pixel-c" /></div>
    <div className="game-card-body"><div className="game-card-title"><div><h3>{game.title}</h3><span>{game.version}</span></div><span className="card-category">{game.category}</span></div><p>{game.description}</p><div className="game-card-bottom"><span className="source-chip"><span className={game.source === "all-of-eaglercraft" ? "source-dot dot-green" : "source-dot dot-blue"} />{game.source === "all-of-eaglercraft" ? "All of Eaglercraft" : "Versions archive"}{game.size ? ` · ${(game.size / 1024 / 1024).toFixed(0)} MB` : ""}</span><div className="card-actions"><a className="download-button" href={buildDownloadHref(game)} aria-label={`Download ${game.title}`} title={`Download ${game.title}`}><Download size={14} /><span>Download</span></a><button className="play-button" onClick={onLaunch}>Play <ArrowRight size={15} /></button></div></div></div>
  </article>;
}
