import { createStore } from "dreamland/core";

export type AvailableTransports = "libcurl" | "epoxy";

export const AVAILABLE_TRANSPORTS: ReadonlyArray<{
	value: AvailableTransports;
	label: string;
}> = [
	{ value: "libcurl", label: "Libcurl" },
	{ value: "epoxy", label: "Epoxy" },
];
export const SEARCH_ENGINES = [
	{
		value: "duckduckgo",
		label: "DuckDuckGo",
		url: "https://duckduckgo.com/?q=%s",
	},
	{
		value: "google",
		label: "Google",
		url: "https://www.google.com/search?q=%s",
	},
	{
		value: "bing",
		label: "Bing",
		url: "https://www.bing.com/search?q=%s",
	},
	{
		value: "brave",
		label: "Brave Search",
		url: "https://search.brave.com/search?q=%s",
	},
	{
		value: "startpage",
		label: "Startpage",
		url: "https://www.startpage.com/sp/search?query=%s",
	},
	{
		value: "ecosia",
		label: "Ecosia",
		url: "https://www.ecosia.org/search?q=%s",
	},
] as const;

export type SearchEngine = (typeof SEARCH_ENGINES)[number]["value"];

export const BACKGROUNDS = [
	{ value: "dots", label: "Reactive Dots" },
	{ value: "ripple", label: "Ripple Field" },
	{ value: "grid", label: "Warped Grid" },
	{ value: "aurora", label: "Aurora Glow" },
] as const;

export type BackgroundStyle = (typeof BACKGROUNDS)[number]["value"];

export type CloakPreset =
	| "off"
	| "docs"
	| "classroom"
	| "drive"
	| "gmail"
	| "google"
	| "newtab"
	| "custom";

const svgFavicon = (svg: string) =>
	`data:image/svg+xml,${encodeURIComponent(svg)}`;

export const LUMA_FAVICON = "./luma.svg";

const LUMA_CURSOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="9" fill="none" stroke="#000000" stroke-opacity="0.55" stroke-width="3.4"/><circle cx="16" cy="16" r="9" fill="none" stroke="#ffffff" stroke-width="1.5"/><path d="M16 1.5v4M16 26.5v4M1.5 16h4M26.5 16h4" stroke="#000000" stroke-opacity="0.55" stroke-width="3.4" stroke-linecap="round"/><path d="M16 1.5v4M16 26.5v4M1.5 16h4M26.5 16h4" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round"/><circle cx="16" cy="16" r="2.1" fill="#d97757"/></svg>`;

export const LUMA_CURSOR_CSS_VALUE = `url("data:image/svg+xml,${encodeURIComponent(LUMA_CURSOR_SVG)}") 16 16, crosshair`;
export const LUMA_CURSOR_RULE = `html, html * { cursor: ${LUMA_CURSOR_CSS_VALUE} !important; }`;

export const CLOAK_PRESETS: ReadonlyArray<{
	value: CloakPreset;
	label: string;
	title: string;
	favicon: string;
}> = [
	{ value: "off", label: "Off", title: "Luma", favicon: LUMA_FAVICON },
	{
		value: "docs",
		label: "Google Docs",
		title: "Google Docs",
		favicon: svgFavicon(
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#4285f4"/><path d="M20 12h16l10 10v30H20z" fill="#fff"/><path d="M36 12v10h10" fill="#d2e3fc"/><path d="M26 32h12M26 38h12M26 44h8" stroke="#4285f4" stroke-width="3" stroke-linecap="round"/></svg>`,
		),
	},
	{
		value: "classroom",
		label: "Google Classroom",
		title: "Google Classroom",
		favicon: svgFavicon(
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#0f9d58"/><rect x="12" y="14" width="40" height="28" rx="3" fill="#fff"/><circle cx="32" cy="26" r="6" fill="#0f9d58"/><path d="M21 36c1.8-5 6-7 11-7s9.2 2 11 7" fill="#0f9d58"/><path d="M24 48h16" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
		),
	},
	{
		value: "drive",
		label: "Google Drive",
		title: "Google Drive",
		favicon: svgFavicon(
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#fff"/><path d="M23 9h18l17 30H42z" fill="#fbbc04"/><path d="M23 9 6 39l9 16 17-30z" fill="#34a853"/><path d="m15 55h34l9-16H24z" fill="#4285f4"/></svg>`,
		),
	},
	{
		value: "gmail",
		label: "Gmail",
		title: "Inbox",
		favicon: svgFavicon(
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#fff"/><path d="M8 18h48v28H8z" fill="#ea4335"/><path d="M8 18l24 18 24-18" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>`,
		),
	},
	{
		value: "google",
		label: "Google",
		title: "Google",
		favicon: svgFavicon(
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#fff"/><text x="32" y="44" text-anchor="middle" font-family="Arial,sans-serif" font-size="40" font-weight="700" fill="#4285f4">G</text></svg>`,
		),
	},
	{
		value: "newtab",
		label: "New Tab",
		title: "New Tab",
		favicon: svgFavicon(
			`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#f1f3f4"/><path d="M20 12h16l10 10v30H20z" fill="#fff" stroke="#dadce0" stroke-width="2"/><path d="M36 12v10h10" fill="#dadce0"/></svg>`,
		),
	},
	{ value: "custom", label: "Custom", title: "Luma", favicon: "" },
];

const DEFAULT_WISP_URL = import.meta.env.VITE_WISP_URL;
const DEFAULT_TRANSPORT: AvailableTransports = "libcurl";
const DEFAULT_HOME_URL = "https://duckduckgo.com/";
const DEFAULT_SEARCH_ENGINE: SearchEngine = "duckduckgo";
const DEFAULT_BACKGROUND: BackgroundStyle = "dots";
const DEFAULT_CUSTOM_CURSOR = true;
const DEFAULT_CLOAK_PRESET: CloakPreset = "off";
const DEFAULT_CLOAK_TITLE = "Luma";
const DEFAULT_CLOAK_FAVICON = "";
const DEFAULT_MAX_REQUESTS = 200;

export const demoSettingsStore = createStore(
	{
		transport: DEFAULT_TRANSPORT as AvailableTransports,
		wispUrl: DEFAULT_WISP_URL,
		homeUrl: DEFAULT_HOME_URL,
		searchEngine: DEFAULT_SEARCH_ENGINE as SearchEngine,
		background: DEFAULT_BACKGROUND as BackgroundStyle,
		customCursor: DEFAULT_CUSTOM_CURSOR,
		cloakPreset: DEFAULT_CLOAK_PRESET as CloakPreset,
		cloakTitle: DEFAULT_CLOAK_TITLE,
		cloakFavicon: DEFAULT_CLOAK_FAVICON,
		maxRequests: DEFAULT_MAX_REQUESTS,
	},
	{
		ident: "luma-demo-settings",
		backing: "localstorage",
		autosave: "auto",
	},
);

// Fill in fields added after settings were first saved.
if (
	!BACKGROUNDS.some((option) => option.value === demoSettingsStore.background)
) {
	demoSettingsStore.background = DEFAULT_BACKGROUND;
}
if (typeof demoSettingsStore.customCursor !== "boolean") {
	demoSettingsStore.customCursor = DEFAULT_CUSTOM_CURSOR;
}
if (
	!CLOAK_PRESETS.some(
		(preset) => preset.value === demoSettingsStore.cloakPreset,
	)
) {
	demoSettingsStore.cloakPreset = DEFAULT_CLOAK_PRESET;
}
if (typeof demoSettingsStore.cloakTitle !== "string") {
	demoSettingsStore.cloakTitle = DEFAULT_CLOAK_TITLE;
}
if (typeof demoSettingsStore.cloakFavicon !== "string") {
	demoSettingsStore.cloakFavicon = DEFAULT_CLOAK_FAVICON;
}

export function normalizeWispUrl(value: string) {
	const trimmed = value.trim();
	if (!trimmed) {
		throw new TypeError("Wisp URL is required.");
	}

	let normalized = trimmed;
	if (!normalized.startsWith("ws://") && !normalized.startsWith("wss://")) {
		normalized = `ws://${normalized}`;
	}

	const parsed = new URL(normalized);
	if (!parsed.pathname || parsed.pathname === "") {
		parsed.pathname = "/";
	}
	if (!parsed.pathname.endsWith("/")) {
		parsed.pathname = `${parsed.pathname}/`;
	}

	return parsed.toString();
}

export function normalizeHomeUrl(value: string) {
	const trimmed = value.trim();
	if (!trimmed) {
		throw new TypeError("Home page URL is required.");
	}

	const normalized = /^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)
		? trimmed
		: `https://${trimmed}`;

	return new URL(normalized).toString();
}

export function normalizeSearchEngine(value: string): SearchEngine {
	if (SEARCH_ENGINES.some((engine) => engine.value === value)) {
		return value as SearchEngine;
	}
	throw new TypeError(`Unknown search engine: ${value}`);
}

export function normalizeBackground(value: string): BackgroundStyle {
	if (BACKGROUNDS.some((option) => option.value === value)) {
		return value as BackgroundStyle;
	}
	throw new TypeError(`Unknown background option: ${value}`);
}

export function normalizeCloakPreset(value: string): CloakPreset {
	if (CLOAK_PRESETS.some((preset) => preset.value === value)) {
		return value as CloakPreset;
	}
	throw new TypeError(`Unknown tab cloaking option: ${value}`);
}

export function normalizeCloakTitle(value: string) {
	const trimmed = value.trim();
	return trimmed ? trimmed.slice(0, 120) : DEFAULT_CLOAK_TITLE;
}

export function normalizeCloakFavicon(value: string) {
	const trimmed = value.trim();
	if (!trimmed) return "";
	if (
		/^(data:|https?:\/\/)/i.test(trimmed) ||
		trimmed.startsWith("/") ||
		trimmed.startsWith("./")
	) {
		return trimmed;
	}
	if (trimmed.startsWith("//")) return `https:${trimmed}`;
	if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
		throw new TypeError("Favicon must be an http(s) URL or a data URL.");
	}
	return `https://${trimmed}`;
}

export function getCloakSettings() {
	const preset =
		CLOAK_PRESETS.find(
			(item) => item.value === demoSettingsStore.cloakPreset,
		) ?? CLOAK_PRESETS[0];
	if (preset.value === "custom") {
		return {
			title: demoSettingsStore.cloakTitle.trim() || DEFAULT_CLOAK_TITLE,
			favicon: demoSettingsStore.cloakFavicon.trim() || LUMA_FAVICON,
		};
	}
	return { title: preset.title, favicon: preset.favicon };
}

export function applyTabCloak() {
	if (typeof document === "undefined") return;
	const cloak = getCloakSettings();
	document.title = cloak.title;
	let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
	if (!link) {
		link = document.createElement("link");
		link.rel = "icon";
		document.head.appendChild(link);
	}
	const isSvg =
		cloak.favicon.startsWith("data:image/svg+xml") ||
		cloak.favicon.toLowerCase().endsWith(".svg");
	link.type = isSvg ? "image/svg+xml" : "";
	link.href = cloak.favicon;
}

export function applyCursorStyleToDocument(doc?: Document | null) {
	if (!doc?.head) return;
	let style = doc.getElementById(
		"luma-cursor-style",
	) as HTMLStyleElement | null;
	if (demoSettingsStore.customCursor) {
		if (!style) {
			style = doc.createElement("style");
			style.id = "luma-cursor-style";
			doc.head.appendChild(style);
		}
		style.textContent = LUMA_CURSOR_RULE;
	} else if (style) {
		style.remove();
	}
}

export function applyCustomCursor() {
	if (typeof document === "undefined") return;
	applyCursorStyleToDocument(document);
}

function getSearchEngineUrl(searchEngine: SearchEngine) {
	return (
		SEARCH_ENGINES.find((engine) => engine.value === searchEngine)?.url ??
		SEARCH_ENGINES[0].url
	);
}

export function getSearchEngineLabel(searchEngine: SearchEngine) {
	return (
		SEARCH_ENGINES.find((engine) => engine.value === searchEngine)?.label ??
		SEARCH_ENGINES[0].label
	);
}

export function buildSearchUrl(query: string, searchEngine: SearchEngine) {
	return getSearchEngineUrl(searchEngine).replace(
		"%s",
		encodeURIComponent(query),
	);
}

function isLikelyUrl(value: string) {
	if (/\s/.test(value) || value.includes("@")) return false;

	const authority = value.split(/[/?#]/, 1)[0];
	let plausible = false;

	if (authority.startsWith("[")) {
		plausible = /^\[[0-9a-f:.]+\](?::\d+)?$/i.test(authority);
	} else {
		const host = authority.replace(/:\d+$/, "");
		if (host === "localhost") {
			plausible = true;
		} else if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
			plausible = true;
		} else {
			const labels = host.split(".");
			plausible =
				labels.length >= 2 &&
				/^(?:[a-z]{2,}|xn--[a-z0-9-]+)$/i.test(labels[labels.length - 1]);
		}
	}

	if (!plausible) return false;

	try {
		new URL(`https://${value}`);
		return true;
	} catch {
		return false;
	}
}

/**
 * Turn what the user typed into a URL to navigate to. Full URLs are used as-is,
 * bare hostnames get https://, and anything else becomes a search query.
 */
export function resolveAddress(value: string, searchEngine: SearchEngine) {
	const trimmed = value.trim();
	if (!trimmed) {
		throw new TypeError("Enter a URL or search query.");
	}

	if (/^https?:\/\//i.test(trimmed)) {
		const url = new URL(trimmed);
		if (!url.hostname) throw new TypeError("Invalid URL.");
		return url.toString();
	}

	if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
		throw new TypeError("Only http:// and https:// URLs are supported.");
	}

	if (isLikelyUrl(trimmed)) {
		return new URL(`https://${trimmed}`).toString();
	}

	return buildSearchUrl(trimmed, searchEngine);
}

export function normalizeTransport(value: string): AvailableTransports {
	if (AVAILABLE_TRANSPORTS.some((t) => t.value === value)) {
		return value as AvailableTransports;
	}
	throw new TypeError(`Unknown transport: ${value}`);
}

export function normalizeMaxRequests(value: string | number) {
	const parsed = Number(value);
	if (!Number.isFinite(parsed)) {
		throw new TypeError("Request log limit must be a number.");
	}

	const rounded = Math.round(parsed);
	if (rounded < 10 || rounded > 5000) {
		throw new RangeError("Request log limit must be between 10 and 5000.");
	}

	return rounded;
}

export const demoSettingsDefaults = {
	wispUrl: normalizeWispUrl(DEFAULT_WISP_URL),
	transport: DEFAULT_TRANSPORT,
	homeUrl: normalizeHomeUrl(DEFAULT_HOME_URL),
	searchEngine: DEFAULT_SEARCH_ENGINE,
	background: DEFAULT_BACKGROUND,
	customCursor: DEFAULT_CUSTOM_CURSOR,
	cloakPreset: DEFAULT_CLOAK_PRESET,
	cloakTitle: DEFAULT_CLOAK_TITLE,
	cloakFavicon: DEFAULT_CLOAK_FAVICON,
	maxRequests: DEFAULT_MAX_REQUESTS,
};
