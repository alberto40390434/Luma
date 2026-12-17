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

const DEFAULT_WISP_URL = import.meta.env.VITE_WISP_URL;
const DEFAULT_TRANSPORT: AvailableTransports = "libcurl";
const DEFAULT_HOME_URL = "https://duckduckgo.com/";
const DEFAULT_SEARCH_ENGINE: SearchEngine = "duckduckgo";
const DEFAULT_MAX_REQUESTS = 200;

export const demoSettingsStore = createStore(
	{
		transport: DEFAULT_TRANSPORT as AvailableTransports,
		wispUrl: DEFAULT_WISP_URL,
		homeUrl: DEFAULT_HOME_URL,
		searchEngine: DEFAULT_SEARCH_ENGINE as SearchEngine,
		maxRequests: DEFAULT_MAX_REQUESTS,
	},
	{
		ident: "luma-demo-settings",
		backing: "localstorage",
		autosave: "auto",
	},
);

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
	maxRequests: DEFAULT_MAX_REQUESTS,
};
