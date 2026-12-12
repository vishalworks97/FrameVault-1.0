import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import { AuthProvider } from "./context/AuthContext";
import AuthPage from "./pages/AuthPage";
import BrowsePage from "./pages/BrowsePage";
import DirectoryPage from "./pages/DirectoryPage";
import MovieDetailsPage from "./pages/MovieDetailsPage";
import WatchlistPage from "./pages/WatchlistPage";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-noir-950 text-zinc-100 film-grain flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<BrowsePage />} />
              <Route path="/movies/:id" element={<MovieDetailsPage />} />
              <Route path="/actors" element={<DirectoryPage />} />
              <Route path="/watchlist" element={<WatchlistPage />} />
              <Route path="/login" element={<AuthPage mode="login" />} />
              <Route path="/signup" element={<AuthPage mode="signup" />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <footer className="border-t border-white/10 bg-noir-950 py-6 text-center text-xs text-zinc-500">
            Cinema Noir · Powered by Python FastAPI + SQLite + React &amp; Tailwind CSS
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
