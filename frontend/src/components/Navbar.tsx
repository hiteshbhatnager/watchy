import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Menu,
  Search,
  Plus,
  LogOut,
  User as UserIcon,
  LayoutDashboard,
  ShieldCheck,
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
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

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
      if (
        `${location.pathname}${location.search}` !== target &&
        (trimmed || location.pathname === "/")
      ) {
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
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-zinc-800 bg-[#0b0b0e]/95 px-4 backdrop-blur-md sm:px-6">
      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white"
          aria-label="Toggle sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link to="/" aria-label="Reelix Home" className="flex items-center">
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
            className="h-10 w-full rounded-l-full border border-zinc-700 bg-zinc-900 pl-4 pr-9 text-sm text-white placeholder-zinc-400 transition-colors focus:border-rose-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                if (location.pathname === "/") navigate("/");
              }}
              aria-label="Clear search"
              className="absolute inset-y-0 right-2.5 flex items-center text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="flex h-10 items-center justify-center rounded-r-full border border-l-0 border-zinc-700 bg-zinc-800 px-4 text-zinc-200 transition-colors hover:bg-zinc-700 hover:text-white sm:px-5"
          aria-label="Search"
        >
          <Search className="h-4 w-4" />
        </button>
      </form>

      <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
        {user ? (
          <>
            <Link
              to="/upload"
              className="flex h-9 items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800/90 px-3.5 text-sm font-medium text-white transition-colors hover:border-zinc-600 hover:bg-zinc-700"
            >
              <Plus className="h-4 w-4 text-rose-400" />
              <span className="hidden sm:inline">Upload</span>
            </Link>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full ring-2 ring-zinc-700 transition-all hover:ring-rose-500"
                aria-label="Account menu"
              >
                <img
                  src={toWebpUrl(user.avatar)}
                  alt={user.fullname}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2.5 w-56 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 py-1.5 shadow-2xl">
                  <div className="border-b border-zinc-800 px-4 py-2.5">
                    <p className="truncate text-sm font-semibold text-white">
                      {user.fullname}
                    </p>
                    <p className="truncate text-xs text-zinc-400">
                      @{user.userName}
                    </p>
                  </div>
                  <Link
                    to={`/c/${user.userName}`}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white"
                  >
                    <UserIcon className="h-4 w-4 text-zinc-400" />
                    Your Channel
                  </Link>
                  <Link
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-zinc-200 transition-colors hover:bg-zinc-800 hover:text-white"
                  >
                    <LayoutDashboard className="h-4 w-4 text-zinc-400" />
                    Creator Studio
                  </Link>
                  {user.role === "admin" && (
                    <Link
                      to="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-300 transition-colors hover:bg-zinc-800 hover:text-rose-200"
                    >
                      <ShieldCheck className="h-4 w-4 text-rose-400" />
                      Admin Panel
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 border-t border-zinc-800 px-4 py-2.5 text-left text-sm text-rose-400 transition-colors hover:bg-zinc-800"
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
            className="flex h-9 items-center rounded-full bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-500"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}
