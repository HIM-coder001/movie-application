const MovieCard = ({ movie, isBookmarked, onToggleBookmark, onSelect }) => {
  const { title, vote_average, poster_path, release_date } = movie;

  return (
    <article className="movie-card">
      <button
        type="button"
        onClick={() => onSelect(movie)}
        className="block w-full text-left"
      >
        <img
          className="poster-image"
          src={
            poster_path
              ? `https://image.tmdb.org/t/p/w500${poster_path}`
              : "/no-movie.png"
          }
          alt=""
          loading="lazy"
          decoding="async"
        />

        <h3>{title}</h3>

        <div className="content">
          <div className="rating">
            <img src="/star.svg" alt="" />
            <p>{vote_average ? vote_average.toFixed(1) : "N/A"}</p>
          </div>

          <span aria-hidden="true">·</span>

          <p className="year">
            {release_date ? release_date.split("-")[0] : "N/A"}
          </p>
        </div>
      </button>

      <button
        type="button"
        className="bookmark-button"
        aria-label={
          isBookmarked
            ? `Remove ${title} from watchlist`
            : `Save ${title} to watchlist`
        }
        aria-pressed={isBookmarked}
        onClick={() => onToggleBookmark(movie)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M6 4.75A1.75 1.75 0 0 1 7.75 3h8.5A1.75 1.75 0 0 1 18 4.75V21l-6-3.75L6 21V4.75Z"
            fill={isBookmarked ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </article>
  );
};

export default MovieCard;
