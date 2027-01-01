import { useState, useEffect, useCallback, useRef } from "react";
import AppBar from "./components/AppBar";
import MovieCard from "./components/MovieCard";
import MovieModal from "./components/MovieModal";
import GenreFilter from "./components/GenreFilter";
import SortDropdown from "./components/SortDropdown";

const API_BASE_URL = "https://api.themoviedb.org/3";
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const API_OPTIONS = {
  method: "GET",
  headers: {
    accept: "application/json",
    Authorization: `Bearer ${API_KEY}`,
  },
};

const WATCHLIST_STORAGE_KEY = "sinema-watchlist";
const REGION_STORAGE_KEY = "sinema-region";
const THEME_STORAGE_KEY = "sinema-theme";

const getPreferredTheme = () => {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  } catch (err) {
    console.error("Error loading preferred theme:", err);
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
};

const getSavedMovies = () => {
  try {
    const savedMovies = localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (!savedMovies) return [];

    const parsedMovies = JSON.parse(savedMovies);
    if (!Array.isArray(parsedMovies)) {
      throw new Error("Saved watchlist must be an array");
    }

    return parsedMovies;
  } catch (err) {
    console.error("Error loading watchlist:", err);
    return [];
  }
};

const getPreferredRegion = () => {
  try {
    const savedRegion = localStorage.getItem(REGION_STORAGE_KEY);
    if (savedRegion && /^[A-Z]{2}$/.test(savedRegion)) return savedRegion;
  } catch (err) {
    console.error("Error loading preferred region:", err);
  }

  const localeRegion = navigator.language.split("-").pop()?.toUpperCase();
  return localeRegion?.length === 2 ? localeRegion : "US";
};

const App = () => {
  const [searchTerm, setSearchTerm]       = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [errorMessage, setErrorMessage]   = useState("");
  const [noResults, setNoResults]         = useState(false);
  const [loadMoreError, setLoadMoreError] = useState("");
  const [movieList, setMovieList]         = useState([]);
  const [trendingMovies, setTrendingMovies] = useState([]);
  const [genres, setGenres]               = useState([]);
  const [regions, setRegions]             = useState([]);
  const [selectedGenre, setSelectedGenre] = useState(null);
  const [sortBy, setSortBy]               = useState("popularity.desc");
  const [isLoading, setIsLoading]         = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [bookmarkedMovies, setBookmarkedMovies] = useState(getSavedMovies);
  const [activeView, setActiveView] = useState("discover");
  const [region, setRegion] = useState(getPreferredRegion);
  const [theme, setTheme] = useState(getPreferredTheme);
  const [page, setPage]                   = useState(1);
  const [totalPages, setTotalPages]       = useState(1);
  const [totalResults, setTotalResults]   = useState(0);

  const closeModal = useCallback(() => setSelectedMovie(null), []);

  useEffect(() => {
    try {
      localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(bookmarkedMovies));
    } catch (err) {
      console.error("Error saving watchlist:", err);
    }
  }, [bookmarkedMovies]);

  useEffect(() => {
    try {
      localStorage.setItem(REGION_STORAGE_KEY, region);
    } catch (err) {
      console.error("Error saving preferred region:", err);
    }
  }, [region]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (err) {
      console.error("Error saving preferred theme:", err);
    }
  }, [theme]);

  const toggleBookmark = (movie) => {
    setBookmarkedMovies((savedMovies) =>
      savedMovies.some((savedMovie) => savedMovie.id === movie.id)
        ? savedMovies.filter((savedMovie) => savedMovie.id !== movie.id)
        : [...savedMovies, movie]
    );
  };

  const requestIdRef = useRef(0);
  const abortControllerRef = useRef(null);

  // ── Fetch genre list once ──────────────────────────────────────────────────
  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/genre/movie/list`, API_OPTIONS);
        const data = await res.json();
        setGenres(data.genres || []);
      } catch (err) {
        console.error("Error fetching genres:", err);
      }
    };
    fetchGenres();
  }, []);

  useEffect(() => {
    const fetchRegions = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/configuration/countries`, API_OPTIONS);
        if (!res.ok) throw new Error("Failed to fetch regions");
        const data = await res.json();
        if (!Array.isArray(data)) throw new Error("Invalid regions response");
        setRegions(data);
      } catch (err) {
        console.error("Error fetching regions:", err);
      }
    };
    fetchRegions();
  }, []);

  // ── Fetch trending once ────────────────────────────────────────────────────
  useEffect(() => {
    const fetchTrending = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/trending/movie/week`, API_OPTIONS);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setTrendingMovies(data.results?.slice(0, 5) || []);
      } catch {
        console.error("Error fetching trending movies");
      }
    };
    fetchTrending();
  }, []);

  // ── Core fetch ─────────────────────────────────────────────────────────────
  // genre + sort only apply to /discover; search uses its own endpoint
  const fetchMovies = useCallback(
    async (query = "", pageNum = 1, append = false, genre = null, sort = "popularity.desc") => {
      const requestId = ++requestIdRef.current;

      // Cancel any in-flight request so stale responses can never win
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      append ? setIsLoadingMore(true) : setIsLoading(true);
      if (append) {
        setLoadMoreError("");
      } else {
        setErrorMessage("");
        setNoResults(false);
      }

      try {
        let endpoint;
        if (query) {
          endpoint = `${API_BASE_URL}/search/movie?query=${encodeURIComponent(query)}&page=${pageNum}`;
        } else {
          const genreParam = genre ? `&with_genres=${genre}` : "";
          endpoint = `${API_BASE_URL}/discover/movie?sort_by=${sort}&page=${pageNum}${genreParam}`;
        }

        const res = await fetch(endpoint, { ...API_OPTIONS, signal: controller.signal });
        if (!res.ok) throw new Error("Failed to fetch movies");
        const data = await res.json();

        if (requestId !== requestIdRef.current) return;

        if (data.results?.length === 0 && !append) {
          setNoResults(true);
          setMovieList([]);
          setTotalPages(1);
          setTotalResults(0);
          return;
        }

        setTotalPages(Math.min(data.total_pages ?? 1, 500));
        setTotalResults(data.total_results ?? 0);
        setPage(pageNum);
        setMovieList((prev) =>
          append ? [...prev, ...(data.results ?? [])] : data.results || []
        );
      } catch (err) {
        if (err.name === "AbortError" || requestId !== requestIdRef.current) return;
        console.error("Error fetching movies:", err);
        if (append) {
          setLoadMoreError("Failed to load more movies. Please try again.");
        } else {
          setErrorMessage("Failed to fetch movies. Please try again later.");
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    []
  );

  // Debounce typing only; genre and sort changes apply immediately
  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedSearchTerm(searchTerm),
      searchTerm ? 500 : 0
    );
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // ── Fetch when search / genre / sort changes ───────────────────────────────
  useEffect(() => {
    if (activeView !== "discover") return undefined;
    const timer = setTimeout(() => {
      fetchMovies(debouncedSearchTerm, 1, false, selectedGenre, sortBy);
    }, 0);
    return () => clearTimeout(timer);
  }, [activeView, debouncedSearchTerm, selectedGenre, sortBy, fetchMovies]);

  const handleGenreSelect = (genreId) => {
    setSelectedGenre(genreId);
  };

  const handleSortChange = (value) => {
    setSortBy(value);
  };

  const handleClearWatchlist = () => {
    setBookmarkedMovies([]);
  };

  const handleRetry = () => {
    fetchMovies(debouncedSearchTerm, 1, false, selectedGenre, sortBy);
  };

  // ── Load more ──────────────────────────────────────────────────────────────
  const handleLoadMore = () => {
    fetchMovies(debouncedSearchTerm, page + 1, true, selectedGenre, sortBy);
  };

  const hasMore = page < totalPages;
  const filteredBookmarkedMovies = bookmarkedMovies.filter((movie) =>
    movie.title.toLowerCase().includes(searchTerm.trim().toLowerCase())
  );

  return (
    <main>
      <AppBar
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        activeView={activeView}
        onViewChange={setActiveView}
        watchlistCount={bookmarkedMovies.length}
        theme={theme}
        onToggleTheme={() =>
          setTheme((current) => (current === "dark" ? "light" : "dark"))
        }
      />

      <div className="wrapper">
        {/* ── Hero ── */}
        {activeView === "discover" && !searchTerm && (
          <section className="relative overflow-hidden rounded-xl bg-primary-soft">
            <div className="relative z-10 flex flex-col gap-2 px-6 pt-7 pb-3 sm:min-h-[272px] sm:justify-center sm:gap-3 sm:py-10 sm:pr-[52%] sm:pl-10 lg:min-h-[304px] lg:pr-[48%] lg:pl-12">
              <h2 className="max-w-md text-2xl font-semibold tracking-tight text-ink sm:text-[28px] lg:text-[32px]">
                Find your next movie night
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
                Browse what&apos;s popular, filter by genre, and see where to
                stream it. Save anything to your watchlist.
              </p>
            </div>
            <img
              src="/hero.png"
              alt=""
              width="943"
              height="564"
              fetchPriority="high"
              className="pointer-events-none ml-auto block h-36 w-auto max-w-[80%] object-contain object-right-bottom pe-5 pb-3 select-none sm:absolute sm:top-1/2 sm:right-[-20%] sm:h-[105%] sm:max-w-none sm:-translate-y-1/2 sm:pe-0 sm:pb-0 sm:[-webkit-mask-image:linear-gradient(to_left,black_60%,transparent)] sm:[mask-image:linear-gradient(to_left,black_60%,transparent)] lg:right-[-3%] lg:h-[112%]"
            />
          </section>
        )}

        {/* ── Page header ── */}
        {activeView === "watchlist" ? (
          <section className="flex flex-col gap-4 rounded-xl bg-primary-soft px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-8">
            <div>
              <h1>Watchlist</h1>
              <p className="mt-1.5 text-sm text-ink-secondary">
                {bookmarkedMovies.length === 0
                  ? "Movies you save while browsing appear here."
                  : `${bookmarkedMovies.length} saved ${
                      bookmarkedMovies.length === 1 ? "movie" : "movies"
                    } — stored in this browser.`}
              </p>
            </div>
            {bookmarkedMovies.length > 0 && (
              <button
                type="button"
                onClick={handleClearWatchlist}
                className="self-start rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink-secondary transition hover:bg-surface-muted hover:text-ink sm:self-auto"
              >
                Clear all
              </button>
            )}
          </section>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1>Discover</h1>
              {!searchTerm && (
                <SortDropdown value={sortBy} onChange={handleSortChange} />
              )}
            </div>

            {/* Genre pills (hidden during search) */}
            {!searchTerm && genres.length > 0 && (
              <GenreFilter
                genres={genres}
                selectedGenre={selectedGenre}
                onSelect={handleGenreSelect}
              />
            )}
          </div>
        )}

        {/* ── Trending ── */}
        {activeView === "discover" && !searchTerm && trendingMovies.length > 0 && (
          <section className="trending">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                Trending this week
              </h2>
              <span className="text-xs font-medium text-ink-secondary sm:text-sm">
                Top 5
              </span>
            </div>
            <ul>
              {trendingMovies.map((movie, index) => (
                <li key={movie.id}>
                  <button
                    type="button"
                    className="trending-item"
                    onClick={() => setSelectedMovie(movie)}
                  >
                    <span className="trending-rank" aria-hidden="true">
                      {index + 1}
                    </span>
                    <img
                      className="trending-poster"
                      src={
                        movie.poster_path
                          ? `https://image.tmdb.org/t/p/w200${movie.poster_path}`
                          : "/no-movie.png"
                      }
                      alt={movie.title}
                      loading="lazy"
                      decoding="async"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ── Discover / Watchlist ── */}
        <section className="all-movies" aria-busy={isLoading}>
          {activeView === "watchlist" ? (
            bookmarkedMovies.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface px-6 py-12 text-center">
                <p className="text-base font-semibold text-ink">
                  Nothing saved yet
                </p>
                <p className="max-w-sm text-sm text-ink-secondary">
                  Save movies from Discover to keep track of what you want to
                  watch.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveView("discover")}
                  className="mt-3 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
                >
                  Browse movies
                </button>
              </div>
            ) : filteredBookmarkedMovies.length === 0 ? (
              <p className="text-ink-secondary">
                No saved movies match &quot;{searchTerm}&quot;.
              </p>
            ) : (
              <ul>
                {filteredBookmarkedMovies.map((movie) => (
                  <li key={movie.id}>
                    <MovieCard
                      movie={movie}
                      isBookmarked
                      onToggleBookmark={toggleBookmark}
                      onSelect={setSelectedMovie}
                    />
                  </li>
                ))}
              </ul>
            )
          ) : isLoading ? (
            <div role="status">
              <span className="sr-only">Loading movies</span>
              <ul aria-hidden="true">
                {Array.from({ length: 12 }).map((_, index) => (
                  <li
                    key={index}
                    className="animate-pulse motion-reduce:animate-none"
                  >
                    <div className="aspect-[2/3] w-full rounded-lg bg-surface-muted" />
                    <div className="mt-2.5 h-4 w-3/4 rounded-md bg-surface-muted" />
                    <div className="mt-1.5 h-3.5 w-1/2 rounded-md bg-surface-muted" />
                  </li>
                ))}
              </ul>
            </div>
          ) : errorMessage ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface px-6 py-12 text-center">
              <p className="text-base font-semibold text-ink">
                Couldn&apos;t load movies
              </p>
              <p className="max-w-sm text-sm text-ink-secondary">
                {errorMessage}
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-3 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
              >
                Try again
              </button>
            </div>
          ) : noResults ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface px-6 py-12 text-center">
              <p className="text-base font-semibold text-ink">
                No movies found
              </p>
              <p className="max-w-sm text-sm text-ink-secondary">
                {searchTerm
                  ? `Nothing matched “${searchTerm}”. Try a different title.`
                  : "No movies match the current filters."}
              </p>
              <button
                type="button"
                onClick={
                  searchTerm
                    ? () => setSearchTerm("")
                    : () => setSelectedGenre(null)
                }
                className="mt-3 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-hover"
              >
                {searchTerm ? "Clear search" : "Clear filters"}
              </button>
            </div>
          ) : (
            <>
              {movieList.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-secondary tabular-nums">
                  {searchTerm ? (
                    <>
                      <span>
                        Results for{" "}
                        <span className="font-medium text-ink">
                          &ldquo;{searchTerm}&rdquo;
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        1–{movieList.length} of{" "}
                        {totalResults.toLocaleString("en-US")}
                      </span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => setSearchTerm("")}
                        className="font-medium text-ink hover:underline"
                      >
                        Clear
                      </button>
                    </>
                  ) : (
                    <span>
                      1–{movieList.length} of{" "}
                      {totalResults.toLocaleString("en-US")} movies
                    </span>
                  )}
                </div>
              )}

              <ul>
                {movieList.map((movie) => (
                  <li key={movie.id}>
                    <MovieCard
                      movie={movie}
                      isBookmarked={bookmarkedMovies.some(
                        (savedMovie) => savedMovie.id === movie.id
                      )}
                      onToggleBookmark={toggleBookmark}
                      onSelect={setSelectedMovie}
                    />
                  </li>
                ))}
              </ul>

              {/* ── Load More ── */}
              {loadMoreError && (
                <p className="text-danger text-sm text-center">{loadMoreError}</p>
              )}
              {hasMore && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={handleLoadMore}
                    disabled={isLoadingMore}
                    className="flex items-center gap-2 rounded-lg border border-line bg-surface px-6 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isLoadingMore ? (
                      <>
                        <span className="size-4 animate-spin rounded-full border-2 border-line border-t-ink" />
                        Loading...
                      </>
                    ) : (
                      "Load More"
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {selectedMovie && (
        <MovieModal
          movie={selectedMovie}
          onClose={closeModal}
          isBookmarked={bookmarkedMovies.some(
            (savedMovie) => savedMovie.id === selectedMovie.id
          )}
          onToggleBookmark={toggleBookmark}
          region={region}
          onRegionChange={setRegion}
          regions={regions}
        />
      )}
    </main>
  );
};

export default App;
