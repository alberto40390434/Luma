import { ManagedPlugin } from "@mercuryworkshop/scramjet-controller";
import type { Frame } from "@mercuryworkshop/scramjet-controller";

/**
 * Keeps links that ask for a new browser tab inside the current proxy tab.
 * Handles both `<a target="_blank">` clicks and `window.open` calls.
 */
export class SameTabPlugin extends ManagedPlugin {
	constructor(private onNavigate: (url: string) => void) {
		super("luma-same-tab", []);
	}

	install(frame: Frame): void {
		this.tap(frame.hooks.init.post, (context) => {
			const client = context.client as any;
			const pageWindow = context.window;
			const baseUrl = () => context.client.url.href;
			const resolveHttpUrl = (value: string) => {
				try {
					const url = new URL(value, baseUrl());
					if (url.protocol !== "http:" && url.protocol !== "https:") {
						return null;
					}
					return url.href;
				} catch {
					return null;
				}
			};

			const followLink = (value: string) => {
				const url = resolveHttpUrl(value);
				if (url) this.onNavigate(url);
			};

			// Redirect window.open popups to the current tab.
			client.Proxy("window.open", {
				apply(ctx: any) {
					const raw = ctx.args[0];
					if (raw !== undefined && raw !== null) {
						followLink(String(raw));
					}
					ctx.return(null);
				},
			});

			const findAnchor = (event: Event) => {
				const path =
					typeof event.composedPath === "function" ? event.composedPath() : [];
				for (const node of path) {
					const element = node as HTMLAnchorElement;
					if (element?.tagName === "A" && element.hasAttribute?.("href")) {
						return element;
					}
				}
				const target = event.target as Element | null;
				return target?.closest?.("a[href]") as HTMLAnchorElement | null;
			};

			const shouldFollow = (anchor: HTMLAnchorElement) => {
				if ((anchor.target || "").trim().toLowerCase() !== "_blank") {
					return false;
				}
				if (anchor.hasAttribute("download")) return false;
				const rawHref = (anchor.getAttribute("href") || "").trim();
				if (
					!rawHref ||
					rawHref.startsWith("#") ||
					/^javascript:/i.test(rawHref)
				) {
					return false;
				}
				return !!resolveHttpUrl(anchor.href);
			};

			const interceptClick = (event: MouseEvent, expectedButton: number) => {
				if (event.defaultPrevented || event.button !== expectedButton) return;
				const anchor = findAnchor(event);
				if (!anchor || !shouldFollow(anchor)) return;

				event.preventDefault();
				event.stopImmediatePropagation();
				followLink(anchor.href);
			};

			pageWindow.addEventListener(
				"click",
				(event: MouseEvent) => interceptClick(event, 0),
				true,
			);
			pageWindow.addEventListener(
				"auxclick",
				(event: MouseEvent) => interceptClick(event, 1),
				true,
			);
		});
	}
}
