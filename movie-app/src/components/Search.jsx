const Search = ({ searchTerm, setSearchTerm }) => {
  return (
    <div className="relative flex w-full items-center">
      <svg
        viewBox="0 0 24 24"
        className="pointer-events-none absolute left-3.5 size-4 text-ink-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
      <input
        type="search"
        aria-label="Search movies"
        placeholder="Search movies"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        className="h-10 w-full rounded-full border border-line bg-surface-muted/60 pr-4 pl-10 text-sm text-ink transition outline-none placeholder:text-ink-muted hover:border-ink-muted/50 focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/25"
      />
    </div>
  );
};

export default Search;
