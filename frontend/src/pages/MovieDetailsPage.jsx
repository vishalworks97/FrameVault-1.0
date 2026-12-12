import { ArrowLeft, Bookmark, Check, Clock, Edit3, Film, Star, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import FilmographyModal from "../components/FilmographyModal";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function MovieDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, watchlistIds, toggleWatchlist, refreshWatchlist } = useAuth();

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [rating, setRating] = useState(8.5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editRating, setEditRating] = useState(8.5);
  const [editComment, setEditComment] = useState("");

  const [modalTarget, setModalTarget] = useState(null);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getMovieDetails(id);
      setDetails(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center text-zinc-400">
        Loading film archive...
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-xl font-bold text-crimson-500">{error || "Movie not found"}</p>
        <Link to="/" className="mt-6 inline-block rounded-full bg-gold-400 px-5 py-2 text-sm font-bold text-noir-950">
          Back to Catalog
        </Link>
      </div>
    );
  }

  const { movie, actors, directors, genres, reviews, averageRating, reviewCount } = details;
  const inWatchlist = watchlistIds.has(movie.movieId);
  const userHasReviewed = user ? reviews.some((r) => r.userId === user.userId) : false;

  const handleToggleWatchlist = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    await toggleWatchlist(movie.movieId);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }
    setReviewError("");
    setSubmitting(true);
    try {
      await api.addReview(user.userId, movie.movieId, Number(rating), comment);
      setComment("");
      await Promise.all([loadDetails(), refreshWatchlist()]);
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (rev) => {
    setEditingId(rev.reviewId);
    setEditRating(rev.rating);
    setEditComment(rev.comment);
  };

  const handleSaveEdit = async (reviewId) => {
    try {
      await api.updateReview(reviewId, Number(editRating), editComment);
      setEditingId(null);
      await Promise.all([loadDetails(), refreshWatchlist()]);
    } catch (err) {
      setReviewError(err.message);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await api.deleteReview(reviewId);
      await Promise.all([loadDetails(), refreshWatchlist()]);
    } catch (err) {
      setReviewError(err.message);
    }
  };

  return (
    <div className="min-h-screen pb-20">
      {/* Backdrop Header */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25 blur-md scale-105"
          style={{ backgroundImage: `url(${movie.posterUrl})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-noir-950/70 via-noir-950/85 to-noir-950" />

        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate(-1)}
            className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-noir-900/70 px-4 py-1.5 text-xs font-semibold text-zinc-200 hover:border-gold-400 hover:text-gold-300 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>

          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="md:col-span-4">
              <div className="overflow-hidden rounded-2xl border border-white/15 bg-noir-900 shadow-cinema">
                <img src={movie.posterUrl} alt={movie.title} className="w-full h-auto object-cover" />
              </div>
            </div>

            <div className="md:col-span-8 flex flex-col justify-center space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                {genres.map((g) => (
                  <span
                    key={g.genreId}
                    className="rounded-full border border-gold-400/25 bg-gold-400/10 px-3 py-1 text-xs font-semibold text-gold-300"
                  >
                    {g.genreName}
                  </span>
                ))}
              </div>

              <h1 className="font-display text-4xl font-extrabold text-white sm:text-5xl">
                {movie.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-noir-850 px-3.5 py-1.5 font-bold text-white">
                  <Star className="h-4 w-4 fill-gold-400 text-gold-400" />
                  <span className="tabular-nums">
                    {averageRating > 0 ? averageRating.toFixed(1) : "NR"}
                  </span>
                  <span className="text-xs font-normal text-zinc-400">
                    ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
                  </span>
                </span>
                <span className="tabular-nums font-semibold text-gold-300">{movie.releaseYear}</span>
                {movie.runtime && (
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="h-4 w-4 text-zinc-400" /> {movie.runtime} min
                  </span>
                )}
                {movie.contentRating && (
                  <span className="rounded border border-white/20 px-2.5 py-0.5 text-xs font-bold">
                    {movie.contentRating}
                  </span>
                )}
              </div>

              <p className="text-base leading-relaxed text-zinc-300">{movie.description}</p>

              {/* Directors */}
              {directors.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-zinc-400">Directed by:</span>
                  {directors.map((d) => (
                    <button
                      key={d.directorId}
                      onClick={() => setModalTarget({ person: d, role: "director" })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-noir-850 px-3 py-1 font-semibold text-white hover:border-gold-400 hover:text-gold-300 transition"
                    >
                      <Film className="h-3.5 w-3.5 text-gold-400" />
                      {d.fullName}
                    </button>
                  ))}
                </div>
              )}

              <div className="pt-2">
                <button
                  id="watchlistToggleBtn"
                  onClick={handleToggleWatchlist}
                  className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition ${
                    inWatchlist
                      ? "border border-crimson-500/60 bg-crimson-500/15 text-crimson-500 hover:bg-crimson-500 hover:text-white"
                      : "bg-gold-400 text-noir-950 shadow-goldGlow hover:bg-gold-300"
                  }`}
                >
                  {inWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                  {inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Cast Section */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-baseline justify-between">
          <h2 className="font-display text-2xl font-bold text-white">Featured Cast</h2>
          <span className="text-xs text-zinc-400">Click any actor to view filmography</span>
        </div>
        {actors.length === 0 ? (
          <p className="text-sm text-zinc-400">No cast members credited.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6">
            {actors.map((actor) => (
              <button
                key={actor.actorId}
                onClick={() => setModalTarget({ person: actor, role: "actor" })}
                className="group flex flex-col items-center rounded-2xl border border-white/10 bg-noir-900 p-4 text-center hover:border-gold-400/50 transition"
              >
                <div className="mb-3 h-20 w-20 overflow-hidden rounded-full border-2 border-white/10 group-hover:border-gold-400 transition">
                  <img
                    src={actor.photoUrl}
                    alt={actor.fullName}
                    className="h-full w-full object-cover grayscale group-hover:grayscale-0 transition duration-300"
                  />
                </div>
                <span className="text-sm font-bold text-white group-hover:text-gold-300 line-clamp-2">
                  {actor.fullName}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Reviews Section */}
      <section className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Review Submission Form */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/10 bg-noir-900 p-6">
              <h2 className="font-display text-2xl font-bold text-white">Critique & Rate</h2>
              <p className="mt-1 text-xs text-zinc-400">
                One review per member keeps Cinema Noir ratings authentic.
              </p>

              {!user ? (
                <div className="mt-6 rounded-xl border border-white/10 bg-noir-950 p-5 text-center">
                  <p className="text-sm text-zinc-300">Sign in to write a review for this film.</p>
                  <Link
                    to="/login"
                    className="mt-4 inline-block rounded-full bg-gold-400 px-5 py-2 text-sm font-bold text-noir-950"
                  >
                    Sign In to Review
                  </Link>
                </div>
              ) : userHasReviewed ? (
                <div className="mt-6 rounded-xl border border-gold-400/30 bg-gold-400/10 p-4 text-sm text-gold-300">
                  You have already reviewed this film. You can edit or delete your review in the list.
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="mt-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-zinc-300 mb-2">
                      <label htmlFor="ratingSlider">Your Score</label>
                      <span className="rounded-full bg-gold-400/15 px-2.5 py-0.5 text-sm font-bold text-gold-300 tabular-nums">
                        {Number(rating).toFixed(1)} / 10.0
                      </span>
                    </div>
                    <input
                      id="ratingSlider"
                      type="range"
                      min="1.0"
                      max="10.0"
                      step="0.1"
                      value={rating}
                      onChange={(e) => setRating(e.target.value)}
                      className="w-full accent-gold-400 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label htmlFor="commentInput" className="block text-xs font-semibold text-zinc-300 mb-2">
                      Your Critique
                    </label>
                    <textarea
                      id="commentInput"
                      rows={4}
                      required
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Share your perspective on direction, cinematography, and performances..."
                      className="w-full rounded-xl border border-white/10 bg-noir-950 p-3 text-sm text-white placeholder-zinc-500 focus:border-gold-400 focus:outline-none"
                    />
                  </div>

                  {reviewError && <p className="text-xs text-crimson-500">{reviewError}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-full bg-gold-400 py-2.5 text-sm font-bold text-noir-950 hover:bg-gold-300 transition disabled:opacity-50"
                  >
                    {submitting ? "Publishing..." : "Publish Review"}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Community Reviews Feed */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">
              Community Reviews ({reviews.length})
            </h2>

            {reviews.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-noir-900 p-10 text-center text-sm text-zinc-400">
                No reviews yet. Be the first critic to weigh in.
              </div>
            ) : (
              reviews.map((r) => {
                const isMine = user && user.userId === r.userId;
                const isEditing = editingId === r.reviewId;

                return (
                  <div
                    key={r.reviewId}
                    className="rounded-2xl border border-white/10 bg-noir-900 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-400/15 border border-gold-400/30 text-sm font-bold text-gold-300">
                          {r.username[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">{r.username}</p>
                          <p className="text-[11px] text-zinc-500">{r.reviewDate}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-full bg-noir-950 border border-white/10 px-2.5 py-1 text-xs font-bold text-white">
                          <Star className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
                          {r.rating.toFixed(1)}
                        </span>
                        {isMine && !isEditing && (
                          <>
                            <button
                              onClick={() => startEdit(r)}
                              title="Edit review"
                              className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:border-gold-400 hover:text-gold-300"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteReview(r.reviewId)}
                              title="Delete review"
                              className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:border-crimson-500 hover:text-crimson-500"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-3 pt-2">
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min="1.0"
                            max="10.0"
                            step="0.1"
                            value={editRating}
                            onChange={(e) => setEditRating(e.target.value)}
                            className="flex-1 accent-gold-400"
                          />
                          <span className="text-xs font-bold text-gold-300 tabular-nums">
                            {Number(editRating).toFixed(1)}
                          </span>
                        </div>
                        <textarea
                          rows={3}
                          value={editComment}
                          onChange={(e) => setEditComment(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-noir-950 p-3 text-sm text-white"
                        />
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => setEditingId(null)}
                            className="rounded-full border border-white/15 px-4 py-1.5 text-xs font-semibold text-zinc-300"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleSaveEdit(r.reviewId)}
                            className="rounded-full bg-gold-400 px-4 py-1.5 text-xs font-bold text-noir-950"
                          >
                            Save Changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm leading-relaxed text-zinc-300">{r.comment}</p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {modalTarget && (
        <FilmographyModal
          person={modalTarget.person}
          role={modalTarget.role}
          onClose={() => setModalTarget(null)}
        />
      )}
    </div>
  );
}
