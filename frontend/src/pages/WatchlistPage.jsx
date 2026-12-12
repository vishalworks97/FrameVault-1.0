import { Bookmark, Clock, Film, Star, Trash2 } from "lucide-react";
import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function WatchlistPage() {
  const { user, watchlist, toggleWatchlist, refreshWatchlist } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.userId) {
      refreshWatchlist(user);
    }
  }, [user, refreshWatchlist]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <div className="rounded-3xl border border-white/10 bg-noir-900 p-10 shadow-cinema">
          <Bookmark className="mx-auto h-10 w-10 text-gold-400" />
          <h1 className="mt-4 font-display text-3xl font-bold text-white">Your Personal Watchlist</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Sign in to bookmark films, calculate total runtime, and curate your viewing queue.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/login"
              className="rounded-full bg-gold-400 px-6 py-2.5 text-sm font-bold text-noir-950"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="rounded-full border border-white/15 px-6 py-2.5 text-sm font-semibold text-zinc-200"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalMinutes = watchlist.reduce((acc, m) => acc + (m.runtime || 0), 0);
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const rated = watchlist.filter((m) => m.averageRating > 0);
  const avgScore =
    rated.length > 0
      ? (rated.reduce((acc, m) => acc + m.averageRating, 0) / rated.length).toFixed(1)
      : "—";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 pb-20 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-400">
            Curated Queue
          </p>
          <h1 className="font-display text-4xl font-extrabold text-white mt-1">
            {user.username}&apos;s Watchlist
          </h1>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/10 bg-noir-900 px-4 py-3 text-center">
            <p className="text-[11px] uppercase tracking-wider text-zinc-400">Films</p>
            <p className="text-xl font-extrabold text-white tabular-nums">{watchlist.length}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-noir-900 px-4 py-3 text-center">
            <p className="text-[11px] uppercase tracking-wider text-zinc-400">Total Runtime</p>
            <p className="text-xl font-extrabold text-gold-300 tabular-nums">
              {hours}h {mins}m
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-noir-900 px-4 py-3 text-center">
            <p className="text-[11px] uppercase tracking-wider text-zinc-400">Avg Score</p>
            <p className="text-xl font-extrabold text-white tabular-nums">{avgScore}</p>
          </div>
        </div>
      </div>

      {watchlist.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-noir-900 p-16 text-center">
          <Film className="mx-auto h-10 w-10 text-zinc-600" />
          <p className="mt-4 font-display text-2xl font-bold text-white">Your watchlist is empty</p>
          <p className="mt-2 text-sm text-zinc-400">
            Browse the catalog and tap the bookmark icon on any film to save it here.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-full bg-gold-400 px-6 py-2.5 text-sm font-bold text-noir-950"
          >
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {watchlist.map((movie) => (
            <div
              key={movie.movieId}
              className="group flex overflow-hidden rounded-2xl border border-white/10 bg-noir-900 hover:border-gold-400/50 transition"
            >
              <div
                onClick={() => navigate(`/movies/${movie.movieId}`)}
                className="w-32 shrink-0 cursor-pointer overflow-hidden bg-noir-850"
              >
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                    <span className="font-semibold text-gold-300 tabular-nums">
                      {movie.releaseYear}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-white">
                      <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
                      {movie.averageRating > 0 ? movie.averageRating.toFixed(1) : "NR"}
                    </span>
                  </div>

                  <h3
                    onClick={() => navigate(`/movies/${movie.movieId}`)}
                    className="mt-1.5 cursor-pointer font-display text-lg font-bold text-white hover:text-gold-300 line-clamp-2"
                  >
                    {movie.title}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                    {movie.runtime && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {movie.runtime}m
                      </span>
                    )}
                    {movie.genres?.slice(0, 2).map((g) => (
                      <span key={g} className="rounded bg-white/5 px-2 py-0.5 text-[11px]">
                        {g}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
                  <button
                    onClick={() => navigate(`/movies/${movie.movieId}`)}
                    className="text-xs font-semibold text-gold-400 hover:text-gold-300"
                  >
                    View Details &rarr;
                  </button>
                  <button
                    onClick={() => toggleWatchlist(movie.movieId)}
                    title="Remove from watchlist"
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs text-zinc-400 hover:border-crimson-500 hover:text-crimson-500 transition"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
