import { NavLink } from "react-router-dom";
import {
  Home,
  Users,
  History,
  ThumbsUp,
  ListVideo,
  MessageSquare,
  LayoutDashboard,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const navItems = [
  { to: "/", label: "Home", icon: Home },
  { to: "/subscriptions", label: "Subscriptions", icon: Users },
  { to: "/tweets", label: "Tweets", icon: MessageSquare },
  { to: "/history", label: "History", icon: History },
  { to: "/liked", label: "Liked Videos", icon: ThumbsUp },
  { to: "/playlists", label: "Playlists", icon: ListVideo },
  { to: "/dashboard", label: "Studio", icon: LayoutDashboard },
];

interface SidebarProps {
  open: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ open, onCloseMobile }: SidebarProps) {
  const { user } = useAuth();
  const items =
    user?.role === "admin"
      ? [...navItems, { to: "/admin", label: "Admin Panel", icon: ShieldCheck }]
      : navItems;

  return (
    <>
      <div
        onClick={onCloseMobile}
        className={`fixed inset-0 top-16 z-20 bg-black/60 backdrop-blur-xs transition-opacity duration-300 md:hidden ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        aria-hidden="true"
      />
      <aside
        className={`fixed left-0 top-16 z-20 h-[calc(100vh-4rem)] shrink-0 overflow-hidden border-r border-zinc-800 bg-[#0b0b0e] px-3 py-4 transition-[width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:sticky ${
          open
            ? "w-60 translate-x-0"
            : "w-60 -translate-x-full md:w-[72px] md:translate-x-0"
        }`}
      >
        <nav className="flex flex-col gap-1.5">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              title={open ? undefined : label}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex h-10 items-center rounded-xl px-3 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? "bg-zinc-800 text-white shadow-xs"
                    : "text-zinc-300 hover:bg-zinc-800/70 hover:text-white"
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span
                className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  open
                    ? "ml-3 max-w-[160px] opacity-100"
                    : "ml-3 max-w-[160px] opacity-100 md:ml-0 md:max-w-0 md:opacity-0"
                }`}
              >
                {label}
              </span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
