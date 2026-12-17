import { css, type Component } from "dreamland/core";
const LoadInterstitial: Component<{
	status: string;
}> = function () {
	return (
		<dialog class="luma-loader">
			<div class="loader-mark" aria-hidden="true">
				<svg viewBox="0 0 64 64" fill="none">
					<path
						d="M22 6 L46 18 V40 L22 28 Z"
						fill="currentColor"
						opacity="0.62"
					/>
					<path
						d="M22 30 L46 42 L32 58 L8 46 Z"
						fill="currentColor"
						opacity="0.62"
					/>
				</svg>
			</div>
			<h1>Luma Worker</h1>
			<p>{use(this.status)}</p>
			<div class="loader-bar" aria-hidden="true">
				<span></span>
			</div>
		</dialog>
	);
};

LoadInterstitial.style = css`
	:scope {
		position: fixed;
		inset: 0;
		margin: auto;
		width: min(400px, calc(100vw - 32px));
		height: auto;
		padding: 2.1em 2em 1.9em;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 24px;
		background: #0a0a0a;
		color: #ffffff;
		text-align: center;
		font-family:
			"Manrope",
			system-ui,
			-apple-system,
			"Segoe UI",
			sans-serif;
		box-shadow:
			0 30px 90px rgba(0, 0, 0, 0.7),
			inset 0 1px 0 rgba(255, 255, 255, 0.04);
		overflow: hidden;
	}
	:scope[open] {
		animation: luma-loader-in 0.35s ease both;
	}
	:modal::backdrop {
		background: rgba(0, 0, 0, 0.76);
		-webkit-backdrop-filter: blur(10px);
		backdrop-filter: blur(10px);
	}
	.loader-mark {
		position: relative;
		display: grid;
		place-items: center;
		width: 58px;
		height: 58px;
		margin: 0.35em auto 1.3em;
	}
	.loader-mark::before {
		content: "";
		position: absolute;
		inset: -7px;
		border-radius: 50%;
		border: 2px solid rgba(255, 255, 255, 0.1);
		border-top-color: #d97757;
		border-right-color: rgba(217, 119, 87, 0.35);
		animation: luma-orbit 1.15s linear infinite;
	}
	.loader-mark::after {
		content: "";
		position: absolute;
		inset: -20px;
		border-radius: 50%;
		background: radial-gradient(
			circle,
			rgba(217, 119, 87, 0.24),
			transparent 68%
		);
		animation: luma-glow 1.9s ease-in-out infinite;
	}
	.loader-mark svg {
		position: relative;
		width: 38px;
		height: 38px;
		color: #ffffff;
		filter: drop-shadow(0 0 14px rgba(255, 255, 255, 0.25));
		animation: luma-float 2.2s ease-in-out infinite;
	}
	h1 {
		margin: 0;
		font-size: 1.4rem;
		font-weight: 700;
		letter-spacing: -0.04em;
		line-height: 1.2;
	}
	p {
		margin: 0.65em 0 0;
		min-height: 1.4em;
		color: #8c8c8c;
		font-size: 0.82rem;
		line-height: 1.4;
	}
	.loader-bar {
		width: 72%;
		height: 3px;
		margin: 1.5em auto 0;
		overflow: hidden;
		border-radius: 999px;
		background: rgba(255, 255, 255, 0.08);
	}
	.loader-bar span {
		display: block;
		width: 32%;
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(90deg, transparent, #d97757, #ffffff);
		animation: luma-progress 1.35s ease-in-out infinite;
	}
	@keyframes luma-loader-in {
		from {
			opacity: 0;
			transform: translateY(10px) scale(0.97);
		}
		to {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}
	@keyframes luma-orbit {
		to {
			transform: rotate(360deg);
		}
	}
	@keyframes luma-glow {
		0%,
		100% {
			opacity: 0.45;
			transform: scale(0.85);
		}
		50% {
			opacity: 1;
			transform: scale(1.12);
		}
	}
	@keyframes luma-float {
		0%,
		100% {
			transform: translateY(0) rotate(0deg);
		}
		50% {
			transform: translateY(-3px) rotate(-4deg);
		}
	}
	@keyframes luma-progress {
		0% {
			transform: translateX(-110%);
		}
		100% {
			transform: translateX(320%);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		:scope[open],
		.loader-mark::before,
		.loader-mark::after,
		.loader-mark svg,
		.loader-bar span {
			animation: none;
		}
	}
`;

export default LoadInterstitial;
