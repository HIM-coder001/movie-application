const GenreFilter = ({ genres, selectedGenre, onSelect }) => {
  const pillClass = (active) =>
    `h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition ${
      active
        ? "border-primary bg-primary text-white"
        : "border-line bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink"
    }`;

  return (
    <div
      className="-mx-4 flex gap-2 overflow-x-auto px-4 hide-scrollbar sm:mx-0 sm:px-0"
      role="group"
      aria-label="Filter by genre"
    >
      <button
        type="button"
        onClick={() => onSelect(null)}
        aria-pressed={selectedGenre === null}
        className={pillClass(selectedGenre === null)}
      >
        All
      </button>

      {genres.map((genre) => (
        <button
          key={genre.id}
          type="button"
          onClick={() => onSelect(genre.id === selectedGenre ? null : genre.id)}
          aria-pressed={selectedGenre === genre.id}
          className={pillClass(selectedGenre === genre.id)}
        >
          {genre.name}
        </button>
      ))}
    </div>
  );
};

export default GenreFilter;
