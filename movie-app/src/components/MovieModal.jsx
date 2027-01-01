import { useEffect, useState } from "react";

const API_BASE_URL = "https://api.themoviedb.org/3";
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const API_OPTIONS = {
  method: "GET",
  headers: {
    accept: "application/json",
    Authorization: `Bearer ${API_KEY}`,
  },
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
  const [loading, setLoading] = useState(true);
  const [watchProviders, setWatchProviders] = useState(null);
  const [isLoadingProviders, setIsLoadingProviders] = useState(true);
  const [providerError, setProviderError] = useState(false);

  useEffect(() => {
    const handleKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  useEffect(() => {
    const controller = new AbortController();

    const fetchDetails = async () => {
      setLoading(true);
      try {
        // Fetch movie details + videos in one call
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
        if (!controller.signal.aborted) setLoading(false);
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

  const backdropUrl = movie.backdrop_path
    ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`
    : null;
  const regionOptions = [...regions];
  if (!regionOptions.some((option) => option.iso_3166_1 === region)) {
    regionOptions.push({ iso_3166_1: region, english_name: region });
  }
  regionOptions.sort((a, b) => a.english_name.localeCompare(b.english_name));
  const providerInfo = watchProviders?.[region];
  const providerCategories = [
    ["flatrate", "Stream"],
    ["free", "Free"],
    ["ads", "With ads"],
    ["rent", "Rent"],
    ["buy", "Buy"],
  ];
  const hasProviders = providerCategories.some(
    ([category]) => providerInfo?.[category]?.length
  );

  return (
    /* Backdrop overlay */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4"
      onClick={onClose}
    >
      {/* Modal panel — stop click propagation so inner clicks don't close */}
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl bg-surface shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 flex items-center justify-center w-9 h-9 rounded-full border border-line bg-white text-ink hover:bg-surface-muted transition"
          aria-label="Close"
        >
          ✕
        </button>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="w-10 h-10 border-4 border-line border-t-ink rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Trailer / backdrop */}
            {trailerKey ? (
              <div className="aspect-video w-full">
                <iframe
                  className="w-full h-full rounded-t-xl"
                  src={`https://www.youtube.com/embed/${trailerKey}?autoplay=1&rel=0`}
                  title={`${movie.title} trailer`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : backdropUrl ? (
              <img
                src={backdropUrl}
                alt={movie.title}
                className="w-full rounded-t-xl object-cover max-h-72"
              />
            ) : (
              <div className="w-full h-48 rounded-t-xl bg-surface-muted flex items-center justify-center text-ink-secondary text-sm">
                No trailer available
              </div>
            )}

            {/* Info */}
            <div className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-left text-xl font-semibold text-ink">{movie.title}</h2>
                <div className="flex items-center gap-1 shrink-0">
                  <img src="/star.svg" alt="rating" className="w-5 h-5" />
                  <span className="font-semibold text-lg text-ink tabular-nums">
                    {movie.vote_average?.toFixed(1) ?? "N/A"}
                  </span>
                </div>
              </div>

              {/* Meta row */}
              <div className="flex flex-wrap gap-3 text-sm text-ink-secondary">
                {movie.release_date && (
                  <span>{movie.release_date.split("-")[0]}</span>
                )}
                {details?.runtime > 0 && (
                  <>
                    <span>•</span>
                    <span>{details.runtime} min</span>
                  </>
                )}
                {details?.genres?.length > 0 && (
                  <>
                    <span>•</span>
                    <span>{details.genres.map((g) => g.name).join(", ")}</span>
                  </>
                )}
              </div>

              {/* Overview */}
              {movie.overview && (
                <p className="text-ink-secondary text-sm leading-relaxed">
                  {movie.overview}
                </p>
              )}

              {/* Regional streaming availability */}
              <section className="space-y-3 border-t border-line pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-ink font-semibold">Where to Watch</h3>
                  <label className="flex items-center gap-2 text-sm text-ink-secondary">
                    Region
                    <select
                      value={region}
                      onChange={(event) => onRegionChange(event.target.value)}
                      className="rounded-lg border border-line bg-surface px-3 py-2 text-ink"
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
                  <p className="text-sm text-ink-secondary">Checking availability...</p>
                ) : providerError ? (
                  <p className="text-sm text-danger">
                    Couldn&apos;t load streaming availability. Please try again later.
                  </p>
                ) : providerInfo ? (
                  <div className="space-y-4">
                    {!hasProviders && (
                      <p className="text-sm text-ink-secondary">
                        No streaming or rental options found for this region.
                      </p>
                    )}
                    {providerCategories.map(([category, label]) => {
                      const providers = providerInfo[category];
                      if (!providers?.length) return null;

                      return (
                        <div key={category}>
                          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                            {label}
                          </h4>
                          <ul className="flex flex-wrap gap-3">
                            {providers.map((provider) => (
                              <li
                                key={`${category}-${provider.provider_id}`}
                                className="flex items-center gap-2 text-sm text-ink"
                              >
                                {provider.logo_path && (
                                  <img
                                    src={`https://image.tmdb.org/t/p/w92${provider.logo_path}`}
                                    alt=""
                                    className="h-8 w-8 rounded-md object-cover"
                                  />
                                )}
                                {provider.provider_name}
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                    {providerInfo.link && (
                      <a
                        href={providerInfo.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
                      >
                        See viewing options →
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-ink-secondary">
                    No streaming or rental options found for this region.
                  </p>
                )}
              </section>

              {/* Watch on TMDB link */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onToggleBookmark(movie)}
                  aria-pressed={isBookmarked}
                  className="rounded-lg border border-line px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-muted"
                >
                  {isBookmarked ? "Remove from Watchlist" : "Save to Watchlist"}
                </button>
                <a
                  href={`https://www.themoviedb.org/movie/${movie.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block rounded-lg px-3 py-2.5 text-sm font-semibold text-ink-secondary transition hover:text-ink"
                >
                  View on TMDB →
                </a>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default MovieModal;
