const navItems = [
  "Home",
  "Subscriptions",
  "History",
  "Liked Videos",
  "Playlists",
  "Tweets",
  "Dashboard",
];

export function Sidebar() {
  return (
    <aside className="w-56 border-r p-4">
      <nav className="flex flex-col gap-2">
        {navItems.map((item) => (
          <div key={item} className="rounded px-2 py-1">
            {item}
          </div>
        ))}
      </nav>
    </aside>
  );
}
