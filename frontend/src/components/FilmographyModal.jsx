import { Film, Star, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";

export default function FilmographyModal({ person, role, onClose }) {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!person) return;
    let active = true;
    setLoading(true);
    setError("");
    const loader =
      role === "director"
        ? api.getDirectorMovies(person.directorId)
        : api.getActorMovies(person.actorId);

    loader
      .then((data) => {
        if (active) setMovies(data);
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
  }, [person, role]);

  if (!person) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl border border-white/15 bg-noir-900 shadow-cinema flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4 bg-noir-850">
          <div className="flex items-center gap-3">
            {person.photoUrl ? (
              <img
                src={person.photoUrl}
                alt={person.fullName}
                className="h-12 w-12 rounded-full object-cover border border-gold-400/40"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold-400/15 border border-gold-400/30 text-gold-400">
                <Film className="h-5 w-5" />
              </div>
            )}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-gold-400">
                {role === "director" ? "Director Filmography" : "Actor Filmography"}
              </p>
              <h2 className="font-display text-2xl font-bold text-white">{person.fullName}</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-white/10 p-2 text-zinc-400 hover:border-gold-400 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {loading ? (
            <p className="py-12 text-center text-zinc-400">Loading filmography...</p>
          ) : error ? (
            <p className="py-12 text-center text-crimson-500">{error}</p>
          ) : movies.length === 0 ? (
            <p className="py-12 text-center text-zinc-400">No films found in archive.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {movies.map((m) => (
                <div
                  key={m.movieId}
                  onClick={() => {
                    onClose();
                    navigate(`/movies/${m.movieId}`);
                  }}
                  className="group cursor-pointer rounded-xl border border-white/10 bg-noir-850 overflow-hidden hover:border-gold-400/60 transition"
                >
                  <div className="aspect-[2/3] overflow-hidden relative">
                    <img
                      src={m.posterUrl}
                      alt={m.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/80 px-2 py-0.5 text-[11px] font-bold text-white">
                      <Star className="h-3 w-3 fill-gold-400 text-gold-400" />
                      {m.averageRating > 0 ? m.averageRating.toFixed(1) : "NR"}
                    </div>
                  </div>
                  <div className="p-3">
                    <p className="text-sm font-bold text-white line-clamp-1 group-hover:text-gold-300">
                      {m.title}
                    </p>
                    <p className="text-xs text-zinc-400 mt-0.5">{m.releaseYear}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
