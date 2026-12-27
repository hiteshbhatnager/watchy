import { useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";

export function Layout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true
  );
  const location = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-[#0f0f0f] text-zinc-100">
      <Navbar onToggleSidebar={() => setSidebarOpen((prev) => !prev)} />
      <div className="flex flex-1">
        <Sidebar
          open={sidebarOpen}
          onCloseMobile={() => {
            if (window.innerWidth < 768) setSidebarOpen(false);
          }}
        />
        <main className="min-w-0 flex-1 p-4 sm:p-6">
          <div key={location.pathname} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
