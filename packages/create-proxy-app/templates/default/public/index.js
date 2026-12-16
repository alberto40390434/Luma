const form = document.getElementById("sj-form");
const address = document.getElementById("sj-address");
const searchEngine = document.getElementById("sj-search-engine");
const frameWrapper = document.getElementById("sj-frame-wrapper");
const frameElement = document.getElementById("sj-frame");
const frameUrl = document.getElementById("sj-frame-url");
const error = document.getElementById("sj-error");
const errorCode = document.getElementById("sj-error-code");

let controller;
let frame;
async function init() {
	controller = await initBootstrap();

	const cachePlugin = new $scramjetUtils.HttpCachePlugin();
	const urlWatcher = new $scramjetUtils.UrlWatcherPlugin((url) => {
		frameUrl.textContent = url;
	});
	const catchEscapedLinks = new $scramjetUtils.CatchEscapedLinksPlugin(
		(url) => new URL(`./?goto=${encodeURIComponent(url.href)}`, location.href),
	);

	frame = controller.createFrame(frameElement, {
		plugins: [cachePlugin, urlWatcher, catchEscapedLinks],
	});
}

function showErrorScreen(error, details) {
	frameWrapper.style.display = "none";
	error.textContent = error;
	errorCode.textContent = details;
}

function isLikelyUrl(value) {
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

function resolveAddress(value) {
	const trimmed = value.trim();
	if (!trimmed) {
		throw new Error("Enter a URL or search query.");
	}

	if (/^https?:\/\//i.test(trimmed)) {
		const url = new URL(trimmed);
		if (!url.hostname) throw new Error("Invalid URL.");
		return url.toString();
	}

	if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
		throw new Error("Only http:// and https:// URLs are supported.");
	}

	if (isLikelyUrl(trimmed)) {
		return new URL(`https://${trimmed}`).toString();
	}

	const template = searchEngine?.value || "https://www.google.com/search?q=%s";
	if (!template.includes("%s")) {
		throw new Error("The search engine URL must contain %s.");
	}
	return template.replace("%s", encodeURIComponent(trimmed));
}

async function navigate(input) {
	if (!frame || !controller) {
		await init();
	}
	const url = resolveAddress(input);
	address.value = url;
	await frame.go(url);
	frameWrapper.style.display = "flex";
}

form.addEventListener("submit", async (e) => {
	e.preventDefault();
	try {
		await navigate(address.value);
	} catch (error) {
		showErrorScreen(error.message, error.stack);
	}
});

const goto = new URL(location.href).searchParams.get("goto");
if (goto) {
	history.replaceState(null, "", location.pathname);
	address.value = goto;
	navigate(goto).catch((error) => showErrorScreen(error.message, error.stack));
}
