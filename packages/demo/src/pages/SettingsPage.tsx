import { css, type Component } from "dreamland/core";
import { controller, getTransport } from "..";
import { applyCustomCursor } from "../custom-cursor";
import {
	AVAILABLE_TRANSPORTS,
	type AvailableTransports,
	BACKGROUNDS,
	type BackgroundStyle,
	CLOAK_PRESETS,
	type CloakPreset,
	SEARCH_ENGINES,
	type SearchEngine,
	applyTabCloak,
	demoSettingsDefaults,
	demoSettingsStore,
	normalizeBackground,
	normalizeCloakFavicon,
	normalizeCloakPreset,
	normalizeCloakTitle,
	normalizeHomeUrl,
	normalizeMaxRequests,
	normalizeSearchEngine,
	normalizeTransport,
	normalizeWispUrl,
} from "../store";

const SettingsView: Component<
	{},
	{
		wispUrlInput: string;
		transportInput: AvailableTransports;
		homeUrlInput: string;
		searchEngineInput: SearchEngine;
		backgroundInput: BackgroundStyle;
		customCursorInput: boolean;
		cloakPresetInput: CloakPreset;
		cloakTitleInput: string;
		cloakFaviconInput: string;
		maxRequestsInput: string;
		status: string;
		error: string;
	},
	{}
> = function () {
	this.wispUrlInput ??= demoSettingsStore.wispUrl;
	this.transportInput ??= demoSettingsStore.transport;
	this.homeUrlInput ??= demoSettingsStore.homeUrl;
	this.searchEngineInput ??= demoSettingsStore.searchEngine;
	this.backgroundInput ??= demoSettingsStore.background;
	this.customCursorInput ??= demoSettingsStore.customCursor;
	this.cloakPresetInput ??= demoSettingsStore.cloakPreset;
	this.cloakTitleInput ??= demoSettingsStore.cloakTitle;
	this.cloakFaviconInput ??= demoSettingsStore.cloakFavicon;
	this.maxRequestsInput ??= String(demoSettingsStore.maxRequests);
	this.status ??= "";
	this.error ??= "";

	const syncInputsFromStore = () => {
		this.wispUrlInput = demoSettingsStore.wispUrl;
		this.transportInput = demoSettingsStore.transport;
		this.homeUrlInput = demoSettingsStore.homeUrl;
		this.searchEngineInput = demoSettingsStore.searchEngine;
		this.backgroundInput = demoSettingsStore.background;
		this.customCursorInput = demoSettingsStore.customCursor;
		this.cloakPresetInput = demoSettingsStore.cloakPreset;
		this.cloakTitleInput = demoSettingsStore.cloakTitle;
		this.cloakFaviconInput = demoSettingsStore.cloakFavicon;
		this.maxRequestsInput = String(demoSettingsStore.maxRequests);
	};

	const applySettings = async () => {
		this.error = "";
		this.status = "Applying settings...";

		try {
			const nextWispUrl = normalizeWispUrl(this.wispUrlInput);
			const nextTransport = normalizeTransport(this.transportInput);
			const nextHomeUrl = normalizeHomeUrl(this.homeUrlInput);
			const nextSearchEngine = normalizeSearchEngine(this.searchEngineInput);
			const nextBackground = normalizeBackground(this.backgroundInput);
			const nextCustomCursor = Boolean(this.customCursorInput);
			const nextCloakPreset = normalizeCloakPreset(this.cloakPresetInput);
			const nextCloakTitle = normalizeCloakTitle(this.cloakTitleInput);
			const nextCloakFavicon = normalizeCloakFavicon(this.cloakFaviconInput);
			const nextMaxRequests = normalizeMaxRequests(this.maxRequestsInput);
			const wispChanged = nextWispUrl !== demoSettingsStore.wispUrl;
			const transportChanged = nextTransport !== demoSettingsStore.transport;

			demoSettingsStore.wispUrl = nextWispUrl;
			demoSettingsStore.transport = nextTransport;
			demoSettingsStore.homeUrl = nextHomeUrl;
			demoSettingsStore.searchEngine = nextSearchEngine;
			demoSettingsStore.background = nextBackground;
			demoSettingsStore.customCursor = nextCustomCursor;
			demoSettingsStore.cloakPreset = nextCloakPreset;
			demoSettingsStore.cloakTitle = nextCloakTitle;
			demoSettingsStore.cloakFavicon = nextCloakFavicon;
			demoSettingsStore.maxRequests = nextMaxRequests;

			this.wispUrlInput = nextWispUrl;
			this.transportInput = nextTransport;
			this.homeUrlInput = nextHomeUrl;
			this.searchEngineInput = nextSearchEngine;
			this.backgroundInput = nextBackground;
			this.customCursorInput = nextCustomCursor;
			this.cloakPresetInput = nextCloakPreset;
			this.cloakTitleInput = nextCloakTitle;
			this.cloakFaviconInput = nextCloakFavicon;
			this.maxRequestsInput = String(nextMaxRequests);

			applyTabCloak();
			applyCustomCursor();

			if (wispChanged || transportChanged) {
				controller.setTransport(getTransport());
			}
			this.status =
				wispChanged || transportChanged
					? "Settings saved. Transport updated for new requests."
					: "Settings saved.";
		} catch (error) {
			this.status = "";
			this.error =
				error instanceof Error ? error.message : "Failed to apply settings.";
		}
	};

	const resetDefaults = async () => {
		this.error = "";
		this.status = "Resetting settings...";
		this.wispUrlInput = demoSettingsDefaults.wispUrl;
		this.transportInput = demoSettingsDefaults.transport;
		this.homeUrlInput = demoSettingsDefaults.homeUrl;
		this.searchEngineInput = demoSettingsDefaults.searchEngine;
		this.backgroundInput = demoSettingsDefaults.background;
		this.customCursorInput = demoSettingsDefaults.customCursor;
		this.cloakPresetInput = demoSettingsDefaults.cloakPreset;
		this.cloakTitleInput = demoSettingsDefaults.cloakTitle;
		this.cloakFaviconInput = demoSettingsDefaults.cloakFavicon;
		this.maxRequestsInput = String(demoSettingsDefaults.maxRequests);
		await applySettings();
	};

	return (
		<div class="settings-panel">
			<div class="settings-header">
				<h2>Luma Settings</h2>
				<p>
					Update Luma settings without rebuilding the site. Wisp changes apply
					to future requests only.
				</p>
			</div>

			<label class="field">
				<span class="label">Wisp server</span>
				<input
					type="text"
					value={use(this.wispUrlInput)}
					spellcheck={false}
					on:input={(e: InputEvent) => {
						this.wispUrlInput = (e.target as HTMLInputElement).value;
					}}
				/>
				<span class="hint">Example: ws://localhost:4142/</span>
			</label>

			<label class="field">
				<span class="label">Transport</span>
				<select
					value={use(this.transportInput)}
					on:change={(e: Event) => {
						this.transportInput = (e.target as HTMLSelectElement)
							.value as AvailableTransports;
					}}
				>
					{AVAILABLE_TRANSPORTS.map((option) => (
						<option value={option.value}>{option.label}</option>
					))}
				</select>
				<span class="hint">
					Transport client used to dispatch outbound requests over Wisp.
				</span>
			</label>

			<label class="field">
				<span class="label">Home page URL</span>
				<input
					type="text"
					value={use(this.homeUrlInput)}
					spellcheck={false}
					on:input={(e: InputEvent) => {
						this.homeUrlInput = (e.target as HTMLInputElement).value;
					}}
				/>
				<span class="hint">
					Used as the default browser URL and can be pushed into the omnibox.
				</span>
			</label>

			<label class="field">
				<span class="label">Search engine</span>
				<select
					value={use(this.searchEngineInput)}
					on:change={(e: Event) => {
						this.searchEngineInput = (e.target as HTMLSelectElement)
							.value as SearchEngine;
					}}
				>
					{SEARCH_ENGINES.map((engine) => (
						<option value={engine.value}>{engine.label}</option>
					))}
				</select>
				<span class="hint">
					Used when an omnibox entry is not a URL. Searches go through the
					proxy.
				</span>
			</label>

			<label class="field">
				<span class="label">Home background</span>
				<select
					value={use(this.backgroundInput)}
					on:change={(e: Event) => {
						this.backgroundInput = (e.target as HTMLSelectElement)
							.value as BackgroundStyle;
					}}
				>
					{BACKGROUNDS.map((option) => (
						<option value={option.value}>{option.label}</option>
					))}
				</select>
				<span class="hint">
					Reactive background for the Luma home page. It reacts to your cursor.
				</span>
			</label>

			<label class="field checkbox-field">
				<span class="label">Custom crosshair</span>
				<span class="checkbox-row">
					<input
						type="checkbox"
						checked={use(this.customCursorInput)}
						on:change={(e: Event) => {
							this.customCursorInput = (e.target as HTMLInputElement).checked;
						}}
					/>
					<span>
						Use the Luma crosshair cursor in the app and browser pages.
					</span>
				</span>
				<span class="hint">
					Minimal white ticks and a soft glow with a Luma orange center dot.
				</span>
			</label>

			<label class="field">
				<span class="label">Tab cloaking</span>
				<select
					value={use(this.cloakPresetInput)}
					on:change={(e: Event) => {
						this.cloakPresetInput = (e.target as HTMLSelectElement)
							.value as CloakPreset;
					}}
				>
					{CLOAK_PRESETS.map((preset) => (
						<option value={preset.value}>{preset.label}</option>
					))}
				</select>
				<span class="hint">
					Changes the browser tab title and icon. Choose Custom to set your own.
				</span>
			</label>

			{use(this.cloakPresetInput).map((preset) =>
				preset === "custom" ? (
					<div class="cloak-custom">
						<label class="field">
							<span class="label">Cloaked tab title</span>
							<input
								type="text"
								value={use(this.cloakTitleInput)}
								spellcheck={false}
								on:input={(e: InputEvent) => {
									this.cloakTitleInput = (e.target as HTMLInputElement).value;
								}}
							/>
							<span class="hint">Shown as the tab title.</span>
						</label>
						<label class="field">
							<span class="label">Cloaked favicon URL</span>
							<input
								type="text"
								value={use(this.cloakFaviconInput)}
								spellcheck={false}
								placeholder="https://example.com/favicon.ico"
								on:input={(e: InputEvent) => {
									this.cloakFaviconInput = (e.target as HTMLInputElement).value;
								}}
							/>
							<span class="hint">
								Paste an image URL. Leave empty to use the Luma icon.
							</span>
						</label>
					</div>
				) : null,
			)}

			<label class="field">
				<span class="label">Request log limit</span>
				<input
					type="number"
					min="10"
					max="5000"
					step="10"
					value={use(this.maxRequestsInput)}
					on:input={(e: InputEvent) => {
						this.maxRequestsInput = (e.target as HTMLInputElement).value;
					}}
				/>
				<span class="hint">
					Maximum number of captured requests kept in memory.
				</span>
			</label>

			<div class="actions">
				<button type="button" class="primary" on:click={applySettings}>
					Apply Settings
				</button>
				<button type="button" on:click={resetDefaults}>
					Reset Defaults
				</button>
				<button
					type="button"
					on:click={() => {
						syncInputsFromStore();
						this.error = "";
						this.status = "Inputs reverted to saved settings.";
					}}
				>
					Revert Inputs
				</button>
			</div>

			{use(this.error).map((error) =>
				error ? <div class="message error">{error}</div> : null,
			)}
			{use(this.status).map((status) =>
				status ? <div class="message status">{status}</div> : null,
			)}
		</div>
	);
};

SettingsView.style = css`
	:scope {
		display: block;
		flex: 1;
		min-width: 0;
		min-height: 0;
		padding: 24px;
		background: #000000;
		color: #ffffff;
		overflow: auto;
		font-family:
			"Manrope",
			system-ui,
			-apple-system,
			"Segoe UI",
			sans-serif;
		box-sizing: border-box;
	}

	.settings-header {
		margin-bottom: 20px;
		padding-bottom: 16px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.09);
	}

	.settings-header h2 {
		margin: 0 0 6px;
		font-size: 1.35rem;
		font-weight: 600;
		letter-spacing: -0.04em;
	}

	.settings-header p {
		margin: 0;
		color: #8c8c8c;
		line-height: 1.45;
		font-size: 0.84rem;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 7px;
		margin-bottom: 16px;
		max-width: 720px;
	}

	.label {
		font-size: 0.84rem;
		font-weight: 600;
		color: #f0f0f0;
	}

	input,
	select {
		width: 100%;
		padding: 0.68em 0.85em;
		border: 1px solid #242424;
		border-radius: 12px;
		background: #0a0a0a;
		color: #ffffff;
		font: inherit;
		font-size: 0.88rem;
		outline: none;
		box-sizing: border-box;
		transition:
			border-color 160ms ease,
			box-shadow 160ms ease;
	}

	input:focus,
	select:focus {
		border-color: #737373;
		box-shadow: 0 0 0 3px rgba(217, 119, 87, 0.14);
	}

	select {
		appearance: none;
		-webkit-appearance: none;
		-moz-appearance: none;
		background-image:
			linear-gradient(45deg, transparent 50%, #8c8c8c 50%),
			linear-gradient(135deg, #8c8c8c 50%, transparent 50%);
		background-position:
			calc(100% - 16px) 50%,
			calc(100% - 11px) 50%;
		background-size:
			5px 5px,
			5px 5px;
		background-repeat: no-repeat;
		padding-right: 32px;
		cursor: pointer;
	}

	select option {
		background: #0a0a0a;
		color: #ffffff;
	}

	.checkbox-row {
		display: flex;
		align-items: center;
		gap: 10px;
		color: #d4d4d4;
		font-size: 0.84rem;
		line-height: 1.4;
	}

	.checkbox-row input[type="checkbox"] {
		width: 18px;
		height: 18px;
		flex: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		accent-color: #d97757;
		cursor: pointer;
	}

	.hint {
		color: #737373;
		font-size: 0.78rem;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 22px;
	}

	button {
		border: 1px solid #242424;
		border-radius: 999px;
		background: #0a0a0a;
		color: #e5e5e5;
		padding: 0.55em 1.05em;
		cursor: pointer;
		font: inherit;
		font-size: 0.82rem;
		font-weight: 600;
		line-height: 1.2;
		min-height: 34px;
		transition:
			background-color 160ms ease,
			color 160ms ease,
			border-color 160ms ease;
	}

	button:hover {
		background: #141414;
		border-color: #3a3a3a;
		color: #ffffff;
	}

	button.primary {
		border-color: #ffffff;
		background: #ffffff;
		color: #000000;
	}

	button.primary:hover {
		border-color: #e6e6e6;
		background: #e6e6e6;
		color: #000000;
	}

	.message {
		margin-top: 14px;
		padding: 0.8em 1em;
		border: 1px solid #242424;
		border-radius: 12px;
		background: #0a0a0a;
		font-size: 0.82rem;
		max-width: 720px;
	}

	.message.error {
		border-color: #5a2a2a;
		color: #e7b0b0;
	}

	.message.status {
		color: #b3b3b3;
	}
`;
export default SettingsView;
