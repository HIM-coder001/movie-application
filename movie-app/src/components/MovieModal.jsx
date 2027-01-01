import { useEffect, useRef, useState } from "react";

const API_BASE_URL = "https://api.themoviedb.org/3";
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const API_OPTIONS = {
  method: "GET",
  headers: {
    accept: "application/json",
    Authorization: `Bearer ${API_KEY}`,
  },
};

const PROVIDER_CATEGORIES = [
  ["flatrate", "Stream"],
  ["free", "Free"],
  ["ads", "With ads"],
  ["rent", "Rent"],
  ["buy", "Buy"],
];

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), iframe, select, textarea, input, [tabindex]:not([tabindex="-1"])';

const formatRuntime = (minutes) => {
  if (!minutes) return null;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
};

const MovieModal = ({
  movie,
  onClose,
  isBookmarked,
  onToggleBookmark,
  region,
  onRegionChange,
  regions,
}) => {
  const [trailerKey, setTrailerKey] = useState(null);
  const [details, setDetails] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(true);
  const [isTrailerPlaying, setIsTrailerPlaying] = useState(false);
  const [watchProviders, setWatchProviders] = useState(null);
  const [isLoadingProviders, setIsLoadingProviders] = useState(true);
  const [providerError, setProviderError] = useState(false);

  const dialogRef = useRef(null);

  useEffect(() => {
    const handleKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  // Initial focus, focus trap, scroll lock, and focus restore
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const { overflow } = document.body.style;
    const rootOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    dialogRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
      );
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (
        e.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === dialogRef.current)
      ) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = overflow;
      document.documentElement.style.overflow = rootOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchDetails = async () => {
      setIsLoadingDetails(true);
      try {
        const [detailsRes, videosRes] = await Promise.all([
          fetch(`${API_BASE_URL}/movie/${movie.id}`, {
            ...API_OPTIONS,
            signal: controller.signal,
          }),
          fetch(`${API_BASE_URL}/movie/${movie.id}/videos`, {
            ...API_OPTIONS,
            signal: controller.signal,
          }),
        ]);
        if (!detailsRes.ok || !videosRes.ok) {
          throw new Error("Failed to fetch movie details");
        }
        const [detailsData, videosData] = await Promise.all([
          detailsRes.json(),
          videosRes.json(),
        ]);

        setDetails(detailsData);

        // Prefer official trailers on YouTube
        const trailer = videosData.results?.find(
          (v) =>
            v.site === "YouTube" &&
            (v.type === "Trailer" || v.type === "Teaser")
        );
        setTrailerKey(trailer?.key || null);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Error fetching movie details:", err);
        }
      } finally {
        if (!controller.signal.aborted) setIsLoadingDetails(false);
      }
    };

    const fetchWatchProviders = async () => {
      setIsLoadingProviders(true);
      setWatchProviders(null);
      setProviderError(false);
      try {
        const res = await fetch(
          `${API_BASE_URL}/movie/${movie.id}/watch/providers`,
          { ...API_OPTIONS, signal: controller.signal }
        );
        if (!res.ok) throw new Error("Failed to fetch watch providers");
        const data = await res.json();
        setWatchProviders(data.results ?? {});
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Error fetching watch providers:", err);
          setProviderError(true);
        }
      } finally {
        if (!controller.signal.aborted) setIsLoadingProviders(false);
      }
    };

    fetchDetails();
    fetchWatchProviders();
    return () => controller.abort();
  }, [movie.id]);

  const titleId = "movie-modal-title";
  const backdropUrl = movie.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`
    : null;

  const regionOptions = [...regions];
  if (!regionOptions.some((option) => option.iso_3166_1 === region)) {
    regionOptions.push({ iso_3166_1: region, english_name: region });
  }
  regionOptions.sort((a, b) => a.english_name.localeCompare(b.english_name));

  const providerInfo = watchProviders?.[region];
  const hasProviders = PROVIDER_CATEGORIES.some(
    ([category]) => providerInfo?.[category]?.length
  );
  const isPlaying = Boolean(trailerKey && isTrailerPlaying);

  const metaParts = [
    movie.release_date?.split("-")[0],
    formatRuntime(details?.runtime),
    details?.genres?.map((genre) => genre.name).join(", "),
  ].filter(Boolean);

  return (
    /* Backdrop overlay */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4"
      onClick={onClose}
    >
      {/* Dialog panel — stop click propagation so inner clicks don't close */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative hide-scrollbar max-h-[90vh] w-full overflow-y-auto rounded-xl bg-surface shadow-lg outline-none ${
          isPlaying ? "max-w-5xl" : "max-w-4xl"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 flex size-9 items-center justify-center rounded-full border border-line bg-surface/90 text-ink transition hover:bg-surface"
          aria-label="Close"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>

        {isLoadingDetails ? (
          <div role="status">
            <span className="sr-only">Loading movie details</span>
            <div
              className="grid gap-6 p-4 sm:p-6 md:grid-cols-2 md:gap-8"
              aria-hidden="true"
            >
              <div className="aspect-video w-full animate-pulse rounded-lg bg-surface-muted motion-reduce:animate-none" />
              <div className="flex animate-pulse flex-col gap-3 motion-reduce:animate-none">
                <div className="h-6 w-3/4 rounded-md bg-surface-muted" />
                <div className="h-4 w-1/2 rounded-md bg-surface-muted" />
                <div className="mt-2 flex flex-col gap-2">
                  <div className="h-3.5 w-full rounded-md bg-surface-muted" />
                  <div className="h-3.5 w-full rounded-md bg-surface-muted" />
                  <div className="h-3.5 w-2/3 rounded-md bg-surface-muted" />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div
              className={
                isPlaying
                  ? "flex flex-col"
                  : "flex flex-col gap-6 p-4 sm:p-6 md:grid md:grid-cols-2 md:gap-8"
              }
            >
              {/* Trailer / backdrop — pinned to the top while details scroll on phones */}
              <div
                className={`relative aspect-video w-full overflow-hidden bg-surface-muted max-sm:sticky max-sm:top-0 max-sm:z-10 ${
                  isPlaying
                    ? ""
                    : "rounded-lg max-sm:-mx-4 max-sm:-mt-4 max-sm:rounded-none max-sm:border-b max-sm:border-line"
                }`}
              >
                {isPlaying ? (
                  <iframe
                    className="size-full"
                    src={`https://www.youtube.com/embed/${trailerKey}?rel=0`}
                    title={`${movie.title} trailer`}
                    allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                  />
                ) : (
                  <>
                    {backdropUrl ? (
                      <img
                        src={backdropUrl}
                        alt=""
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center text-sm text-ink-secondary">
                        No trailer available
                      </div>
                    )}
                    {trailerKey && (
                      <button
                        type="button"
                        onClick={() => setIsTrailerPlaying(true)}
                        aria-label={`Play trailer for ${movie.title}`}
                        className="absolute inset-0 flex items-center justify-center bg-zinc-950/20 transition hover:bg-zinc-950/30"
                      >
                        <span className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink">
                          <svg
                            viewBox="0 0 24 24"
                            className="size-3.5 fill-current"
                            aria-hidden="true"
                          >
                            <path d="M8 5.5v13L19 12 8 5.5Z" />
                          </svg>
                          Play trailer
                        </span>
                      </button>
                    )}
                  </>
                )}
              </div>

              {/* Info */}
              <div
                className={`flex flex-col gap-5 ${
                  isPlaying
                    ? "p-4 sm:p-6 md:grid md:grid-cols-2 md:items-start md:gap-8"
                    : ""
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <h2
                      id={titleId}
                      className="text-left text-xl font-semibold text-ink sm:text-2xl"
                    >
                      {movie.title}
                    </h2>
                    <span className="flex shrink-0 items-center gap-1">
                      <img src="/star.svg" alt="" className="size-4" />
                      <span className="text-base font-semibold text-ink tabular-nums">
                        <span className="sr-only">Rating: </span>
                        {movie.vote_average
                          ? movie.vote_average.toFixed(1)
                          : "N/A"}
                      </span>
                    </span>
                  </div>

                  {metaParts.length > 0 && (
                    <p className="mt-2 text-sm text-ink-secondary tabular-nums">
                      {metaParts.join(" · ")}
                    </p>
                  )}

                  {movie.overview && (
                    <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
                      {movie.overview}
                    </p>
                  )}
                </div>

                {/* Regional streaming availability */}
                <section className="flex flex-col gap-3 border-t border-line pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-ink">
                      Where to Watch
                    </h3>
                    <label className="flex items-center gap-2 text-[13px] text-ink-secondary">
                      Region
                      <select
                        value={region}
                        onChange={(event) => onRegionChange(event.target.value)}
                        className="cursor-pointer rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[13px] text-ink"
                      >
                        {regionOptions.map((option) => (
                          <option
                            key={option.iso_3166_1}
                            value={option.iso_3166_1}
                            className="bg-surface"
                          >
                            {option.english_name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {isLoadingProviders ? (
                    <div
                      className="flex animate-pulse gap-2 motion-reduce:animate-none"
                      aria-hidden="true"
                    >
                      <div className="h-9 w-28 rounded-lg bg-surface-muted" />
                      <div className="h-9 w-24 rounded-lg bg-surface-muted" />
                    </div>
                  ) : providerError ? (
                    <p className="text-sm text-danger">
                      Couldn&apos;t load streaming availability. Please try
                      again later.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {!hasProviders && (
                        <p className="text-sm text-ink-secondary">
                          No streaming or rental options found for this region.
                        </p>
                      )}
                      {PROVIDER_CATEGORIES.map(([category, label]) => {
                        const providers = providerInfo?.[category];
                        if (!providers?.length) return null;

                        return (
                          <div key={category}>
                            <h4 className="mb-2 text-xs font-medium text-ink-secondary">
                              {label}
                            </h4>
                            <ul className="flex flex-wrap gap-2">
                              {providers.map((provider) => (
                                <li
                                  key={`${category}-${provider.provider_id}`}
                                  className="flex items-center gap-2 rounded-lg border border-line bg-surface py-1.5 pr-3 pl-1.5 text-[13px] font-medium text-ink"
                                >
                                  {provider.logo_path && (
                                    <img
                                      src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`}
                                      alt=""
                                      className="size-6 rounded-md object-cover"
                                    />
                                  )}
                                  {provider.provider_name}
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                      {providerInfo?.link && (
                        <a
                          href={providerInfo.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface-muted"
                        >
                          See viewing options
                          <svg
                            viewBox="0 0 24 24"
                            className="size-3.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M7 17 17 7M8 7h9v9" />
                          </svg>
                        </a>
                      )}
                    </div>
                  )}
                </section>
              </div>
            </div>

            {/* Footer actions */}
            <footer className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-line bg-surface px-4 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => onToggleBookmark(movie)}
                aria-pressed={isBookmarked}
                className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition ${
                  isBookmarked
                    ? "border border-line bg-surface text-ink hover:bg-surface-muted"
                    : "bg-primary text-white hover:bg-primary-hover"
                }`}
              >
                {isBookmarked ? "Saved to Watchlist" : "Save to Watchlist"}
              </button>
              <a
                href={`https://www.themoviedb.org/movie/${movie.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex items-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-ink-secondary transition hover:text-ink"
              >
                View on TMDB
                <svg
                  viewBox="0 0 24 24"
                  className="size-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M7 17 17 7M8 7h9v9" />
                </svg>
              </a>
            </footer>
          </>
        )}
      </div>
    </div>
  );
};

export default MovieModal;
