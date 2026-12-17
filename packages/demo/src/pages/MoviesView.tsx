import { css, type Component } from "dreamland/core";

const LOCAL_MOVIES_URL = "./local-movies.json";
const PAGE_SIZE = 48;

type MovieEntry = {
	id: string;
	title: string;
	genre: string;
	tags: string;
	year: string;
	duration: string;
	description: string;
	url: string;
	poster: string;
};

type RawMovie = {
	id?: string | number;
	title?: string;
	name?: string;
	genre?: string;
	category?: string;
	tags?: string | string[];
	year?: string | number;
	duration?: string;
	description?: string;
	url?: string;
	video?: string;
	src?: string;
	poster?: string;
	thumb?: string;
	image?: string;
};

function normalizeMovies(raw: unknown): MovieEntry[] {
	if (!Array.isArray(raw)) return [];
	const seen = new Set<string>();
	const movies: MovieEntry[] = [];
	for (const item of raw) {
		const entry = item as RawMovie;
		const title = String(entry?.title ?? entry?.name ?? "").trim();
		const url = String(entry?.url ?? entry?.video ?? entry?.src ?? "").trim();
		if (!title || !url || /^(?:javascript|data|vbscript):/i.test(url)) continue;
		const id = String(entry?.id ?? url);
		if (seen.has(id)) continue;
		seen.add(id);
		const tags = Array.isArray(entry?.tags)
			? entry.tags.join(", ")
			: String(entry?.tags ?? "");
		movies.push({
			id,
			title,
			genre:
				String(entry?.genre ?? entry?.category ?? "Other").trim() || "Other",
			tags: tags.trim(),
			year: String(entry?.year ?? "").trim(),
			duration: String(entry?.duration ?? "").trim(),
			description: String(entry?.description ?? "").trim(),
			url,
			poster: String(
				entry?.poster ?? entry?.thumb ?? entry?.image ?? "",
			).trim(),
		});
	}
	return movies;
}

async function fetchLocalMovies() {
	const response = await fetch(`${LOCAL_MOVIES_URL}?t=${Date.now()}`, {
		cache: "no-store",
	});
	if (!response.ok) {
		throw new Error(`Movie list returned ${response.status}`);
	}
	return normalizeMovies(await response.json());
}

function getGenres(movies: MovieEntry[]) {
	const counts = new Map<string, number>();
	for (const movie of movies) {
		counts.set(movie.genre, (counts.get(movie.genre) ?? 0) + 1);
	}
	return [
		"All",
		...Array.from(counts.keys()).sort(
			(a, b) =>
				(counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b),
		),
	];
}

function filterMovies(movies: MovieEntry[], query: string, genre: string) {
	const q = query.trim().toLowerCase();
	return movies.filter((movie) => {
		if (genre !== "All" && movie.genre !== genre) return false;
		if (!q) return true;
		return (
			movie.title.toLowerCase().includes(q) ||
			movie.genre.toLowerCase().includes(q) ||
			movie.tags.toLowerCase().includes(q) ||
			movie.year.toLowerCase().includes(q) ||
			movie.description.toLowerCase().includes(q)
		);
	});
}

function resolveAssetUrl(value: string) {
	if (!value) return "";
	try {
		return new URL(value, location.href).href;
	} catch {
		return value;
	}
}

const MoviesView: Component<
	{
		active?: boolean;
	},
	{},
	{
		movies: MovieEntry[];
		loading: boolean;
		loaded: boolean;
		error: string;
		searchQuery: string;
		genre: string;
		visibleCount: number;
		selectedMovie: MovieEntry | null;
		videoError: string;
	}
> = function (cx) {
	this.movies ??= [];
	this.loading ??= false;
	this.loaded ??= false;
	this.error ??= "";
	this.searchQuery ??= "";
	this.genre ??= "All";
	this.visibleCount ??= PAGE_SIZE;
	this.selectedMovie ??= null;
	this.videoError ??= "";

	const loadMovies = async () => {
		if (this.loading) return;
		this.loading = this.movies.length === 0;
		this.error = "";
		try {
			const movies = await fetchLocalMovies();
			this.movies = movies;
			this.loaded = true;
			this.loading = false;
		} catch {
			this.loading = false;
			if (!this.movies.length) {
				this.error =
					"Could not load the movie library. Check your connection and try again.";
			}
		}
	};

	cx.mount = () => {
		use(this.active ?? false).listen((active) => {
			if (active) {
				if (!this.loaded && !this.loading) loadMovies();
			} else {
				this.selectedMovie = null;
				this.videoError = "";
			}
		});
	};

	const clearFilters = () => {
		this.searchQuery = "";
		this.genre = "All";
		this.visibleCount = PAGE_SIZE;
	};

	const openMovie = (movie: MovieEntry) => {
		this.videoError = "";
		this.selectedMovie = movie;
	};

	const closeMovie = () => {
		this.videoError = "";
		this.selectedMovie = null;
	};

	return (
		<div class="movies-view">
			<div class="movies-library">
				<div class="movies-toolbar">
					<div class="movies-heading">
						<div class="movies-heading-copy">
							<h1>Movies</h1>
							<p>
								Pick a movie and watch it right here. Search your library or
								browse by genre.
							</p>
						</div>
						<span class="movies-count">
							{use(this.movies).map(
								(movies) =>
									`${movies.length.toLocaleString()} ${
										movies.length === 1 ? "movie" : "movies"
									}`,
							)}
						</span>
					</div>
					<div class="movies-search-shell">
						<span class="material-symbols-outlined">search</span>
						<input
							class="movies-search-input"
							type="search"
							placeholder="Search movies..."
							aria-label="Search movies"
							spellcheck={false}
							value={use(this.searchQuery)}
							on:input={(e: InputEvent) => {
								this.searchQuery = (e.target as HTMLInputElement).value;
								this.visibleCount = PAGE_SIZE;
							}}
						/>
					</div>
					{use(this.movies, this.genre).map(([movies, selected]) => (
						<div class="movies-genres">
							{getGenres(movies).map((genre) => (
								<button
									type="button"
									class={`movies-genre ${genre === selected ? "active" : ""}`}
									on:click={() => {
										this.genre = genre;
										this.visibleCount = PAGE_SIZE;
									}}
								>
									{genre}
								</button>
							))}
						</div>
					))}
				</div>

				<div class="movies-results-scroll">
					{use(
						this.movies,
						this.loading,
						this.error,
						this.searchQuery,
						this.genre,
						this.visibleCount,
					).map(([movies, loading, error, query, genre, limit]) => {
						if (loading && !movies.length) {
							return (
								<div class="movies-loading">
									<div class="movies-loading-head">
										<span class="movies-loading-orb"></span>
										<span>Loading the movie library...</span>
									</div>
									<div class="movies-skeleton-grid">
										{Array.from({ length: 8 }).map(() => (
											<div class="movie-skeleton">
												<div class="movie-skeleton-thumb"></div>
												<div class="movie-skeleton-line"></div>
											</div>
										))}
									</div>
								</div>
							);
						}
						if (error && !movies.length) {
							return (
								<div class="movies-empty">
									<span class="movies-empty-title">
										The movie library did not load
									</span>
									<p>{error}</p>
									<button type="button" on:click={loadMovies}>
										Try again
									</button>
								</div>
							);
						}
						if (!movies.length) {
							return (
								<div class="movies-empty">
									<span class="movies-empty-title">No movies yet</span>
									<p>
										Add video files to <code>movies/</code> and list them in{" "}
										<code>local-movies.json</code>.
									</p>
								</div>
							);
						}
						const filtered = filterMovies(movies, query, genre);
						if (!filtered.length) {
							return (
								<div class="movies-empty">
									<span class="movies-empty-title">No movies found</span>
									<p>
										{query.trim()
											? `No movies match "${query.trim()}".`
											: "No movies are available in this genre."}
									</p>
									<button type="button" on:click={clearFilters}>
										Clear filters
									</button>
								</div>
							);
						}
						const visible = filtered.slice(0, limit);
						return (
							<div class="movies-results">
								<div class="movies-results-meta">
									<span>
										Showing {visible.length.toLocaleString()} of{" "}
										{filtered.length.toLocaleString()}{" "}
										{filtered.length === 1 ? "movie" : "movies"}
									</span>
								</div>
								<div class="movies-grid">
									{visible.map((movie) => (
										<button
											type="button"
											class="movie-card"
											title={movie.title}
											on:click={() => openMovie(movie)}
										>
											<span class="movie-thumb">
												<span class="movie-thumb-fallback" aria-hidden="true">
													{movie.title}
												</span>
												{movie.poster ? (
													<img
														src={resolveAssetUrl(movie.poster)}
														alt=""
														loading="lazy"
														decoding="async"
														on:error={(e: Event) => {
															(e.target as HTMLImageElement).style.opacity =
																"0";
														}}
													/>
												) : null}
												<span class="movie-play">
													<span class="material-symbols-outlined">
														play_arrow
													</span>
													Play
												</span>
											</span>
											<span class="movie-info">
												<span class="movie-name">{movie.title}</span>
												<span class="movie-meta">
													<span class="movie-genre-tag">{movie.genre}</span>
													{movie.year ? (
														<span class="movie-detail">{movie.year}</span>
													) : null}
													{movie.duration ? (
														<span class="movie-detail">{movie.duration}</span>
													) : null}
												</span>
											</span>
										</button>
									))}
								</div>
								{limit < filtered.length ? (
									<div class="movies-more">
										<button
											type="button"
											class="movies-more-button"
											on:click={() => {
												this.visibleCount += PAGE_SIZE;
											}}
										>
											Load more movies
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
									<div class="movies-more movies-more-done">
										You reached the end of this view.
									</div>
								)}
							</div>
						);
					})}
				</div>
			</div>

			{use(this.selectedMovie).map((movie) => {
				if (!movie) return null;
				return (
					<div class="movies-player">
						<div class="movies-player-bar">
							<button type="button" class="movies-back" on:click={closeMovie}>
								<span class="material-symbols-outlined">arrow_back</span>
								Library
							</button>
							<div class="movies-player-title">
								<strong>{movie.title}</strong>
								<span>
									{[movie.genre, movie.year].filter(Boolean).join(" · ")}
								</span>
							</div>
							<div class="movies-player-spacer"></div>
						</div>
						<div class="movies-stage">
							<video
								class="movies-video"
								controls
								playsinline
								preload="metadata"
								poster={
									movie.poster ? resolveAssetUrl(movie.poster) : undefined
								}
								src={resolveAssetUrl(movie.url)}
								on:error={() => {
									this.videoError =
										"This movie could not load. Check the file path or link, and use MP4, WebM, or OGG.";
								}}
								on:loadeddata={() => {
									this.videoError = "";
								}}
							></video>
							{use(this.videoError).map((videoError) =>
								videoError ? (
									<div class="movies-video-error">
										<strong>{movie.title} did not play</strong>
										<span>{videoError}</span>
									</div>
								) : null,
							)}
						</div>
					</div>
				);
			})}
		</div>
	);
};

MoviesView.style = css`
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
	.movies-library {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}
	.movies-toolbar {
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 20px 24px 14px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
		min-width: 0;
	}
	.movies-heading {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 16px;
	}
	.movies-heading-copy h1 {
		margin: 0 0 4px;
		font-size: 1.55rem;
		font-weight: 600;
		letter-spacing: -0.045em;
	}
	.movies-heading-copy p {
		margin: 0;
		color: #8c8c8c;
		font-size: 0.84rem;
		line-height: 1.45;
	}
	.movies-count {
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
	.movies-search-shell {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 14px;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 999px;
		background: #0a0a0a;
		min-width: 0;
	}
	.movies-search-shell .material-symbols-outlined {
		flex: none;
		color: #737373;
		font-size: 17px;
	}
	.movies-search-input {
		flex: 1;
		min-width: 0;
		padding: 0.72em 0;
		border: 0;
		outline: 0;
		background: transparent;
		color: #ffffff;
		font: inherit;
		font-size: 0.86rem;
	}
	.movies-search-input::placeholder {
		color: #666666;
	}
	.movies-genres {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		padding-bottom: 2px;
		scrollbar-width: thin;
		scrollbar-color: #333 transparent;
	}
	.movies-genre {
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
	.movies-genre:hover {
		border-color: rgba(255, 255, 255, 0.28);
		color: #ffffff;
	}
	.movies-genre.active {
		border-color: #ffffff;
		background: #ffffff;
		color: #000000;
	}
	.movies-results-scroll {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		padding: 16px 24px 28px;
		scrollbar-width: thin;
		scrollbar-color: #2b2b2b transparent;
	}
	.movies-results-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-bottom: 12px;
		color: #737373;
		font-size: 0.76rem;
	}
	.movies-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
		gap: 16px;
	}
	.movie-card {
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
	.movie-thumb {
		position: relative;
		display: block;
		aspect-ratio: 16 / 9;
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
	.movie-thumb-fallback {
		position: absolute;
		inset: 0;
		z-index: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 14px;
		overflow: hidden;
		color: #d4d4d4;
		font-size: 0.86rem;
		font-weight: 600;
		line-height: 1.3;
		text-align: center;
		word-break: break-word;
		pointer-events: none;
	}
	.movie-thumb img {
		display: block;
		position: relative;
		z-index: 1;
		width: 100%;
		height: 100%;
		object-fit: cover;
		opacity: 1;
		transition:
			transform 260ms ease,
			opacity 160ms ease;
	}
	.movie-play {
		position: absolute;
		left: 50%;
		top: 50%;
		z-index: 2;
		display: inline-flex;
		align-items: center;
		gap: 4px;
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
	.movie-play .material-symbols-outlined {
		font-size: 14px;
	}
	.movie-card:hover .movie-thumb {
		border-color: rgba(217, 119, 87, 0.65);
		transform: translateY(-2px);
		box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45);
	}
	.movie-card:hover .movie-thumb img {
		transform: scale(1.045);
	}
	.movie-card:hover .movie-play,
	.movie-card:focus-visible .movie-play {
		opacity: 1;
		transform: translate(-50%, -50%) scale(1);
	}
	.movie-info {
		display: flex;
		flex-direction: column;
		gap: 4px;
		min-width: 0;
		padding: 0 2px;
	}
	.movie-name {
		display: -webkit-box;
		overflow: hidden;
		color: #f0f0f0;
		font-size: 0.86rem;
		font-weight: 600;
		line-height: 1.3;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
	}
	.movie-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		color: #737373;
		font-size: 0.7rem;
		font-weight: 500;
	}
	.movie-genre-tag {
		color: #b0b0b0;
	}
	.movie-more {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
		padding: 22px 0 4px;
		color: #737373;
		font-size: 0.76rem;
	}
	.movies-more-button {
		padding: 0.62em 1.1em;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 999px;
		background: #0a0a0a;
		color: #ffffff;
		font: inherit;
		font-size: 0.76rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			border-color 150ms ease,
			background-color 150ms ease;
	}
	.movies-more-button:hover {
		border-color: rgba(217, 119, 87, 0.65);
		background: #141414;
	}
	.movies-more-done {
		color: #5c5c5c;
	}
	.movies-empty {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		min-height: 260px;
		padding: 32px;
		border: 1px dashed rgba(255, 255, 255, 0.12);
		border-radius: 18px;
		text-align: center;
		color: #8a8a8a;
	}
	.movies-empty-title {
		color: #ffffff;
		font-size: 1rem;
		font-weight: 600;
	}
	.movies-empty p {
		margin: 0;
		max-width: 480px;
		font-size: 0.82rem;
		line-height: 1.5;
	}
	.movies-empty code {
		padding: 0.12em 0.36em;
		border: 1px solid rgba(255, 255, 255, 0.1);
		border-radius: 6px;
		background: #111111;
		color: #d4d4d4;
		font-size: 0.78rem;
	}
	.movies-empty button {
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
	.movies-empty button:hover {
		border-color: rgba(217, 119, 87, 0.65);
		background: #141414;
	}
	.movies-loading {
		padding: 8px 0;
	}
	.movies-loading-head {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 18px;
		color: #a3a3a3;
		font-size: 0.84rem;
	}
	.movies-loading-orb {
		width: 18px;
		height: 18px;
		border: 2px solid rgba(255, 255, 255, 0.15);
		border-top-color: #d97757;
		border-radius: 50%;
		animation: movies-spin 0.8s linear infinite;
	}
	.movies-skeleton-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
		gap: 16px;
	}
	.movie-skeleton {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	.movie-skeleton-thumb {
		aspect-ratio: 16 / 9;
		border-radius: 14px;
		background: #101010;
		border: 1px solid rgba(255, 255, 255, 0.05);
		animation: movies-pulse 1.4s ease-in-out infinite;
	}
	.movie-skeleton-line {
		height: 12px;
		width: 68%;
		border-radius: 999px;
		background: #101010;
		animation: movies-pulse 1.4s ease-in-out infinite;
	}
	@keyframes movies-spin {
		to {
			transform: rotate(360deg);
		}
	}
	@keyframes movies-pulse {
		0%,
		100% {
			opacity: 0.55;
		}
		50% {
			opacity: 1;
		}
	}
	.movies-player {
		position: absolute;
		inset: 0;
		z-index: 5;
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
		background: #000000;
	}
	.movies-player-bar {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 12px 18px;
		border-bottom: 1px solid rgba(255, 255, 255, 0.08);
		background: #000000;
	}
	.movies-back {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 0.5em 0.9em;
		border: 1px solid rgba(255, 255, 255, 0.12);
		border-radius: 999px;
		background: #0a0a0a;
		color: #ffffff;
		font: inherit;
		font-size: 0.78rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			border-color 150ms ease,
			background-color 150ms ease;
	}
	.movies-back:hover {
		border-color: rgba(217, 119, 87, 0.65);
		background: #141414;
	}
	.movies-back .material-symbols-outlined {
		font-size: 16px;
	}
	.movies-player-title {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.movies-player-title strong {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 0.9rem;
		font-weight: 600;
	}
	.movies-player-title span {
		color: #8a8a8a;
		font-size: 0.72rem;
	}
	.movies-player-spacer {
		flex: 1;
	}
	.movies-stage {
		position: relative;
		flex: 1;
		min-height: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: #000000;
	}
	.movies-video {
		display: block;
		width: 100%;
		height: 100%;
		max-width: 100%;
		max-height: 100%;
		background: #000000;
		outline: none;
	}
	.movies-video-error {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 10px;
		padding: 24px;
		background: rgba(0, 0, 0, 0.88);
		color: #a3a3a3;
		font-size: 0.84rem;
		text-align: center;
		pointer-events: none;
	}
	.movies-video-error strong {
		color: #ffffff;
		font-size: 1rem;
		font-weight: 600;
	}
	@media (max-width: 560px) {
		.movies-toolbar {
			padding: 16px 16px 12px;
		}
		.movies-results-scroll {
			padding: 14px 16px 22px;
		}
		.movies-heading {
			align-items: flex-start;
		}
		.movies-heading-copy p {
			display: none;
		}
		.movies-grid,
		.movies-skeleton-grid {
			grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		}
		.movies-player-bar {
			padding: 10px 12px;
			gap: 10px;
		}
	}
`;

export default MoviesView;
