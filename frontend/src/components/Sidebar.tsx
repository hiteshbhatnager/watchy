import { NavLink } from "react-router-dom";
import {
  Home,
  Users,
  History,
  ThumbsUp,
  ListVideo,
  MessageSquare,
  LayoutDashboard,
} from "lucide-react";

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
  return (
    <>
      {open && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 top-16 z-20 bg-black/60 backdrop-blur-xs md:hidden"
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed left-0 top-16 z-20 h-[calc(100vh-4rem)] shrink-0 border-r border-zinc-800/80 bg-[#0f0f0f] px-2 py-4 transition-all duration-200 md:sticky md:h-[calc(100vh-4rem)] ${
          open
            ? "w-56 translate-x-0"
            : "-translate-x-full md:w-16 md:translate-x-0"
        }`}
      >
        <nav className="flex flex-col gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-300 hover:bg-zinc-800/60 hover:text-white"
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className={`truncate ${open ? "inline" : "md:hidden"}`}>
                {label}
              </span>
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
