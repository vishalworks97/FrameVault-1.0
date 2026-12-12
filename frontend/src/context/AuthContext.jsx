import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("cinema_noir_auth");
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [watchlist, setWatchlist] = useState([]);
  const [watchlistIds, setWatchlistIds] = useState(new Set());

  const refreshWatchlist = useCallback(async (activeUser) => {
    const target = activeUser ?? user;
    if (!target?.userId) {
      setWatchlist([]);
      setWatchlistIds(new Set());
      return;
    }
    try {
      const items = await api.getWatchlist(target.userId);
      setWatchlist(items);
      setWatchlistIds(new Set(items.map((m) => m.movieId)));
    } catch {
      setWatchlist([]);
      setWatchlistIds(new Set());
    }
  }, [user]);

  useEffect(() => {
    refreshWatchlist(user);
  }, [user, refreshWatchlist]);

  const setSession = (userObj) => {
    localStorage.setItem("cinema_noir_auth", JSON.stringify(userObj));
    setUser(userObj);
  };

  const logout = () => {
    localStorage.removeItem("cinema_noir_auth");
    setUser(null);
    setWatchlist([]);
    setWatchlistIds(new Set());
  };

  const toggleWatchlist = async (movieId) => {
    if (!user?.userId) return false;
    const isSaved = watchlistIds.has(movieId);
    const action = isSaved ? "remove" : "add";
    await api.modifyWatchlist(user.userId, movieId, action);
    await refreshWatchlist(user);
    return !isSaved;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        watchlist,
        watchlistIds,
        setSession,
        logout,
        toggleWatchlist,
        refreshWatchlist,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
