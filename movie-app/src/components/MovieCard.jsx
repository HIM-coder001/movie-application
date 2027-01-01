const MovieCard = ({ movie, isBookmarked, onToggleBookmark }) => {
  const {
    title,
    vote_average,
    poster_path,
    release_date,
    original_language,
  } = movie;

  return (
    <div className="movie-card">
      <div className="poster">
        <img
          className="poster-image"
          src={
            poster_path
              ? `https://image.tmdb.org/t/p/w500${poster_path}`
              : "/no-movie.png"
          }
          alt={title}
        />
        <button
          type="button"
          className="bookmark-button"
          aria-label={isBookmarked ? `Remove ${title} from watchlist` : `Save ${title} to watchlist`}
          aria-pressed={isBookmarked}
          onClick={(event) => {
            event.stopPropagation();
            onToggleBookmark(movie);
          }}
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
      </div>

      <div className="mt-4">
        <h3>{title}</h3>

        <div className="content">
          <div className="rating">
            <img src="/star.svg" alt="star" />
            <p>{vote_average ? vote_average.toFixed(1) : "N/A"}</p>
          </div>

          <span>•</span>
          <p className="lang">{original_language}</p>

          <span>•</span>
          <p className="year">
            {release_date ? release_date.split("-")[0] : "N/A"}
          </p>
        </div>
      </div>
    </div>
  );
};

export default MovieCard;
