import { css, createDelegate, type Component } from "dreamland/core";
import type { Frame } from "@mercuryworkshop/scramjet-controller";
import BrowserView from "./pages/BrowserView";
import GamesView from "./pages/GamesView";
import MoviesView from "./pages/MoviesView";
import PlaygroundView from "./pages/Playground";
import SettingsView from "./pages/SettingsPage";
import { Omnibox } from "./pages/BrowserView";

const App: Component<
	{},
	{},
	{
		activeTab: "browser" | "coding" | "games" | "movies" | "settings";
	}
> = function (cx) {
	this.activeTab ??= "browser";
	return (
		<div>
			<div class="top-bar">
				<div class="tab-bar">
					<button
						class={use(this.activeTab).map(
							(tab) => `tab-button ${tab === "browser" ? "active" : ""}`,
						)}
						on:click={() => {
							this.activeTab = "browser";
						}}
					>
						Browser
					</button>
					<button
						class={use(this.activeTab).map(
							(tab) => `tab-button ${tab === "coding" ? "active" : ""}`,
						)}
						on:click={() => {
							this.activeTab = "coding";
						}}
					>
						Coding
					</button>
					<button
						class={use(this.activeTab).map(
							(tab) => `tab-button ${tab === "games" ? "active" : ""}`,
						)}
						on:click={() => {
							this.activeTab = "games";
						}}
					>
						Games
					</button>
					<button
						class={use(this.activeTab).map(
							(tab) => `tab-button ${tab === "movies" ? "active" : ""}`,
						)}
						on:click={() => {
							this.activeTab = "movies";
						}}
					>
						Movies
					</button>
					{use(this.activeTab)
						.map((tab) => tab === "browser")
						.andThen(<Omnibox />)}
				</div>
				<button
					class={use(this.activeTab).map(
						(tab) =>
							`tab-button settings-button ${tab === "settings" ? "active" : ""}`,
					)}
					title="Settings"
					aria-label="Settings"
					on:click={() => {
						this.activeTab = "settings";
					}}
				>
					⚙️
				</button>
			</div>
			<div
				class={use(this.activeTab).map(
					(tab) =>
						`tab-panel browser-panel ${tab === "browser" ? "active" : ""}`,
				)}
			>
				<BrowserView
					active={use(this.activeTab).map((tab) => tab === "browser")}
				/>
			</div>
			<div
				class={use(this.activeTab).map(
					(tab) =>
						`tab-panel playground-panel ${tab === "coding" ? "active" : ""}`,
				)}
			>
				<PlaygroundView
					active={use(this.activeTab).map((tab) => tab === "coding")}
				/>
			</div>
			<div
				class={use(this.activeTab).map(
					(tab) => `tab-panel games-panel ${tab === "games" ? "active" : ""}`,
				)}
			>
				<GamesView active={use(this.activeTab).map((tab) => tab === "games")} />
			</div>
			<div
				class={use(this.activeTab).map(
					(tab) => `tab-panel movies-panel ${tab === "movies" ? "active" : ""}`,
				)}
			>
				<MoviesView
					active={use(this.activeTab).map((tab) => tab === "movies")}
				/>
			</div>
			<div
				class={use(this.activeTab).map(
					(tab) =>
						`tab-panel settings-tab ${tab === "settings" ? "active" : ""}`,
				)}
			>
				<SettingsView />
			</div>
		</div>
	);
};

App.style = css`
	@import url("https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&display=swap");
	@import url("https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20,400,0,0");

	:scope {
		width: 100vw;
		height: 100vh;
		display: flex;
		flex-direction: column;
		margin: 0;
		overflow: hidden;
		position: absolute;
		top: 0;
		left: 0;

		padding: 0;
		background: #000000;
		color: #ffffff;
		font-family:
			"Manrope",
			system-ui,
			-apple-system,
			"Segoe UI",
			sans-serif;
		box-sizing: border-box;
	}
	.material-symbols-outlined {
		font-family: "Material Symbols Outlined";
		font-weight: normal;
		font-style: normal;
		font-size: 11px;
		line-height: 1;
		letter-spacing: normal;
		text-transform: none;
		display: inline-block;
		white-space: nowrap;
		word-wrap: normal;
		direction: ltr;
		-webkit-font-smoothing: antialiased;
	}
	.top-bar {
		display: flex;
		align-items: center;
		gap: 0.35em;
		margin-bottom: 0;
		padding: 0 0.45em;
		border-bottom: 1px solid rgba(255, 255, 255, 0.09);
		background: #000000;
	}
	.tab-bar {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 0.15em;
		min-width: 0;
	}
	.tab-button {
		border: 0;
		background: transparent;
		color: #8c8c8c;
		padding: 0.34em 0.82em;
		border-radius: 999px;
		cursor: pointer;
		font-family: inherit;
		font-size: 0.8em;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.2;
		min-height: 28px;
		margin: 5px 0;
		white-space: nowrap;
		display: inline-flex;
		align-items: center;
		transition:
			background-color 160ms ease,
			color 160ms ease;
	}
	.tab-button:hover {
		background: #141414;
		color: #ffffff;
	}
	.tab-button.active {
		background: #ffffff;
		color: #000000;
		font-weight: 700;
	}
	.settings-button {
		width: 30px;
		padding: 0;
		justify-content: center;
		border-radius: 50%;
		font-size: 0.95em;
	}
	.tab-panel {
		flex: 1;
		width: 100%;
		min-width: 0;
		min-height: 0;
		display: none;
	}
	.tab-panel.active {
		display: flex;
	}
	.playground-panel {
		width: 100%;
		min-width: 0;
		min-height: 0;
	}
	.games-panel {
		width: 100%;
		min-width: 0;
		min-height: 0;
	}
	.movies-panel {
		width: 100%;
		min-width: 0;
		min-height: 0;
	}
	.settings-tab {
		width: 100%;
		min-width: 0;
		min-height: 0;
	}
`;
export default App;
