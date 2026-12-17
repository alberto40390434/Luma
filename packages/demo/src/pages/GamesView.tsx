import { css, type Component } from "dreamland/core";

const GAME_FEED_URL =
	"https://rss.gamemonetize.com/rssfeed.php?format=json&category=All&type=html5&popularity=mostplayed&company=All&amount=All";
const ROCKET_GAMES_URL = "./rocket-games.json";
const GAMES_CACHE_KEY = "luma-demo-games-v2";
const GAME_MUTE_KEY = "luma-demo-games-muted";
const GAMES_CACHE_TTL = 1000 * 60 * 60 * 12;
const PAGE_SIZE = 48;

let stageElement: HTMLElement | null = null;
let stageObserver: ResizeObserver | null = null;

type GameSource = "gamemonetize" | "rocketgames";

type GameEntry = {
	id: string;
	title: string;
	category: string;
	tags: string;
	url: string;
	thumb: string;
	width: number;
	height: number;
	source: GameSource;
};

type RawGame = {
	id?: string | number;
	title?: string;
	url?: string;
	category?: string;
	tags?: string;
	thumb?: string;
	width?: string | number;
	height?: string | number;
	source?: string;
};

type GamesCache = {
	version: number;
	savedAt: number;
	games: GameEntry[];
};

function normalizeGames(
	raw: unknown,
	defaultSource: GameSource = "gamemonetize",
): GameEntry[] {
	if (!Array.isArray(raw)) return [];
	const seen = new Set<string>();
	const games: GameEntry[] = [];
	for (const item of raw) {
		const entry = item as RawGame;
		const title = String(entry?.title ?? "").trim();
		const url = String(entry?.url ?? "").trim();
		if (!title || !/^https?:\/\//i.test(url)) continue;
		const id = String(entry?.id ?? url);
		if (seen.has(id)) continue;
		seen.add(id);
		const width = Number(entry?.width);
		const height = Number(entry?.height);
		const source: GameSource =
			entry?.source === "rocketgames" || defaultSource === "rocketgames"
				? "rocketgames"
				: "gamemonetize";
		games.push({
			id,
			title,
			category: String(entry?.category ?? "Other").trim() || "Other",
			tags: String(entry?.tags ?? "").trim(),
			url,
			thumb: String(entry?.thumb ?? "").trim(),
			width: Number.isFinite(width) && width > 0 ? width : 800,
			height: Number.isFinite(height) && height > 0 ? height : 600,
			source,
		});
	}
	return games;
}

function readGamesCache(): GamesCache | null {
	try {
		const raw = localStorage.getItem(GAMES_CACHE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as Partial<GamesCache>;
		if (
			parsed?.version !== 2 ||
			typeof parsed.savedAt !== "number" ||
			!Array.isArray(parsed.games) ||
			!parsed.games.length
		) {
			return null;
		}
		return {
			version: 2,
			savedAt: parsed.savedAt,
			games: normalizeGames(parsed.games),
		};
	} catch {
		return null;
	}
}

function writeGamesCache(games: GameEntry[]) {
	try {
		const payload: GamesCache = {
			version: 2,
			savedAt: Date.now(),
			games,
		};
		localStorage.removeItem("luma-demo-games-v1");
		localStorage.setItem(GAMES_CACHE_KEY, JSON.stringify(payload));
	} catch {}
}

function readMutedPreference() {
	try {
		return localStorage.getItem(GAME_MUTE_KEY) === "true";
	} catch {
		return false;
	}
}

function writeMutedPreference(muted: boolean) {
	try {
		localStorage.setItem(GAME_MUTE_KEY, String(muted));
	} catch {}
}

async function fetchGameMonetizeGames() {
	const response = await fetch(GAME_FEED_URL, { cache: "no-store" });
	if (!response.ok) {
		throw new Error(`Game feed returned ${response.status}`);
	}
	return normalizeGames(await response.json(), "gamemonetize");
}

async function fetchRocketGames() {
	const response = await fetch(ROCKET_GAMES_URL);
	if (!response.ok) {
		throw new Error(`Classic catalog returned ${response.status}`);
	}
	return normalizeGames(await response.json(), "rocketgames");
}

function getCategories(games: GameEntry[]) {
	const counts = new Map<string, number>();
	for (const game of games) {
		counts.set(game.category, (counts.get(game.category) ?? 0) + 1);
	}
	return [
		"All",
		...Array.from(counts.keys()).sort(
			(a, b) =>
				(counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b),
		),
	];
}

function filterGames(games: GameEntry[], query: string, category: string) {
	const q = query.trim().toLowerCase();
	return games.filter((game) => {
		if (category !== "All" && game.category !== category) return false;
		if (!q) return true;
		return (
			game.title.toLowerCase().includes(q) ||
			game.category.toLowerCase().includes(q) ||
			game.tags.toLowerCase().includes(q)
		);
	});
}

const AD_HOST_PATTERN =
	/(?:^|\.)(?:gamemonetize\.com|doubleclick\.net|googlesyndication\.com|googleadservices\.com|googletagservices\.com|adnxs\.com|amazon-adsystem\.com|adsbygoogle\.com|criteo\.com|taboola\.com|outbrain\.com)$/i;

const AD_GUARD_SCRIPT = `
(function () {
	try {
		Object.defineProperty(document, "URL", {
			configurable: true,
			get: function () { return this.baseURI; }
		});
	} catch (e) {}
	var NativeURL = window.URL;
	if (NativeURL) {
		function LumaURL(url, base) {
			if (arguments.length < 2) return new NativeURL(url);
			var baseText = base == null ? "" : String(base);
			if (/^(?:about:|blob:|data:)/i.test(baseText)) {
				try { return new NativeURL(url, document.baseURI); } catch (e) {}
			}
			try {
				return new NativeURL(url, base);
			} catch (e) {
				try { return new NativeURL(url, document.baseURI); } catch (e2) {}
				throw e;
			}
		}
		LumaURL.prototype = NativeURL.prototype;
		try { LumaURL.createObjectURL = NativeURL.createObjectURL.bind(NativeURL); } catch (e) {}
		try { LumaURL.revokeObjectURL = NativeURL.revokeObjectURL.bind(NativeURL); } catch (e) {}
		try { if (NativeURL.canParse) LumaURL.canParse = NativeURL.canParse.bind(NativeURL); } catch (e) {}
		try { if (NativeURL.parse) LumaURL.parse = NativeURL.parse.bind(NativeURL); } catch (e) {}
		try { window.URL = LumaURL; } catch (e) {}
	}
	var muteState = __LUMA_INITIAL_MUTED__;
	var audioEntries = [];
	var masterNodes = new WeakSet();
	var contextMasters = new WeakMap();
	var savedMedia = new WeakMap();
	var trackedMedia = new Set();
	var nativeConnect = window.AudioNode ? AudioNode.prototype.connect : null;
	if (nativeConnect) {
		AudioNode.prototype.connect = function (dest) {
			if (dest && this.context && dest === this.context.destination && !masterNodes.has(this)) {
				var master = contextMasters.get(this.context);
				if (master) {
					var args = Array.prototype.slice.call(arguments);
					args[0] = master;
					return nativeConnect.apply(this, args);
				}
			}
			return nativeConnect.apply(this, arguments);
		};
	}
	function wrapAudioContext(Native) {
		if (!Native) return null;
		function LumaAudioContext() {
			var ctx = Reflect.construct(Native, arguments);
			try {
				if (nativeConnect && ctx.createGain) {
					var master = ctx.createGain();
					master.gain.value = muteState ? 0 : 1;
					masterNodes.add(master);
					contextMasters.set(ctx, master);
					nativeConnect.call(master, ctx.destination);
					audioEntries.push({ ctx: ctx, master: master });
				}
			} catch (e) {}
			return ctx;
		}
		LumaAudioContext.prototype = Native.prototype;
		return LumaAudioContext;
	}
	var audioContextCtor = window.AudioContext || window.webkitAudioContext;
	if (audioContextCtor) {
		var wrappedAudioContext = wrapAudioContext(audioContextCtor);
		try { window.AudioContext = wrappedAudioContext; } catch (e) {}
		try { if (window.webkitAudioContext) window.webkitAudioContext = wrappedAudioContext; } catch (e) {}
	}
	function applyMedia(el) {
		if (!el || (el.tagName !== "AUDIO" && el.tagName !== "VIDEO")) return;
		trackedMedia.add(el);
		if (muteState) {
			if (!savedMedia.has(el)) savedMedia.set(el, el.muted);
			if (!el.muted) el.muted = true;
		} else if (savedMedia.has(el)) {
			el.muted = savedMedia.get(el);
			savedMedia.delete(el);
		}
	}
	function scanMedia(root) {
		if (!root) return;
		if (root.tagName === "AUDIO" || root.tagName === "VIDEO") applyMedia(root);
		if (typeof root.querySelectorAll !== "function") return;
		var list = root.querySelectorAll("audio,video");
		for (var i = 0; i < list.length; i++) applyMedia(list[i]);
	}
	try {
		if (window.HTMLMediaElement && HTMLMediaElement.prototype.play) {
			var nativePlay = HTMLMediaElement.prototype.play;
			HTMLMediaElement.prototype.play = function () {
				applyMedia(this);
				return nativePlay.apply(this, arguments);
			};
		}
	} catch (e) {}
	try {
		if (window.Audio) {
			var NativeAudio = window.Audio;
			function LumaAudio() {
				var el = Reflect.construct(NativeAudio, arguments);
				applyMedia(el);
				return el;
			}
			LumaAudio.prototype = NativeAudio.prototype;
			window.Audio = LumaAudio;
		}
	} catch (e) {}
	try {
		var mediaObserver = new MutationObserver(function (records) {
			for (var i = 0; i < records.length; i++) {
				var added = records[i].addedNodes;
				for (var j = 0; j < added.length; j++) scanMedia(added[j]);
			}
		});
		mediaObserver.observe(document.documentElement || document, { childList: true, subtree: true });
		scanMedia(document.documentElement || document);
		document.addEventListener("DOMContentLoaded", function () { scanMedia(document.documentElement || document); });
	} catch (e) {}
	window.__lumaSetMuted = function (value) {
		muteState = !!value;
		for (var i = 0; i < audioEntries.length; i++) {
			try { audioEntries[i].master.gain.value = muteState ? 0 : 1; } catch (e) {}
		}
		trackedMedia.forEach(function (el) { applyMedia(el); });
		scanMedia(document.documentElement || document);
		return muteState;
	};
	window.__lumaMuted = function () { return muteState; };
	window.__lumaAudioState = function () {
		return {
			muted: muteState,
			contexts: audioEntries.length,
			gains: audioEntries.map(function (entry) { return entry.master.gain.value; })
		};
	};
	var hostBlock = ${AD_HOST_PATTERN.toString()};
	function isAdUrl(value) {
		if (!value) return false;
		try {
			var u = new URL(value, document.baseURI || location.href);
			if (hostBlock.test(u.hostname)) return true;
			if (/(?:^|\\/)(?:sdk_preload|sdk)\\.js$/i.test(u.pathname)) return true;
		} catch (e) {}
		return false;
	}
	function isAdScript(node) {
		if (!node || node.nodeType !== 1 || String(node.tagName).toUpperCase() !== "SCRIPT") return false;
		if (/^gamemonetize-(?:sdk|preload-api)$/i.test(node.id || "")) return true;
		var src = node.src || node.getAttribute("src") || "";
		return !!src && isAdUrl(src);
	}
	var origInsert = Node.prototype.insertBefore;
	Node.prototype.insertBefore = function (node, ref) {
		if (isAdScript(node)) return node;
		return origInsert.call(this, node, ref);
	};
	var origAppend = Node.prototype.appendChild;
	Node.prototype.appendChild = function (node) {
		if (isAdScript(node)) return node;
		return origAppend.call(this, node);
	};
	var origAppendMany = Element.prototype.append;
	if (origAppendMany) {
		Element.prototype.append = function () {
			for (var i = 0; i < arguments.length; i++) {
				if (isAdScript(arguments[i])) continue;
				origAppendMany.call(this, arguments[i]);
			}
		};
	}
	var desc = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, "src");
	if (desc && desc.set) {
		Object.defineProperty(HTMLScriptElement.prototype, "src", {
			configurable: true,
			enumerable: desc.enumerable,
			get: desc.get,
			set: function (value) {
				if (isAdUrl(value)) return;
				desc.set.call(this, value);
			}
		});
	}
})();
`;

function isAdScriptUrl(value: string, baseUrl: string) {
	try {
		const url = new URL(value, baseUrl);
		if (AD_HOST_PATTERN.test(url.hostname)) return true;
		if (/(?:^|\/)(?:sdk_preload|sdk)\.js$/i.test(url.pathname)) return true;
	} catch {}
	return false;
}

function buildCleanGameHtml(html: string, gameUrl: string, muted = false) {
	const doc = new DOMParser().parseFromString(html, "text/html");
	doc.querySelectorAll("script").forEach((script) => {
		const src = script.getAttribute("src") || "";
		const id = script.id || "";
		if (
			(id && /^gamemonetize-(?:sdk|preload-api)$/i.test(id)) ||
			(src && isAdScriptUrl(src, gameUrl))
		) {
			script.remove();
		}
	});
	const base = doc.createElement("base");
	base.href = gameUrl;
	doc.head.prepend(base);
	const guard = doc.createElement("script");
	guard.textContent = AD_GUARD_SCRIPT.replace(
		"__LUMA_INITIAL_MUTED__",
		muted ? "true" : "false",
	);
	doc.head.insertBefore(guard, base.nextSibling);
	return "<!DOCTYPE html>\n" + doc.documentElement.outerHTML;
}

const GamesView: Component<
	{
		active?: boolean;
	},
	{},
	{
		games: GameEntry[];
		loading: boolean;
		loaded: boolean;
		error: string;
		searchQuery: string;
		category: string;
		visibleCount: number;
		selectedGame: GameEntry | null;
		gameLoading: boolean;
		gameError: string;
		gameFrameHtml: string;
		muted: boolean;
	}
> = function (cx) {
	this.games ??= [];
	this.loading ??= false;
	this.loaded ??= false;
	this.error ??= "";
	this.searchQuery ??= "";
	this.category ??= "All";
	this.visibleCount ??= PAGE_SIZE;
	this.selectedGame ??= null;
	this.gameLoading ??= false;
	this.gameError ??= "";
	this.gameFrameHtml ??= "";
	this.muted ??= readMutedPreference();
	let gameLoadToken = 0;

	const fitStage = () => {
		const el = stageElement;
		const game = this.selectedGame;
		if (!el || !game) return;
		const rect = el.getBoundingClientRect();
		if (!rect.width || !rect.height) return;
		const frameWidth = game.width;
		const frameHeight = game.height + 32;
		const scale = Math.min(rect.width / frameWidth, rect.height / frameHeight);
		el.style.setProperty("--game-w", `${frameWidth}px`);
		el.style.setProperty("--game-h", `${frameHeight}px`);
		el.style.setProperty("--game-scale", String(scale || 1));
	};

	const watchStage = () => {
		stageObserver?.disconnect();
		stageObserver = null;
		stageElement = document.querySelector(".games-stage") as HTMLElement | null;
		if (!stageElement) return;
		fitStage();
		if (typeof ResizeObserver !== "undefined") {
			stageObserver = new ResizeObserver(fitStage);
			stageObserver.observe(stageElement);
		}
	};

	const stopWatchingStage = () => {
		stageObserver?.disconnect();
		stageObserver = null;
		stageElement = null;
	};

	const loadGames = async () => {
		if (this.loading) return;
		const cached = readGamesCache();
		if (cached) {
			this.games = cached.games;
			this.loaded = true;
			this.error = "";
			if (Date.now() - cached.savedAt < GAMES_CACHE_TTL) {
				this.loading = false;
				return;
			}
		}
		this.loading = this.games.length === 0;
		this.error = "";
		const existing = this.games;
		const results = await Promise.allSettled([
			fetchGameMonetizeGames(),
			fetchRocketGames(),
		]);
		const pick = (index: number, source: GameSource) => {
			const result = results[index];
			if (result.status === "fulfilled" && result.value.length) {
				return result.value;
			}
			return existing.filter((game) => game.source === source);
		};
		const games = [...pick(0, "gamemonetize"), ...pick(1, "rocketgames")];
		this.loading = false;
		if (!games.length) {
			if (!existing.length) {
				this.error =
					"Could not load the game library. Check your connection and try again.";
			}
			return;
		}
		this.games = games;
		this.loaded = true;
		if (results.some((result) => result.status === "fulfilled")) {
			writeGamesCache(games);
		}
	};

	cx.mount = () => {
		use(this.active ?? false).listen((active) => {
			if (active) {
				if (!this.loaded && !this.loading) loadGames();
			} else {
				gameLoadToken++;
				this.selectedGame = null;
				this.gameLoading = false;
				this.gameError = "";
				this.gameFrameHtml = "";
				stopWatchingStage();
			}
		});
	};

	const clearFilters = () => {
		this.searchQuery = "";
		this.category = "All";
		this.visibleCount = PAGE_SIZE;
	};

	const syncMuteButton = () => {
		const button = document.querySelector(
			".games-mute",
		) as HTMLButtonElement | null;
		if (!button) return;
		button.classList.toggle("is-muted", this.muted);
		button.setAttribute("aria-pressed", String(this.muted));
		const labelText = this.muted ? "Unmute game" : "Mute game";
		button.title = labelText;
		button.setAttribute("aria-label", labelText);
		const icon = button.querySelector(".games-mute-icon");
		if (icon) icon.textContent = this.muted ? "volume_off" : "volume_up";
		const label = button.querySelector(".games-mute-label");
		if (label) label.textContent = this.muted ? "Unmute" : "Mute";
	};

	const applyMuteToFrame = () => {
		const frame = document.querySelector(
			".games-frame",
		) as HTMLIFrameElement | null;
		try {
			const win = frame?.contentWindow as
				| (Window & { __lumaSetMuted?: (muted: boolean) => boolean })
				| null;
			if (win && typeof win.__lumaSetMuted === "function") {
				win.__lumaSetMuted(this.muted);
			}
		} catch {}
	};

	const toggleMute = () => {
		this.muted = !this.muted;
		writeMutedPreference(this.muted);
		syncMuteButton();
		applyMuteToFrame();
	};

	const syncPlayer = () => {
		const loadingEl = document.querySelector(
			".games-game-loading",
		) as HTMLElement | null;
		if (loadingEl) loadingEl.hidden = !this.gameLoading;
		const errorEl = document.querySelector(
			".games-game-error",
		) as HTMLElement | null;
		if (errorEl) {
			errorEl.hidden = !this.gameError;
			const message = errorEl.querySelector("span");
			if (message) message.textContent = this.gameError;
		}
		const frame = document.querySelector(
			".games-frame",
		) as HTMLIFrameElement | null;
		if (
			frame &&
			this.gameFrameHtml &&
			frame.getAttribute("srcdoc") !== this.gameFrameHtml
		) {
			frame.setAttribute("srcdoc", this.gameFrameHtml);
		}
		syncMuteButton();
	};

	const loadGame = async (game: GameEntry) => {
		const token = ++gameLoadToken;
		this.gameLoading = true;
		this.gameError = "";
		this.gameFrameHtml = "";
		requestAnimationFrame(syncPlayer);
		try {
			const response = await fetch(game.url);
			if (!response.ok) {
				throw new Error(`Game returned ${response.status}`);
			}
			const html = await response.text();
			const cleanHtml = buildCleanGameHtml(html, game.url, this.muted);
			if (token !== gameLoadToken) return;
			this.gameFrameHtml = cleanHtml;
			requestAnimationFrame(syncPlayer);
		} catch {
			if (token !== gameLoadToken) return;
			this.gameLoading = false;
			this.gameError =
				"This game did not load. It may be blocked on this network, or your connection dropped.";
			requestAnimationFrame(syncPlayer);
		}
	};

	const openGame = (game: GameEntry) => {
		this.selectedGame = game;
		requestAnimationFrame(() => {
			watchStage();
			syncPlayer();
		});
		void loadGame(game);
	};

	const retryGame = () => {
		const game = this.selectedGame;
		if (game) void loadGame(game);
	};

	const closeGame = () => {
		gameLoadToken++;
		this.selectedGame = null;
		this.gameLoading = false;
		this.gameError = "";
		this.gameFrameHtml = "";
		stopWatchingStage();
	};

	return (
		<div class="games-view">
			<div class="games-library">
				<div class="games-toolbar">
					<div class="games-heading">
						<div class="games-heading-copy">
							<h1>Games</h1>
							<p>
								Pick a game and play right here. Search the library or browse by
								category.
							</p>
						</div>
						<span class="games-count">
							{use(this.games).map((games) =>
								games.length
									? `${games.length.toLocaleString()} games`
									: "Free games",
							)}
						</span>
					</div>
					<div class="games-search-shell">
						<span class="material-symbols-outlined">search</span>
						<input
							class="games-search-input"
							type="search"
							placeholder="Search games..."
							aria-label="Search games"
							spellcheck={false}
							value={use(this.searchQuery)}
							on:input={(e: InputEvent) => {
								this.searchQuery = (e.target as HTMLInputElement).value;
								this.visibleCount = PAGE_SIZE;
							}}
						/>
					</div>
					{use(this.games, this.category).map(([games, selected]) => (
						<div class="games-categories">
							{getCategories(games).map((category) => (
								<button
									type="button"
									class={`games-category ${category === selected ? "active" : ""}`}
									on:click={() => {
										this.category = category;
										this.visibleCount = PAGE_SIZE;
									}}
								>
									{category}
								</button>
							))}
						</div>
					))}
				</div>

				<div class="games-results-scroll">
					{use(
						this.games,
						this.loading,
						this.error,
						this.searchQuery,
						this.category,
						this.visibleCount,
					).map(([games, loading, error, query, category, limit]) => {
						if (loading && !games.length) {
							return (
								<div class="games-loading">
									<div class="games-loading-head">
										<span class="games-loading-orb"></span>
										<span>Loading the game library...</span>
									</div>
									<div class="games-skeleton-grid">
										{Array.from({ length: 12 }).map(() => (
											<div class="game-skeleton">
												<div class="game-skeleton-thumb"></div>
												<div class="game-skeleton-line"></div>
											</div>
										))}
									</div>
								</div>
							);
						}
						if (error && !games.length) {
							return (
								<div class="games-empty">
									<span class="games-empty-title">
										The game library did not load
									</span>
									<p>{error}</p>
									<button type="button" on:click={loadGames}>
										Try again
									</button>
								</div>
							);
						}
						const filtered = filterGames(games, query, category);
						if (!filtered.length) {
							return (
								<div class="games-empty">
									<span class="games-empty-title">No games found</span>
									<p>
										{query.trim()
											? `No games match "${query.trim()}".`
											: "No games are available in this category."}
									</p>
									<button type="button" on:click={clearFilters}>
										Clear filters
									</button>
								</div>
							);
						}
						const visible = filtered.slice(0, limit);
						return (
							<div class="games-results">
								<div class="games-results-meta">
									<span>
										Showing {visible.length.toLocaleString()} of{" "}
										{filtered.length.toLocaleString()} games
									</span>
									<span class="games-results-credit">
										Game catalogs by GameMonetize and RocketGames
									</span>
								</div>
								<div class="games-grid">
									{visible.map((game) => (
										<button
											type="button"
											class="game-card"
											title={game.title}
											on:click={() => openGame(game)}
										>
											<span class="game-thumb">
												<img
													src={game.thumb}
													alt=""
													loading="lazy"
													decoding="async"
													on:error={(e: Event) => {
														(e.target as HTMLImageElement).style.opacity = "0";
													}}
												/>
												<span class="game-play">Play</span>
											</span>
											<span class="game-info">
												<span class="game-name">{game.title}</span>
												<span class="game-category-tag">{game.category}</span>
											</span>
										</button>
									))}
								</div>
								{limit < filtered.length ? (
									<div class="games-more">
										<button
											type="button"
											class="games-more-button"
											on:click={() => {
												this.visibleCount += PAGE_SIZE;
											}}
										>
											Load more games
										</button>
										<span>
											{Math.min(
												filtered.length - limit,
												PAGE_SIZE,
											).toLocaleString()}{" "}
											more in this view
										</span>
									</div>
								) : (
									<div class="games-more games-more-done">
										You reached the end of this view.
									</div>
								)}
							</div>
						);
					})}
				</div>
			</div>

			{use(this.selectedGame).map((game) => {
				if (!game) return null;
				return (
					<div class="games-player">
						<div class="games-player-bar">
							<button type="button" class="games-back" on:click={closeGame}>
								<span class="material-symbols-outlined">arrow_back</span>
								Library
							</button>
							<div class="games-player-title">
								<strong>{game.title}</strong>
								<span>{game.category}</span>
							</div>
							<div class="games-player-spacer"></div>
							<button
								type="button"
								class="games-mute"
								aria-pressed={String(this.muted)}
								aria-label={this.muted ? "Unmute game" : "Mute game"}
								title={this.muted ? "Unmute game" : "Mute game"}
								on:click={toggleMute}
							>
								<span class="material-symbols-outlined games-mute-icon">
									{this.muted ? "volume_off" : "volume_up"}
								</span>
								<span class="games-mute-label">
									{this.muted ? "Unmute" : "Mute"}
								</span>
							</button>
						</div>
						<div class="games-stage">
							<div class="games-game-loading">
								<span class="games-loading-orb"></span>
								<span>Loading {game.title}...</span>
							</div>
							<div class="games-game-error" hidden>
								<strong>{game.title} did not load</strong>
								<span></span>
								<button type="button" on:click={retryGame}>
									Try again
								</button>
							</div>
							<div class="games-frame-scale">
								<iframe
									class="games-frame"
									title={game.title}
									allow="fullscreen; autoplay; gamepad; pointer-lock; clipboard-write"
									allowfullscreen
									scrolling="no"
									on:load={(e: Event) => {
										const frame = e.currentTarget as HTMLIFrameElement;
										if (frame.getAttribute("srcdoc")) {
											this.gameLoading = false;
											syncPlayer();
											applyMuteToFrame();
										}
									}}
								></iframe>
							</div>
						</div>
					</div>
				);
			})}
		</div>
	);
};

GamesView.style = css`
	@import url("https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20,400,0,0");

	:scope {
		flex: 1;
		min-width: 0;
		min-height: 0;
		display: flex;
		flex-direction: column;
		position: relative;
		background: #000000;
		color: #ffffff;
		font-family:
			"Manrope",
			system-ui,
			-apple-system,
			"Segoe UI",
			sans-serif;
		overflow: hidden;
	}
	.material-symbols-outlined {
		font-family: "Material Symbols Outlined";
		font-weight: normal;
		font-style: normal;
		font-size: 16px;
		line-height: 1;
		display: inline-block;
	}
	.games-library {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}
	.games-toolbar {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 20px 24px 14px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
		min-width: 0;
	}
	.games-heading {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
	}
	.games-heading-copy h1 {
		margin: 0 0 4px;
		font-size: 1.55rem;
		font-weight: 600;
		letter-spacing: -0.045em;
	}
	.games-heading-copy p {
		margin: 0;
		color: #8c8c8c;
		font-size: 0.84rem;
		line-height: 1.45;
	}
	.games-count {
		flex: none;
		padding: 0.34em 0.8em;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 999px;
		background: #0a0a0a;
		color: #b3b3b3;
		font-size: 0.74rem;
		font-weight: 600;
		white-space: nowrap;
	}
	.games-search-shell {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 14px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 999px;
		background: #0a0a0a;
		transition:
			border-color 160ms ease,
			box-shadow 160ms ease;
	}
	.games-search-shell:focus-within {
		border-color: rgba(255, 255, 255, 0.36);
		box-shadow: 0 0 0 3px rgba(217, 119, 87, 0.12);
	}
	.games-search-shell .material-symbols-outlined {
		color: #737373;
		font-size: 18px;
		flex: none;
	}
	.games-search-input {
		width: 100%;
		min-width: 0;
		padding: 11px 0;
		border: 0;
		background: transparent;
		color: #ffffff;
		font: inherit;
		font-size: 0.88rem;
		outline: none;
	}
	.games-search-input::placeholder {
		color: #737373;
	}
	.games-categories {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		padding-bottom: 2px;
		scrollbar-width: thin;
		scrollbar-color: #333 transparent;
	}
	.games-category {
		flex: none;
		padding: 0.42em 0.8em;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 999px;
		background: transparent;
		color: #9a9a9a;
		font: inherit;
		font-size: 0.76rem;
		font-weight: 600;
		line-height: 1.2;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 150ms ease,
			border-color 150ms ease,
			color 150ms ease;
	}
	.games-category:hover {
		border-color: rgba(255, 255, 255, 0.28);
		color: #ffffff;
	}
	.games-category.active {
		border-color: #ffffff;
		background: #ffffff;
		color: #000000;
	}
	.games-results-scroll {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		padding: 16px 24px 28px;
		scrollbar-width: thin;
		scrollbar-color: #2b2b2b transparent;
	}
	.games-results-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 12px;
		color: #737373;
		font-size: 0.76rem;
	}
	.games-results-credit {
		color: #555555;
	}
	.games-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 14px;
	}
	.game-card {
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		min-width: 0;
	}
	.game-thumb {
		position: relative;
		display: block;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		border: 1px solid rgba(255, 255, 255, 0.08);
		border-radius: 14px;
		background:
			radial-gradient(
				circle at 28% 22%,
				rgba(217, 119, 87, 0.35),
				transparent 55%
			),
			#121212;
		transition:
			border-color 180ms ease,
			transform 180ms ease,
			box-shadow 180ms ease;
	}
	.game-thumb img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 1;
		transition:
			transform 260ms ease,
			opacity 160ms ease;
	}
	.game-play {
		position: absolute;
		left: 50%;
		top: 50%;
		transform: translate(-50%, -50%) scale(0.92);
		padding: 0.42em 0.85em;
		border-radius: 999px;
		background: #ffffff;
		color: #000000;
		font-size: 0.72rem;
		font-weight: 700;
		opacity: 0;
		pointer-events: none;
		transition:
			opacity 160ms ease,
			transform 160ms ease;
	}
	.game-card:hover .game-thumb {
		border-color: rgba(217, 119, 87, 0.65);
		transform: translateY(-2px);
		box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45);
	}
	.game-card:hover .game-thumb img {
		transform: scale(1.045);
	}
	.game-card:hover .game-play {
		opacity: 1;
		transform: translate(-50%, -50%) scale(1);
	}
	.game-info {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
		padding: 0 2px;
	}
	.game-name {
		display: -webkit-box;
		overflow: hidden;
		color: #f0f0f0;
		font-size: 0.84rem;
		font-weight: 600;
		line-height: 1.3;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
	}
	.game-category-tag {
		color: #737373;
		font-size: 0.7rem;
		font-weight: 500;
	}
	.games-more {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
		padding: 22px 0 4px;
		color: #737373;
		font-size: 0.76rem;
	}
	.games-more-button {
		padding: 0.62em 1.1em;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 999px;
		background: #0a0a0a;
		color: #ffffff;
		font: inherit;
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color 150ms ease,
			border-color 150ms ease;
	}
	.games-more-button:hover {
		border-color: rgba(255, 255, 255, 0.35);
		background: #141414;
	}
	.games-more-done {
		justify-content: center;
	}
	.games-loading-head {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 16px;
		color: #a3a3a3;
		font-size: 0.84rem;
	}
	.games-loading-orb {
		display: inline-block;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: radial-gradient(
			circle at 38% 34%,
			#ffffff,
			#fff0e8 34%,
			#f5aa8a 68%,
			#d97757
		);
		box-shadow: 0 0 16px rgba(217, 119, 87, 0.45);
		animation: games-orb-pulse 1.15s ease-in-out infinite;
		flex: none;
	}
	@keyframes games-orb-pulse {
		0%,
		100% {
			transform: scale(0.82);
			opacity: 0.7;
		}
		50% {
			transform: scale(1.05);
			opacity: 1;
		}
	}
	.games-skeleton-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 14px;
	}
	.game-skeleton {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.game-skeleton-thumb {
		aspect-ratio: 4 / 3;
		border-radius: 14px;
		background: linear-gradient(100deg, #0c0c0c 20%, #191919 40%, #0c0c0c 60%);
		background-size: 220% 100%;
		animation: games-shimmer 1.5s linear infinite;
	}
	.game-skeleton-line {
		width: 72%;
		height: 11px;
		border-radius: 999px;
		background: linear-gradient(100deg, #0c0c0c 20%, #191919 40%, #0c0c0c 60%);
		background-size: 220% 100%;
		animation: games-shimmer 1.5s linear infinite;
	}
	@keyframes games-shimmer {
		from {
			background-position: 180% 0;
		}
		to {
			background-position: -40% 0;
		}
	}
	.games-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		min-height: 280px;
		padding: 32px 16px;
		color: #8c8c8c;
		text-align: center;
	}
	.games-empty-title {
		color: #ffffff;
		font-size: 1.05rem;
		font-weight: 600;
	}
	.games-empty p {
		margin: 0;
		font-size: 0.84rem;
		line-height: 1.5;
	}
	.games-empty button {
		margin-top: 6px;
		padding: 0.62em 1.1em;
		border: 1px solid #ffffff;
		border-radius: 999px;
		background: #ffffff;
		color: #000000;
		font: inherit;
		font-size: 0.8rem;
		font-weight: 700;
		cursor: pointer;
	}
	.games-player {
		position: absolute;
		inset: 0;
		z-index: 10;
		display: flex;
		flex-direction: column;
		background: #000000;
	}
	.games-player-bar {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 8px 16px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
		background: #000000;
		min-height: 46px;
		box-sizing: border-box;
	}
	.games-back {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 0.38em 0.8em 0.38em 0.55em;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 999px;
		background: #0a0a0a;
		color: #e5e5e5;
		font: inherit;
		font-size: 0.78rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color 150ms ease,
			border-color 150ms ease,
			color 150ms ease;
	}
	.games-back:hover {
		border-color: rgba(255, 255, 255, 0.32);
		background: #141414;
		color: #ffffff;
	}
	.games-back .material-symbols-outlined {
		font-size: 15px;
	}
	.games-player-title {
		display: flex;
		align-items: baseline;
		gap: 8px;
		min-width: 0;
		overflow: hidden;
	}
	.games-player-title strong {
		overflow: hidden;
		color: #ffffff;
		font-size: 0.86rem;
		font-weight: 600;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.games-player-title span {
		flex: none;
		color: #737373;
		font-size: 0.72rem;
	}
	.games-player-spacer {
		flex: 1;
	}
	.games-mute {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 0.38em 0.85em 0.38em 0.62em;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 999px;
		background: #0a0a0a;
		color: #e5e5e5;
		font: inherit;
		font-size: 0.78rem;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color 150ms ease,
			border-color 150ms ease,
			color 150ms ease;
	}
	.games-mute:hover {
		border-color: rgba(255, 255, 255, 0.32);
		background: #141414;
		color: #ffffff;
	}
	.games-mute.is-muted {
		border-color: rgba(217, 119, 87, 0.6);
		background: rgba(217, 119, 87, 0.12);
		color: #f0b199;
	}
	.games-mute .material-symbols-outlined {
		font-size: 16px;
	}
	.games-stage {
		position: relative;
		flex: 1;
		min-height: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		overflow: clip;
		background: #000000;
	}
	.games-frame-scale {
		flex: none;
		width: var(--game-w, 800px);
		height: var(--game-h, 600px);
		transform: scale(var(--game-scale, 1));
		transform-origin: center center;
	}
	.games-frame {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
		background: #000000;
	}
	.games-game-loading {
		position: absolute;
		inset: 0;
		z-index: 2;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		background: #000000;
		color: #a3a3a3;
		font-size: 0.86rem;
		pointer-events: none;
	}
	.games-game-loading .games-loading-orb {
		width: 26px;
		height: 26px;
	}
	.games-game-loading[hidden],
	.games-game-error[hidden] {
		display: none;
	}
	.games-game-error {
		position: absolute;
		inset: 0;
		z-index: 3;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 12px;
		padding: 20px;
		background: #000000;
		color: #a3a3a3;
		font-size: 0.86rem;
		text-align: center;
	}
	.games-game-error strong {
		color: #ffffff;
		font-size: 1rem;
		font-weight: 600;
	}
	.games-game-error button {
		padding: 0.55em 1.1em;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 999px;
		background: #0a0a0a;
		color: #ffffff;
		font: inherit;
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
	}
	.games-game-error button:hover {
		border-color: rgba(255, 255, 255, 0.35);
		background: #141414;
	}
	@media (max-width: 560px) {
		.games-toolbar {
			padding: 16px 16px 12px;
		}
		.games-results-scroll {
			padding: 14px 16px 22px;
		}
		.games-heading {
			align-items: flex-start;
		}
		.games-heading-copy p {
			display: none;
		}
		.games-grid,
		.games-skeleton-grid {
			grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
		}
		.games-results-credit {
			display: none;
		}
	}
`;

export default GamesView;
