# Sinema

Sinema (Swahili for *cinema*) is a React application for discovering and exploring movies, powered by the [TMDB API](https://www.themoviedb.org/documentation/api).

---

## Features

- **Browse popular movies** - loads the most popular movies on launch, sorted by popularity
- **Live search** - debounced search that queries TMDB as you type, with no extra button clicks needed
- **Genre filter** - filter movies by genre with a single click
- **Sorting** - sort results by popularity, rating, release date, or revenue
- **Load more** - paginated browsing with a "Load More" button
- **Trending this week** - a standout card above Discover holding the top 5 trending movies of the week, edge to edge, with a large heading; click one to open its details
- **Movie cards** - a poster-first card showing the title, star rating, and release year; the whole card is keyboard accessible
- **Results count** - shows the visible range and total results, with a quick clear link during search
- **Loading, error, and empty states** - skeleton cards while loading (including while genre, sort, or search filters are applying), a retry card when requests fail, and an empty state with a "Clear search" action
- **My Watchlist** - save movies from cards or the details modal; reach it from the bookmark icon link with a live count at the far right of the app bar, with a "Clear all" action, a saved-count header, and an empty state; saved movies persist in this browser
- **Dark theme** - toggle between light and dark in the app bar; the choice is saved in this browser and otherwise follows your system preference
- **Where to Watch** - see streaming, free, rental, and purchase providers by region, with a link to viewing options
- **Trailer modal** - click any movie to open a modal with:
  - Backdrop image with a "Play trailer" button that expands the official YouTube trailer into a wide cinema player (no autoplay), with the details flowing below; on phones the media stays pinned to the top while the details scroll
  - Runtime, genres, and overview in a single meta line
  - Regional provider availability as logo chips, with a link to viewing options
  - Accessible dialog: focus trap, Escape to close, focus restored on close, background scroll locked
- **Hero banner** - the poster collage shown in full at its native size over an animated stage-light backdrop with slowly swinging spotlight beams (paused for reduced motion), with the tagline centered underneath
- **Movie reel favicon** - custom SVG favicon matching the app's color scheme

---

## Tech Stack

| Tool | Purpose |
|---|---|
| [React 19](https://react.dev) | UI framework |
| [Vite](https://vitejs.dev) | Build tool and dev server |
| [Tailwind CSS v4](https://tailwindcss.com) | Styling |
| [TMDB API](https://developer.themoviedb.org) | Movie data and trailers |

---

## Getting Started

### Prerequisites

- Node.js 18+
- A free [TMDB API key](https://developer.themoviedb.org/docs/getting-started)

### Installation

```bash
# Clone the repo
git clone https://github.com/HIM-coder001/movie-application.git
cd movie-application/movie-app

# Install dependencies
npm install
```

### Environment Setup

Create a `.env.local` file in the `movie-app` directory (or copy `.env.example`) and add your TMDB Bearer token:

```env
VITE_TMDB_API_KEY=your_tmdb_bearer_token_here
```

> You can find your Bearer token under **API** → **API Read Access Token** in your TMDB account settings.

### Running the App

```bash
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

### Building for Production

```bash
npm run build
npm run preview
```

---

## Project Structure

```
movie-app/
├── public/
│   ├── favicon.svg           # Sinema ticket SVG favicon
│   ├── hero.png              # Hero backdrop poster collage
│   ├── logo.png              # Sinema app icon
│   ├── no-movie.png          # Fallback poster image
│   ├── star.svg              # Star icon for ratings
│   └── search.svg            # Search icon
├── src/
│   ├── components/
│   │   ├── AppBar.jsx        # Top bar: wordmark, search, watchlist nav
│   │   ├── GenreFilter.jsx   # Genre filter pills
│   │   ├── MovieCard.jsx     # Individual movie card
│   │   ├── MovieModal.jsx    # Trailer + details modal
│   │   ├── Search.jsx        # Search input
│   │   └── SortDropdown.jsx  # Sort order dropdown
│   ├── App.jsx               # Root component, data fetching
│   ├── index.css             # Global styles (Tailwind + custom)
│   └── main.jsx              # App entry point
├── .env.example
└── index.html
```

---

## API Usage

This app uses the following TMDB endpoints:

| Endpoint | Usage |
|---|---|
| `GET /discover/movie` | Default popular movies list, genre filter and sorting |
| `GET /genre/movie/list` | Genre list for the filter pills |
| `GET /configuration/countries` | Regions available for filtering provider results |
| `GET /search/movie` | Search results |
| `GET /trending/movie/week` | Trending movies strip |
| `GET /movie/{id}` | Movie details (runtime, genres) |
| `GET /movie/{id}/videos` | Trailer key for YouTube embed |
| `GET /movie/{id}/watch/providers` | Regional streaming, rental, and purchase availability |

> **Note:** TMDB does not host video streams. The trailer modal embeds the official YouTube trailer. Provider availability varies by region; the app links out to the viewing-options page supplied by TMDB rather than streaming movies itself. The watchlist is stored locally in the current browser.

---

## License

This project is for educational purposes. Movie data is provided by [TMDB](https://www.themoviedb.org).

> This product uses the TMDB API but is not endorsed or certified by TMDB.
