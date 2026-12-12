import { Bookmark, Check, RotateCcw, Search, Sparkles, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function BrowsePage() {
  const [movies, setMovies] = useState([]);
  const [spotlight, setSpotlight] = useState(null);
  const [genres, setGenres] = useState([]);
  const [years, setYears] = useState([]);

  const [keyword, setKeyword] = useState("");
  const [year, setYear] = useState("");
  const [genreId, setGenreId] = useState("");
  const [sort, setSort] = useState("rating");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const { user, watchlistIds, toggleWatchlist } = useAuth();

  useEffect(() => {
    Promise.all([api.getGenres(), api.getYears()])
      .then(([gData, yData]) => {
        setGenres(gData);
        setYears(yData);
      })
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api
      .getMovies({ keyword, year, genreId, sort })
      .then((data) => {
        if (!active) return;
        setMovies(data);
        if (!spotlight && data.length > 0) {
          const top = data.find((m) => m.averageRating >= 9.0) || data[0];
          setSpotlight(top);
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [keyword, year, genreId, sort]);

  const clearFilters = () => {
    setKeyword("");
    setYear("");
    setGenreId("");
    setSort("rating");
  };

  const hasFilters = keyword || year || genreId || sort !== "rating";
  const spotlightSaved = spotlight ? watchlistIds.has(spotlight.movieId) : false;

  const handleSpotlightWatchlist = async () => {
    if (!spotlight) return;
    if (!user) {
      navigate("/login");
      return;
    }
    await toggleWatchlist(spotlight.movieId);
  };

  return (
    <div className="min-h-screen">
      {/* Spotlight Hero */}
      {spotlight && (
        <section className="relative overflow-hidden border-b border-white/10">
          <div
            className="absolute inset-0 bg-cover bg-center scale-105 opacity-35 blur-sm"
            style={{ backgroundImage: `url(${spotlight.posterUrl})` }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-noir-950 via-noir-950/85 to-noir-950/60" />
          <div className="absolute inset-0 bg-gradient-to-t from-noir-950 via-transparent to-noir-950/40" />

          <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-8 space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-gold-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Featured Selection
                </div>
                <h1 className="font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                  {spotlight.title}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-300">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-noir-850/90 border border-white/10 px-3 py-1 font-bold text-white">
                    <Star className="h-4 w-4 fill-gold-400 text-gold-400" />
                    {spotlight.averageRating > 0 ? spotlight.averageRating.toFixed(1) : "NR"}
                  </span>
                  <span className="tabular-nums font-semibold text-gold-300">{spotlight.releaseYear}</span>
                  {spotlight.runtime && <span>{spotlight.runtime} min</span>}
                  {spotlight.contentRating && (
                    <span className="rounded border border-white/15 px-2 py-0.5 text-xs">
                      {spotlight.contentRating}
                    </span>
                  )}
                  {spotlight.genres?.map((g) => (
                    <span
                      key={g}
                      className="rounded-full bg-white/5 border border-white/10 px-3 py-0.5 text-xs text-zinc-300"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => navigate(`/movies/${spotlight.movieId}`)}
                    className="rounded-full bg-gold-400 px-6 py-3 text-sm font-bold text-noir-950 shadow-goldGlow hover:bg-gold-300 transition"
                  >
                    Explore Film & Reviews
                  </button>
                  <button
                    onClick={handleSpotlightWatchlist}
                    className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold transition ${
                      spotlightSaved
                        ? "border-gold-400 bg-gold-400/15 text-gold-300"
                        : "border-white/15 bg-noir-900/70 text-white hover:border-gold-400"
                    }`}
                  >
                    {spotlightSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                    {spotlightSaved ? "Saved in Watchlist" : "Save to Watchlist"}
                  </button>
                </div>
              </div>

              <div className="hidden lg:flex lg:col-span-4 justify-end">
                <div
                  onClick={() => navigate(`/movies/${spotlight.movieId}`)}
                  className="w-60 cursor-pointer overflow-hidden rounded-2xl border border-white/15 shadow-cinema transition-transform duration-500 hover:scale-[1.03]"
                >
                  <img src={spotlight.posterUrl} alt={spotlight.title} className="w-full h-auto object-cover" />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Search & Filter Toolbar */}
      <section className="mx-auto max-w-7xl px-4 pt-8 pb-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-white/10 bg-noir-900/90 p-4 sm:p-5 shadow-cinema">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="searchInput"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search 97 curated films by title..."
                className="w-full rounded-xl border border-white/10 bg-noir-950 py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 focus:border-gold-400 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <select
                id="yearFilter"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                aria-label="Filter by release year"
                className="w-full rounded-xl border border-white/10 bg-noir-950 px-3 py-2.5 text-sm text-zinc-200 focus:border-gold-400 focus:outline-none"
              >
                <option value="">All Years</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                id="genreFilter"
                value={genreId}
                onChange={(e) => setGenreId(e.target.value)}
                aria-label="Filter by genre"
                className="w-full rounded-xl border border-white/10 bg-noir-950 px-3 py-2.5 text-sm text-zinc-200 focus:border-gold-400 focus:outline-none"
              >
                <option value="">All Genres</option>
                {genres.map((g) => (
                  <option key={g.genreId} value={g.genreId}>
                    {g.genreName}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                id="sortSelect"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Sort movies"
                className="w-full rounded-xl border border-white/10 bg-noir-950 px-3 py-2.5 text-sm text-zinc-200 focus:border-gold-400 focus:outline-none"
              >
                <option value="rating">Top Rated</option>
                <option value="year_desc">Newest First</option>
                <option value="year_asc">Oldest First</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
            <span>
              Showing <strong className="text-gold-300 tabular-nums">{movies.length}</strong>{" "}
              {movies.length === 1 ? "film" : "films"}
            </span>
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 text-gold-400 hover:text-gold-300 font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Movies Grid */}
      <section className="mx-auto max-w-7xl px-4 py-6 pb-16 sm:px-6 lg:px-8">
        {error ? (
          <div className="rounded-2xl border border-crimson-500/40 bg-crimson-500/10 p-8 text-center text-crimson-500">
            {error}
          </div>
        ) : loading ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div key={idx} className="aspect-[2/3] animate-pulse rounded-2xl bg-noir-850" />
            ))}
          </div>
        ) : movies.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-noir-900 p-14 text-center">
            <p className="font-display text-2xl font-bold text-white">No films matched your filters</p>
            <p className="mt-2 text-sm text-zinc-400">Try clearing the search query or choosing another genre.</p>
            <button
              onClick={clearFilters}
              className="mt-5 rounded-full bg-gold-400 px-5 py-2 text-sm font-bold text-noir-950"
            >
              Show All Movies
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {movies.map((movie) => (
              <MovieCard key={movie.movieId} movie={movie} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
