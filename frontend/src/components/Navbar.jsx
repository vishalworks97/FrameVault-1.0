import { Bookmark, Clapperboard, Film, LogOut, Menu, User, Users, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, watchlistIds, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 whitespace-nowrap text-sm font-semibold transition-colors ${
      isActive ? "text-gold-400" : "text-zinc-400 hover:text-zinc-100"
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-noir-950/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6 lg:gap-8">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5 whitespace-nowrap">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-400/15 border border-gold-400/30 text-gold-400 group-hover:bg-gold-400 group-hover:text-noir-950 transition">
              <Clapperboard className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-white">
              CINEMA <span className="italic text-gold-400">NOIR</span>
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            <NavLink to="/" end className={linkClass}>
              <Film className="h-4 w-4" />
              Browse Catalog
            </NavLink>
            <NavLink to="/actors" className={linkClass}>
              <Users className="h-4 w-4" />
              Cast & Directors
            </NavLink>
            <NavLink to="/watchlist" className={linkClass}>
              <Bookmark className="h-4 w-4" />
              Watchlist
              {user && watchlistIds.size > 0 && (
                <span className="rounded-full bg-gold-400/20 px-2 py-0.5 text-xs font-bold text-gold-300">
                  {watchlistIds.size}
                </span>
              )}
            </NavLink>
          </nav>
        </div>

        <div className="hidden lg:flex shrink-0 items-center gap-3 whitespace-nowrap">
          {user ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-noir-850 px-3.5 py-1.5 text-sm">
                <User className="h-4 w-4 text-gold-400" />
                <span className="font-semibold text-zinc-100">{user.username}</span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-noir-850 px-4 py-1.5 text-sm font-medium text-zinc-300 hover:border-crimson-500/60 hover:text-crimson-500 transition"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold text-zinc-200 hover:border-gold-400 hover:text-gold-300 transition"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="rounded-full bg-gold-400 px-4 py-1.5 text-sm font-bold text-noir-950 shadow-goldGlow hover:bg-gold-300 transition"
              >
                Join Archive
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="lg:hidden rounded-lg border border-white/10 p-2 text-zinc-300 hover:text-white"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-noir-900 px-4 py-4 space-y-3">
          <div className="flex flex-col gap-3">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className={linkClass}>
              <Film className="h-4 w-4" /> Browse Catalog
            </NavLink>
            <NavLink to="/actors" onClick={() => setMobileOpen(false)} className={linkClass}>
              <Users className="h-4 w-4" /> Cast & Directors
            </NavLink>
            <NavLink to="/watchlist" onClick={() => setMobileOpen(false)} className={linkClass}>
              <Bookmark className="h-4 w-4" /> Watchlist
            </NavLink>
          </div>
          <div className="pt-3 border-t border-white/10 flex items-center gap-3">
            {user ? (
              <>
                <span className="text-sm font-semibold text-gold-300">{user.username}</span>
                <button
                  onClick={handleLogout}
                  className="ml-auto rounded-full border border-white/15 px-4 py-1.5 text-xs font-semibold text-zinc-200"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full border border-white/15 px-4 py-1.5 text-sm font-semibold"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-full bg-gold-400 px-4 py-1.5 text-sm font-bold text-noir-950"
                >
                  Join Archive
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
