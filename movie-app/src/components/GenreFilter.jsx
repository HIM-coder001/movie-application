const GenreFilter = ({ genres, selectedGenre, onSelect }) => {
  return (
    <div className="flex flex-wrap gap-2">
      {/* "All" pill */}
      <button
        onClick={() => onSelect(null)}
        className={`px-4 py-1.5 rounded-full text-sm font-medium transition
          ${selectedGenre === null
            ? "bg-primary text-white"
            : "border border-line bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink"
          }`}
      >
        All
      </button>

      {genres.map((genre) => (
        <button
          key={genre.id}
          onClick={() => onSelect(genre.id === selectedGenre ? null : genre.id)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium transition
            ${selectedGenre === genre.id
              ? "bg-primary text-white"
              : "border border-line bg-surface text-ink-secondary hover:bg-surface-muted hover:text-ink"
            }`}
        >
          {genre.name}
        </button>
      ))}
    </div>
  );
};

export default GenreFilter;
