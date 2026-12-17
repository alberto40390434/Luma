import { demoSettingsStore } from "./store";

const CURSOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><defs><radialGradient id="luma-cursor-orb" cx="38%" cy="34%" r="72%"><stop offset="0%" stop-color="#ffffff"/><stop offset="34%" stop-color="#fff0e8"/><stop offset="68%" stop-color="#f5aa8a"/><stop offset="100%" stop-color="#d97757"/></radialGradient><radialGradient id="luma-cursor-glow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#d97757" stop-opacity="0.38"/><stop offset="55%" stop-color="#d97757" stop-opacity="0.14"/><stop offset="100%" stop-color="#d97757" stop-opacity="0"/></radialGradient></defs><circle cx="16" cy="16" r="12" fill="url(#luma-cursor-glow)"/><circle cx="16" cy="16" r="6.3" fill="url(#luma-cursor-orb)" stroke="#000000" stroke-opacity="0.3" stroke-width="0.8"/></svg>`;
const CURSOR_HIDE_RULE = "html, html * { cursor: none !important; }";
const OVERLAY_STYLE_ID = "luma-cursor-overlay-style";
const HIDE_STYLE_ID = "luma-cursor-style";

const OVERLAY_CSS = `
#luma-cursor {
	position: fixed;
	top: 0;
	left: 0;
	width: 32px;
	height: 32px;
	z-index: 2147483647;
	pointer-events: none;
	opacity: 0;
	visibility: hidden;
	transition: opacity 100ms ease;
	will-change: transform;
}
#luma-cursor.visible {
	opacity: 1;
	visibility: visible;
}
#luma-cursor svg {
	display: block;
	width: 32px;
	height: 32px;
	transform-origin: center;
	transition: transform 90ms ease;
}
#luma-cursor.clicking svg {
	transform: scale(0.82);
}
`;

let cursorEnabled = false;
let overlay: HTMLDivElement | null = null;
let cursorDown = false;
let parentBound = false;
const attachedDocuments = new WeakSet<Document>();

function ensureOverlay() {
	if (typeof document === "undefined") return null;
	if (overlay?.isConnected) return overlay;
	overlay =
		(document.getElementById("luma-cursor") as HTMLDivElement | null) ?? null;
	if (!overlay) {
		overlay = document.createElement("div");
		overlay.id = "luma-cursor";
		overlay.setAttribute("aria-hidden", "true");
		overlay.innerHTML = CURSOR_SVG;
		(document.body ?? document.documentElement).appendChild(overlay);
	}
	return overlay;
}

function ensureOverlayStyle() {
	if (typeof document === "undefined") return;
	if (document.getElementById(OVERLAY_STYLE_ID)) return;
	const style = document.createElement("style");
	style.id = OVERLAY_STYLE_ID;
	style.textContent = OVERLAY_CSS;
	document.head.appendChild(style);
}

function injectHideStyle(doc: Document) {
	let style = doc.getElementById(HIDE_STYLE_ID) as HTMLStyleElement | null;
	if (!style) {
		style = doc.createElement("style");
		style.id = HIDE_STYLE_ID;
		doc.head.appendChild(style);
	}
	style.textContent = CURSOR_HIDE_RULE;
}

function removeHideStyle(doc: Document) {
	doc.getElementById(HIDE_STYLE_ID)?.remove();
}

function positionOverlay(x: number, y: number, active = true) {
	const el = ensureOverlay();
	if (!el) return;
	if (!cursorEnabled) {
		el.classList.remove("visible", "clicking");
		return;
	}
	el.style.transform = `translate3d(${x - 16}px, ${y - 16}px, 0)`;
	el.classList.toggle("visible", active);
	el.classList.toggle("clicking", active && cursorDown);
}

function hideOverlay() {
	cursorDown = false;
	overlay?.classList.remove("visible", "clicking");
}

function attachFramePointer(frame: HTMLIFrameElement, doc: Document) {
	if (attachedDocuments.has(doc)) return;
	attachedDocuments.add(doc);
	const view = doc.defaultView;
	if (!view) return;

	const point = (event: PointerEvent) => {
		const rect = frame.getBoundingClientRect();
		return { x: rect.left + event.clientX, y: rect.top + event.clientY };
	};

	view.addEventListener(
		"pointermove",
		(event) => {
			if (!cursorEnabled || event.pointerType === "touch") return;
			injectHideStyle(doc);
			const p = point(event);
			positionOverlay(p.x, p.y, true);
		},
		{ passive: true, capture: true },
	);
	view.addEventListener(
		"pointerdown",
		(event) => {
			if (!cursorEnabled || event.pointerType === "touch") return;
			injectHideStyle(doc);
			cursorDown = true;
			const p = point(event);
			positionOverlay(p.x, p.y, true);
		},
		{ passive: true, capture: true },
	);
	view.addEventListener(
		"pointerup",
		(event) => {
			if (!cursorEnabled || event.pointerType === "touch") return;
			cursorDown = false;
			const p = point(event);
			positionOverlay(p.x, p.y, true);
		},
		{ passive: true, capture: true },
	);
	view.addEventListener("pointercancel", hideOverlay);
	view.addEventListener("blur", hideOverlay);
	doc.documentElement.addEventListener("mouseleave", hideOverlay);
}

function bindParentPointer() {
	window.addEventListener(
		"pointermove",
		(event) => {
			if (!cursorEnabled || event.pointerType === "touch") return;
			if (event.target instanceof HTMLIFrameElement) return;
			injectHideStyle(document);
			positionOverlay(event.clientX, event.clientY, true);
		},
		{ passive: true },
	);
	window.addEventListener(
		"pointerdown",
		(event) => {
			if (!cursorEnabled || event.pointerType === "touch") return;
			if (event.target instanceof HTMLIFrameElement) return;
			injectHideStyle(document);
			cursorDown = true;
			positionOverlay(event.clientX, event.clientY, true);
		},
		{ passive: true },
	);
	window.addEventListener(
		"pointerup",
		(event) => {
			if (!cursorEnabled || event.pointerType === "touch") return;
			if (event.target instanceof HTMLIFrameElement) return;
			cursorDown = false;
			positionOverlay(event.clientX, event.clientY, true);
		},
		{ passive: true },
	);
	window.addEventListener("blur", hideOverlay);
	document.documentElement.addEventListener("mouseleave", hideOverlay);
	window.addEventListener("message", (event) => {
		if (!cursorEnabled) return;
		const data = event.data;
		if (!data || data.type !== "luma-cursor-pointer") return;
		const frame = Array.from(document.querySelectorAll("iframe")).find(
			(el) => el.contentWindow === event.source,
		);
		if (!frame) return;
		if (data.active === false) {
			hideOverlay();
			return;
		}
		const x = Number(data.x);
		const y = Number(data.y);
		if (!Number.isFinite(x) || !Number.isFinite(y)) return;
		const rect = frame.getBoundingClientRect();
		cursorDown = Boolean(data.down);
		positionOverlay(rect.left + x, rect.top + y, true);
	});
}

export function applyCustomCursor() {
	if (typeof document === "undefined") return;
	cursorEnabled = Boolean(demoSettingsStore.customCursor);
	ensureOverlay();
	ensureOverlayStyle();
	if (!parentBound) {
		bindParentPointer();
		parentBound = true;
	}
	if (!cursorEnabled) {
		removeHideStyle(document);
		hideOverlay();
	}
	document.querySelectorAll("iframe").forEach((frame) => {
		try {
			applyCustomCursorToFrame(frame as HTMLIFrameElement);
		} catch {}
	});
}

export function applyCustomCursorToFrame(frame: HTMLIFrameElement) {
	if (frame.src.startsWith("data:")) return;
	let doc: Document | null = null;
	try {
		doc = frame.contentDocument;
	} catch {
		return;
	}
	if (!doc?.head) return;
	if (!cursorEnabled) {
		removeHideStyle(doc);
		return;
	}
	attachFramePointer(frame, doc);
}
