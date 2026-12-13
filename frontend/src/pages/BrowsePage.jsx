import {
  ArrowRight,
  Bookmark,
  Check,
  LayoutGrid,
  List,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import MovieCard from "../components/MovieCard";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [movies, setMovies] = useState([]);
  const [topSpotlights, setTopSpotlights] = useState([]);
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [genres, setGenres] = useState([]);
  const [years, setYears] = useState([]);

  const [keyword, setKeyword] = useState("");
  const [year, setYear] = useState("");
  const [genreId, setGenreId] = useState(searchParams.get("genreId") || "");
  const [sort, setSort] = useState("rating");
  const [viewMode, setViewMode] = useState("grid");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const { user, watchlistIds, toggleWatchlist } = useAuth();

  useEffect(() => {
    const paramGenre = searchParams.get("genreId") || "";
    if (paramGenre !== genreId) {
      setGenreId(paramGenre);
    }
  }, [searchParams]);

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
        if (topSpotlights.length === 0 && data.length > 0) {
          const rated = data.filter((m) => m.averageRating >= 8.5);
          setTopSpotlights(rated.length > 0 ? rated.slice(0, 8) : data.slice(0, 5));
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
    setSearchParams({});
  };

  const handleGenreSelect = (nextGenreId) => {
    setGenreId(nextGenreId);
    if (nextGenreId) {
      setSearchParams({ genreId: String(nextGenreId) });
    } else {
      setSearchParams({});
    }
  };

  const hasFilters = keyword || year || genreId || sort !== "rating";
  const spotlight = topSpotlights[spotlightIndex % Math.max(topSpotlights.length, 1)];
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
    <div className="min-h-screen pb-20">
      {/* Editorial Asymmetric Spotlight */}
      {spotlight && (
        <section className="border-b border-ink-950/10 dark:border-white/10 bg-paper-50 dark:bg-ink-900">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              {/* Left Editorial Copy */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-vermilion-500 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white">
                    Vault Spotlight #{(spotlightIndex % topSpotlights.length) + 1}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink-500 dark:text-zinc-400">
                    Curated 97-Film Collection
                  </span>
                </div>

                <h1 className="font-display text-4xl font-bold tracking-tight text-ink-950 dark:text-white sm:text-5xl lg:text-6xl leading-[1.06]">
                  {spotlight.title}
                </h1>

                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-ink-700 dark:text-zinc-300">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-ink-950 dark:bg-white text-white dark:text-ink-950 px-3 py-1 font-bold">
                    <Star className="h-3.5 w-3.5 fill-vermilion-400 text-vermilion-400" />
                    {spotlight.averageRating > 0 ? spotlight.averageRating.toFixed(1) : "NR"} / 10
                  </span>
                  <span className="tabular-nums font-bold text-vermilion-500">{spotlight.releaseYear}</span>
                  {spotlight.runtime && <span>{spotlight.runtime} min</span>}
                  {spotlight.contentRating && (
                    <span className="rounded border border-ink-950/20 dark:border-white/20 px-2 py-0.5">
                      {spotlight.contentRating}
                    </span>
                  )}
                  {spotlight.genres?.map((g) => (
                    <span
                      key={g}
                      className="rounded-full border border-ink-950/10 dark:border-white/10 bg-paper-100 dark:bg-ink-800 px-3 py-0.5"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => navigate(`/movies/${spotlight.movieId}`)}
                    className="inline-flex items-center gap-2 rounded-full bg-ink-950 dark:bg-vermilion-500 px-6 py-3 text-sm font-bold text-white hover:bg-vermilion-500 dark:hover:bg-vermilion-600 transition"
                  >
                    Open Dossier
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={handleSpotlightWatchlist}
                    className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold transition ${
                      spotlightSaved
                        ? "border-vermilion-500 bg-vermilion-500/10 text-vermilion-500"
                        : "border-ink-950/15 dark:border-white/15 bg-white dark:bg-ink-950 text-ink-950 dark:text-white hover:border-vermilion-500"
                    }`}
                  >
                    {spotlightSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                    {spotlightSaved ? "In My Vault" : "Save to Vault"}
                  </button>
                  {topSpotlights.length > 1 && (
                    <button
                      onClick={() => setSpotlightIndex((i) => (i + 1) % topSpotlights.length)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-ink-950/15 dark:border-white/20 px-4 py-3 text-xs font-semibold text-ink-700 dark:text-zinc-200 hover:text-ink-950 dark:hover:text-white transition"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Next Film
                    </button>
                  )}
                </div>
              </div>

              {/* Right Framed Gallery Poster Stack */}
              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <div
                  onClick={() => navigate(`/movies/${spotlight.movieId}`)}
                  className="group relative w-64 sm:w-72 cursor-pointer rounded-2xl border border-ink-950/10 dark:border-white/15 bg-white dark:bg-ink-950 p-2.5 shadow-editorial dark:shadow-editorialDark transition-transform duration-300 hover:-translate-y-1"
                >
                  <div className="aspect-[2/3] overflow-hidden rounded-xl">
                    <img
                      src={spotlight.posterUrl}
                      alt={spotlight.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Horizontal Quick Genre Strip */}
      <section className="mx-auto max-w-7xl px-4 pt-7 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
          <button
            onClick={() => handleGenreSelect("")}
            className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
              !genreId
                ? "bg-ink-950 text-white dark:bg-vermilion-500"
                : "border border-ink-950/10 dark:border-white/10 bg-white dark:bg-ink-900 text-ink-700 dark:text-zinc-300 hover:border-vermilion-500"
            }`}
          >
            All Genres
          </button>
          {genres.map((g) => {
            const active = String(genreId) === String(g.genreId);
            return (
              <button
                key={g.genreId}
                onClick={() => handleGenreSelect(active ? "" : String(g.genreId))}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-vermilion-500 text-white"
                    : "border border-ink-950/10 dark:border-white/10 bg-white dark:bg-ink-900 text-ink-700 dark:text-zinc-300 hover:border-vermilion-500"
                }`}
              >
                {g.genreName}
              </button>
            );
          })}
        </div>
      </section>

      {/* Search, Filter & View Mode Toolbar */}
      <section className="mx-auto max-w-7xl px-4 pt-4 pb-6 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-ink-950/10 dark:border-white/10 bg-white dark:bg-ink-900 p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500 dark:text-zinc-400" />
              <input
                id="searchInput"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Search films in FrameVault..."
                className="w-full rounded-xl border border-ink-950/10 dark:border-white/10 bg-paper-50 dark:bg-ink-950 py-2.5 pl-10 pr-4 text-sm text-ink-950 dark:text-white placeholder-ink-500 dark:placeholder-zinc-500 focus:border-vermilion-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <select
                id="yearFilter"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                aria-label="Filter by release year"
                className="w-full rounded-xl border border-ink-950/10 dark:border-white/10 bg-paper-50 dark:bg-ink-950 px-3 py-2.5 text-sm text-ink-900 dark:text-zinc-200 focus:border-vermilion-500 focus:outline-none"
              >
                <option value="">All Years</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                id="genreFilter"
                value={genreId}
                onChange={(e) => handleGenreSelect(e.target.value)}
                aria-label="Filter by genre"
                className="w-full rounded-xl border border-ink-950/10 dark:border-white/10 bg-paper-50 dark:bg-ink-950 px-3 py-2.5 text-sm text-ink-900 dark:text-zinc-200 focus:border-vermilion-500 focus:outline-none"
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
                className="w-full rounded-xl border border-ink-950/10 dark:border-white/10 bg-paper-50 dark:bg-ink-950 px-3 py-2.5 text-sm text-ink-900 dark:text-zinc-200 focus:border-vermilion-500 focus:outline-none"
              >
                <option value="rating">Top Rated</option>
                <option value="year_desc">Newest First</option>
                <option value="year_asc">Oldest First</option>
                <option value="title">Title (A–Z)</option>
              </select>
            </div>

            <div className="md:col-span-1 flex items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="Grid View"
                aria-label="Grid View"
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                  viewMode === "grid"
                    ? "border-ink-950 bg-ink-950 text-white dark:border-vermilion-500 dark:bg-vermilion-500"
                    : "border-ink-950/10 dark:border-white/10 text-ink-500 dark:text-zinc-400"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                title="Archive List View"
                aria-label="Archive List View"
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition ${
                  viewMode === "table"
                    ? "border-ink-950 bg-ink-950 text-white dark:border-vermilion-500 dark:bg-vermilion-500"
                    : "border-ink-950/10 dark:border-white/10 text-ink-500 dark:text-zinc-400"
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500 dark:text-zinc-400">
            <span>
              Indexed <strong className="text-ink-950 dark:text-white tabular-nums">{movies.length}</strong>{" "}
              {movies.length === 1 ? "film" : "films"}
            </span>
            {hasFilters && (
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 text-vermilion-500 hover:text-vermilion-600 font-bold"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Catalog Display */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {error ? (
          <div className="rounded-2xl border border-vermilion-500/40 bg-vermilion-500/10 p-8 text-center text-vermilion-500">
            {error}
          </div>
        ) : loading ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[2/3] animate-pulse rounded-2xl bg-paper-200 dark:bg-ink-800"
              />
            ))}
          </div>
        ) : movies.length === 0 ? (
          <div className="rounded-2xl border border-ink-950/10 dark:border-white/10 bg-white dark:bg-ink-900 p-14 text-center">
            <p className="font-display text-2xl font-bold text-ink-950 dark:text-white">
              No films matched your query
            </p>
            <p className="mt-2 text-sm text-ink-500 dark:text-zinc-400">
              Try resetting filters or searching another title.
            </p>
            <button
              onClick={clearFilters}
              className="mt-5 rounded-full bg-vermilion-500 px-5 py-2 text-sm font-bold text-white"
            >
              Show All Films
            </button>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {movies.map((movie) => (
              <MovieCard key={movie.movieId} movie={movie} />
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-ink-950/10 dark:border-white/10 bg-white dark:bg-ink-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ink-950/10 dark:border-white/10 bg-paper-50 dark:bg-ink-950 text-[11px] font-bold uppercase tracking-wider text-ink-500 dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Film</th>
                    <th className="px-4 py-3">Year</th>
                    <th className="px-4 py-3 hidden sm:table-cell">Genres</th>
                    <th className="px-4 py-3 hidden md:table-cell">Runtime</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3 text-right">Vault</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-950/5 dark:divide-white/5">
                  {movies.map((m, idx) => {
                    const saved = watchlistIds.has(m.movieId);
                    return (
                      <tr
                        key={m.movieId}
                        onClick={() => navigate(`/movies/${m.movieId}`)}
                        className="cursor-pointer hover:bg-paper-50 dark:hover:bg-ink-800/60 transition"
                      >
                        <td className="px-4 py-3 text-xs font-semibold text-ink-500 tabular-nums">
                          {String(idx + 1).padStart(2, "0")}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={m.posterUrl}
                              alt={m.title}
                              className="h-12 w-8 rounded object-cover shrink-0"
                            />
                            <span className="font-display font-bold text-ink-950 dark:text-white">
                              {m.title}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 tabular-nums font-semibold text-vermilion-500">
                          {m.releaseYear}
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell text-xs text-ink-500 dark:text-zinc-400">
                          {m.genres?.join(", ")}
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell text-xs tabular-nums text-ink-500 dark:text-zinc-400">
                          {m.runtime ? `${m.runtime}m` : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 font-bold tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-vermilion-500 text-vermilion-500" />
                            {m.averageRating > 0 ? m.averageRating.toFixed(1) : "NR"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (!user) {
                                navigate("/login");
                                return;
                              }
                              await toggleWatchlist(m.movieId);
                            }}
                            className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                              saved
                                ? "border-vermilion-500 bg-vermilion-500 text-white"
                                : "border-ink-950/15 dark:border-white/15 text-ink-700 dark:text-zinc-300 hover:border-vermilion-500"
                            }`}
                          >
                            {saved ? "Saved" : "Save"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
