import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Menu,
  Search,
  Upload,
  LogOut,
  User as UserIcon,
  LayoutDashboard,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Logo } from "./Logo";
import { toWebpUrl } from "../utils/format";

interface NavbarProps {
  onToggleSidebar: () => void;
}

export function Navbar({ onToggleSidebar }: NavbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(urlQuery);
  const [menuOpen, setMenuOpen] = useState(false);
  const isFirstRender = useRef(true);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  // Debounce search input so requests don't fire on every keystroke
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (location.pathname !== "/" && !query.trim()) {
      return;
    }

    const timer = window.setTimeout(() => {
      const trimmed = query.trim();
      const target = trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/";
      if (`${location.pathname}${location.search}` !== target && (trimmed || location.pathname === "/")) {
        navigate(target, { replace: location.pathname === "/" });
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [query, location.pathname, location.search, navigate]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : "/");
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-zinc-800/80 bg-[#0f0f0f]/95 px-3 backdrop-blur sm:px-4">
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-full p-2 text-zinc-300 transition-colors hover:bg-zinc-800"
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link to="/" aria-label="Watchy Home">
          <Logo />
        </Link>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex w-full max-w-xl items-center"
      >
        <div className="relative flex-1">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos..."
            className="w-full rounded-l-full border border-zinc-700 bg-zinc-900 py-2 pl-4 pr-8 text-sm text-zinc-100 placeholder-zinc-400 focus:border-rose-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                if (location.pathname === "/") navigate("/");
              }}
              aria-label="Clear search"
              className="absolute inset-y-0 right-2 flex items-center text-zinc-400 hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="rounded-r-full border border-l-0 border-zinc-700 bg-zinc-800 px-4 py-2 text-zinc-200 transition-colors hover:bg-zinc-700 sm:px-5"
          aria-label="Search"
        >
          <Search className="h-5 w-5" />
        </button>
      </form>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        {user ? (
          <>
            <Link
              to="/upload"
              className="flex items-center gap-2 rounded-full bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-100 transition-colors hover:bg-zinc-700 sm:px-3.5"
            >
              <Upload className="h-4 w-4" />
              <span className="hidden sm:inline">Create</span>
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center rounded-full p-0.5 ring-1 ring-zinc-700 transition-all hover:ring-rose-500"
                aria-label="Account menu"
              >
                <img
                  src={toWebpUrl(user.avatar)}
                  alt={user.fullname}
                  loading="lazy"
                  decoding="async"
                  className="h-8 w-8 rounded-full object-cover"
                />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl border border-zinc-800 bg-zinc-900 py-2 shadow-xl">
                  <div className="border-b border-zinc-800 px-4 py-2">
                    <p className="truncate text-sm font-semibold">{user.fullname}</p>
                    <p className="truncate text-xs text-zinc-400">@{user.userName}</p>
                  </div>
                  <Link
                    to={`/c/${user.userName}`}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
                  >
                    <UserIcon className="h-4 w-4" />
                    Your Channel
                  </Link>
                  <Link
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-zinc-200 hover:bg-zinc-800"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Creator Studio
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-red-400 hover:bg-zinc-800"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <Link
            to="/login"
            className="rounded-full border border-zinc-700 px-3.5 py-1.5 text-sm font-medium text-rose-400 transition-colors hover:border-rose-500 hover:bg-zinc-800 sm:px-4"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
