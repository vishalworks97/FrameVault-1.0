import { Clapperboard, Eye, EyeOff, Sparkles } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function AuthPage({ mode = "login" }) {
  const isSignup = mode === "signup";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { setSession } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const userObj = isSignup
        ? await api.signup(username, password)
        : await api.login(username, password);
      setSession(userObj);
      navigate("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemoAccount = () => {
    setUsername("noir_critic");
    setPassword("cinema123");
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-72px)] max-w-5xl items-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-white/10 bg-noir-900 shadow-cinema md:grid-cols-12">
        {/* Editorial Left Panel */}
        <div className="relative flex flex-col justify-between bg-noir-850 p-8 md:col-span-5 border-b md:border-b-0 md:border-r border-white/10">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-400/30 bg-gold-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-gold-300">
              <Clapperboard className="h-3.5 w-3.5" />
              Cinema Noir
            </div>
            <h1 className="mt-5 font-display text-3xl font-extrabold text-white">
              {isSignup ? "Director's Cut Membership" : "Welcome Back to the Archive"}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-zinc-400">
              {isSignup
                ? "Create your account to rate films on a 10-point scale, publish critiques, and curate your private watchlist."
                : "Sign in to manage your personal watchlist, publish movie reviews, and explore cast filmographies."}
            </p>
          </div>

          {!isSignup && (
            <div className="mt-8 rounded-2xl border border-white/10 bg-noir-900 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-gold-300">
                <Sparkles className="h-3.5 w-3.5" /> Demo Account Available
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                User: <code className="text-zinc-200">noir_critic</code> · Pass:{" "}
                <code className="text-zinc-200">cinema123</code>
              </p>
              <button
                type="button"
                onClick={fillDemoAccount}
                className="mt-3 rounded-full border border-gold-400/40 px-3.5 py-1 text-xs font-semibold text-gold-300 hover:bg-gold-400 hover:text-noir-950 transition"
              >
                Use Demo Credentials
              </button>
            </div>
          )}
        </div>

        {/* Form Panel */}
        <div className="p-8 sm:p-10 md:col-span-7 flex flex-col justify-center">
          <h2 className="font-display text-2xl font-bold text-white">
            {isSignup ? "Create Account" : "Sign In"}
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            {isSignup ? "Already a member?" : "New to Cinema Noir?"}{" "}
            <Link
              to={isSignup ? "/login" : "/signup"}
              className="font-semibold text-gold-400 hover:underline"
            >
              {isSignup ? "Sign in here" : "Create an account"}
            </Link>
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="usernameInput" className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
                Username
              </label>
              <input
                id="usernameInput"
                type="text"
                required
                minLength={3}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. noir_critic"
                className="w-full rounded-xl border border-white/10 bg-noir-950 px-4 py-3 text-sm text-white placeholder-zinc-500 focus:border-gold-400 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="passwordInput" className="block text-xs font-bold uppercase tracking-wider text-zinc-300 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="passwordInput"
                  type={showPw ? "text" : "password"}
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 4 characters"
                  className="w-full rounded-xl border border-white/10 bg-noir-950 px-4 py-3 pr-11 text-sm text-white placeholder-zinc-500 focus:border-gold-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200"
                >
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-crimson-500/40 bg-crimson-500/10 px-4 py-2.5 text-xs font-medium text-crimson-500">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-gold-400 py-3 text-sm font-bold text-noir-950 shadow-goldGlow hover:bg-gold-300 transition disabled:opacity-50"
            >
              {loading
                ? isSignup
                  ? "Creating Account..."
                  : "Signing In..."
                : isSignup
                  ? "Create Account"
                  : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
