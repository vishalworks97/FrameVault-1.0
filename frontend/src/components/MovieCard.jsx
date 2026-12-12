import { Bookmark, Check, Clock, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function MovieCard({ movie }) {
  const navigate = useNavigate();
  const { user, watchlistIds, toggleWatchlist } = useAuth();
  const inWatchlist = watchlistIds.has(movie.movieId);

  const handleWatchlistClick = async (e) => {
    e.stopPropagation();
    if (!user) {
      navigate("/login");
      return;
    }
    await toggleWatchlist(movie.movieId);
  };

  return (
    <article
      onClick={() => navigate(`/movies/${movie.movieId}`)}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-noir-900 transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/50 hover:shadow-goldGlow cursor-pointer"
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-noir-850">
        <img
          src={movie.posterUrl}
          alt={movie.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-noir-950 via-noir-950/20 to-transparent opacity-85" />

        {/* Rating Badge */}
        <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-noir-950/85 backdrop-blur-md border border-white/10 px-2.5 py-1 text-xs font-bold">
          <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
          <span className="tabular-nums text-white">
            {movie.averageRating > 0 ? movie.averageRating.toFixed(1) : "NR"}
          </span>
        </div>

        {/* Watchlist Quick Button */}
        <button
          type="button"
          onClick={handleWatchlistClick}
          title={inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
          className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${
            inWatchlist
              ? "border-gold-400 bg-gold-400 text-noir-950"
              : "border-white/20 bg-noir-950/75 text-zinc-200 hover:border-gold-400 hover:text-gold-400"
          }`}
        >
          {inWatchlist ? <Check className="h-4 w-4 stroke-[2.5]" /> : <Bookmark className="h-4 w-4" />}
        </button>

        {/* Bottom Overlay Metadata */}
        <div className="absolute inset-x-0 bottom-0 p-4">
          <div className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
            <span className="tabular-nums text-gold-300">{movie.releaseYear}</span>
            {movie.runtime && (
              <>
                <span className="text-zinc-600">•</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="h-3 w-3 text-zinc-400" />
                  {movie.runtime}m
                </span>
              </>
            )}
            {movie.contentRating && (
              <span className="ml-auto rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-300">
                {movie.contentRating}
              </span>
            )}
          </div>

          <h3 className="font-display text-base font-bold leading-snug text-white line-clamp-1 group-hover:text-gold-300 transition-colors">
            {movie.title}
          </h3>

          {movie.genres?.length > 0 && (
            <p className="mt-1 text-[11px] text-zinc-400 line-clamp-1">
              {movie.genres.slice(0, 3).join(" · ")}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
