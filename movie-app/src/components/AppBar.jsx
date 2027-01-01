import Search from "./Search";

const THEME_ICONS = {
  dark: (
    <svg
      viewBox="0 0 24 24"
      className="size-[18px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  ),
  light: (
    <svg
      viewBox="0 0 24 24"
      className="size-[18px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </svg>
  ),
};

const AppBar = ({
  searchTerm,
  setSearchTerm,
  activeView,
  onViewChange,
  watchlistCount,
  theme,
  onToggleTheme,
}) => {
  const themeLabel =
    theme === "dark" ? "Switch to light theme" : "Switch to dark theme";

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onViewChange("discover")}
          className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-ink"
        >
          <img src="/logo.png" alt="" className="size-6 rounded-md" />
          Sinema
        </button>

        <div className="order-last w-full sm:order-none sm:w-auto sm:max-w-sm sm:flex-1">
          <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="flex size-9 items-center justify-center rounded-lg text-ink-secondary transition hover:bg-surface-muted hover:text-ink"
          >
            {theme === "dark" ? THEME_ICONS.dark : THEME_ICONS.light}
          </button>

          <nav aria-label="Views">
            <button
              type="button"
              onClick={() => onViewChange("watchlist")}
              aria-current={activeView === "watchlist" ? "page" : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeView === "watchlist"
                  ? "bg-primary text-white"
                  : "text-ink-secondary hover:bg-surface-muted hover:text-ink"
              }`}
            >
              Watchlist ({watchlistCount})
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
};

export default AppBar;
