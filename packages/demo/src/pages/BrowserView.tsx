import {
	css,
	type Delegate,
	type Component,
	createState,
} from "dreamland/core";
import {
	CatchEscapedLinksPlugin,
	UrlWatcherPlugin,
} from "@mercuryworkshop/scramjet-utils";
import { cachePlugin, controller } from "..";
import { SameTabPlugin } from "../same-tab-plugin";
import { applyCustomCursorToFrame } from "../custom-cursor";
import {
	demoSettingsStore,
	getSearchEngineLabel,
	resolveAddress,
} from "../store";
import homepage from "./homepage.html?raw";
import type { Frame } from "@mercuryworkshop/scramjet-controller";

export const browserState = createState({
	url: demoSettingsStore.homeUrl,
	frame: null! as Frame,
});

function navigateTo(input: string) {
	let url: string;
	try {
		url = resolveAddress(input, demoSettingsStore.searchEngine);
	} catch (e) {
		console.error("navigate failed:", e);
		return;
	}
	browserState.url = url;
	browserState.frame?.go(url);
}

function buildHomepageDataUrl() {
	let realHomepage = homepage.replaceAll(
		"{{SEARCH_ENGINE}}",
		getSearchEngineLabel(demoSettingsStore.searchEngine),
	);
	realHomepage = realHomepage.replaceAll(
		"{{BACKGROUND}}",
		demoSettingsStore.background,
	);
	return `data:text/html;base64,${btoa(realHomepage)}`;
}

function goHome() {
	browserState.url = demoSettingsStore.homeUrl;
	if (browserState.frame?.element) {
		browserState.frame.element.src = buildHomepageDataUrl();
	}
}

export const Omnibox: Component = function (cx) {
	return (
		<form
			class="url-form"
			on:submit={(e: SubmitEvent) => {
				e.preventDefault();
				navigateTo(browserState.url);
			}}
		>
			<div class="browser-omnibox-shell">
				<div class="omnibox-nav">
					<button
						type="button"
						class="nav-btn"
						title="Home"
						aria-label="Home"
						on:click={goHome}
					>
						<span class="material-symbols-outlined">home</span>
					</button>
					<button
						type="button"
						class="nav-btn"
						title="Back"
						aria-label="Back"
						on:click={() => browserState.frame?.back()}
					>
						<span class="material-symbols-outlined">arrow_back</span>
					</button>
					<button
						type="button"
						class="nav-btn"
						title="Forward"
						aria-label="Forward"
						on:click={() => browserState.frame?.forward()}
					>
						<span class="material-symbols-outlined">arrow_forward</span>
					</button>
					<button
						type="button"
						class="nav-btn"
						title="Reload"
						aria-label="Reload"
						on:click={() => browserState.frame?.reload()}
					>
						<span class="material-symbols-outlined">refresh</span>
					</button>
				</div>
				<input
					id="search"
					class="url-input"
					type="text"
					value={use(browserState.url)}
					spellcheck="false"
					placeholder="Enter URL or search..."
				/>
			</div>
		</form>
	);
};
Omnibox.style = css`
	:scope {
		display: flex;
		flex: 1;
		align-items: center;
		min-width: 0;
		padding: 4px 0;
	}
	.browser-omnibox-shell {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 0.4em;
		min-width: 0;
		padding: 2px 10px 2px 4px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 999px;
		background: #0a0a0a;
		box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
		flex: 1;
		transition:
			border-color 160ms ease,
			box-shadow 160ms ease;
	}
	.browser-omnibox-shell:focus-within {
		border-color: rgba(255, 255, 255, 0.36);
		box-shadow:
			inset 0 1px 0 rgba(255, 255, 255, 0.04),
			0 0 0 3px rgba(217, 119, 87, 0.12);
	}
	.omnibox-nav {
		display: flex;
		align-items: center;
		gap: 0.1em;
		padding-right: 0.3em;
		border-right: 1px solid rgba(255, 255, 255, 0.1);
	}
	.nav-btn {
		border: 0;
		background: transparent;
		color: #737373;
		width: 1.7em;
		height: 1.7em;
		padding: 0;
		border-radius: 50%;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		transition:
			background-color 160ms ease,
			color 160ms ease;
	}
	.nav-btn:hover {
		background: #1a1a1a;
		color: #ffffff;
	}
	.browser-omnibox-shell .material-symbols-outlined {
		font-size: 15px !important;
		line-height: 1 !important;
		font-variation-settings:
			"OPSZ" 20,
			"wght" 300,
			"FILL" 0,
			"GRAD" 0;
	}
	.url-input {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
		padding: 0.34em 0.35em;
		font-family: inherit;
		font-size: 0.8em;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: #ffffff;
		outline: none;
	}
	.url-input::placeholder {
		color: #737373;
	}
`;

const BrowserView: Component<
	{
		active: boolean;
	},
	{},
	{
		frameel: HTMLIFrameElement;
		proxyError: string;
	}
> = function (cx) {
	this.proxyError ??= "";
	cx.mount = async () => {
		const postHomePreferences = (
			engine = demoSettingsStore.searchEngine,
			background = demoSettingsStore.background,
		) => {
			const frameWindow = this.frameel.contentWindow;
			if (!frameWindow) return;
			frameWindow.postMessage(
				{
					type: "luma-search-engine",
					label: getSearchEngineLabel(engine),
				},
				"*",
			);
			frameWindow.postMessage({ type: "luma-background", background }, "*");
			frameWindow.postMessage(
				{
					type: "luma-cursor",
					enabled: demoSettingsStore.customCursor,
				},
				"*",
			);
		};
		const syncFrameCursor = () => {
			try {
				applyCustomCursorToFrame(this.frameel);
			} catch {}
		};
		use(demoSettingsStore.searchEngine).listen((engine) =>
			postHomePreferences(engine, demoSettingsStore.background),
		);
		use(demoSettingsStore.background).listen((background) =>
			postHomePreferences(demoSettingsStore.searchEngine, background),
		);
		use(demoSettingsStore.customCursor).listen(() => {
			postHomePreferences();
			syncFrameCursor();
		});
		this.frameel.addEventListener("load", () => {
			if (this.frameel.src.startsWith("data:")) postHomePreferences();
			else syncFrameCursor();
		});
		window.addEventListener("message", (event) => {
			if (event.source !== this.frameel.contentWindow) return;
			if (
				event.data?.type !== "luma-search" ||
				typeof event.data.query !== "string"
			) {
				return;
			}
			navigateTo(event.data.query);
		});

		// Show the home page even if the browser proxy cannot start.
		this.frameel.src = buildHomepageDataUrl();

		try {
			if (!controller) {
				throw new Error("The Luma Worker did not start.");
			}
			await controller.wait();

			let urlWatcher = new UrlWatcherPlugin((url) => {
				browserState.url = url;
			});
			let catchEscapedLinks = new CatchEscapedLinksPlugin(
				(url) =>
					new URL(`./?goto=${encodeURIComponent(url.href)}`, location.href),
			);
			let sameTab = new SameTabPlugin((url) => navigateTo(url));
			browserState.frame = controller.createFrame(this.frameel, {
				plugins: [cachePlugin, urlWatcher, catchEscapedLinks, sameTab],
			});

			let goto = new URL(location.href).searchParams.get("goto");
			if (goto) {
				navigateTo(goto);
				history.replaceState(null, "", location.href.split("?")[0]);
			}
		} catch (error) {
			console.error("Browser proxy failed to start:", error);
			const message =
				"The browser proxy could not start on this device. The Games tab still works. Check that service workers are allowed, then reload.";
			this.proxyError = message;
			const showBanner = (attempt = 0) => {
				const banner = document.querySelector(
					".browser-proxy-error",
				) as HTMLElement | null;
				if (!banner) {
					if (attempt < 10) {
						requestAnimationFrame(() => showBanner(attempt + 1));
					}
					return;
				}
				banner.hidden = false;
				const text = banner.querySelector("span");
				if (text) text.textContent = message;
			};
			requestAnimationFrame(() => showBanner());
		}
	};

	return (
		<div
			class={use(this.active).map(
				(active) => `tab-panel browser-view ${active ? "active" : ""}`,
			)}
		>
			<div class="browser-proxy-error" hidden>
				<strong>Browser proxy did not start</strong>
				<span></span>
				<button type="button" on:click={() => location.reload()}>
					Reload
				</button>
			</div>
			<iframe this={use(this.frameel)}></iframe>
		</div>
	);
};

BrowserView.style = css`
	:scope {
		position: relative;
		flex: 1;
		width: 100%;
		min-width: 0;
		min-height: 0;
		display: none;
		flex-direction: column;
	}
	:scope.active {
		display: flex;
	}

	iframe {
		background: white;
		flex: 1;
		border: none;
	}
	.browser-proxy-error[hidden] {
		display: none;
	}
	.browser-proxy-error {
		position: absolute;
		left: 50%;
		bottom: 18px;
		transform: translateX(-50%);
		z-index: 5;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 7px;
		box-sizing: border-box;
		width: 520px;
		max-width: calc(100% - 32px);
		padding: 13px 16px;
		border: 1px solid rgba(217, 119, 87, 0.5);
		border-radius: 14px;
		background: rgba(18, 12, 10, 0.95);
		color: #d6d6d6;
		font-size: 0.82rem;
		line-height: 1.45;
		text-align: center;
	}
	.browser-proxy-error strong {
		color: #ffffff;
		font-size: 0.9rem;
		font-weight: 600;
	}
	.browser-proxy-error button {
		padding: 0.48em 1.1em;
		border: 1px solid rgba(255, 255, 255, 0.14);
		border-radius: 999px;
		background: #0a0a0a;
		color: #ffffff;
		font: inherit;
		font-size: 0.78rem;
		font-weight: 600;
		cursor: pointer;
	}
	.browser-proxy-error button:hover {
		border-color: rgba(255, 255, 255, 0.35);
		background: #141414;
	}
`;

export default BrowserView;
