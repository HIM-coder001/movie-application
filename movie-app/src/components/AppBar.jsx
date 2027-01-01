import Search from "./Search";

const AppBar = ({ searchTerm, setSearchTerm, activeView, onViewChange, watchlistCount }) => {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onViewChange("discover")}
          className="text-[15px] font-semibold tracking-tight text-ink"
        >
          MovieApp
        </button>

        <div className="order-last w-full sm:order-none sm:w-auto sm:max-w-sm sm:flex-1">
          <Search searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
        </div>

        <nav aria-label="Views" className="ml-auto">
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
    </header>
  );
};

export default AppBar;
