import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-zinc-400">
        Verifying admin session...
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate to="/admin/login" state={{ from: location.pathname }} replace />
    );
  }

  if (user.role !== "admin") {
    return (
      <div className="mx-auto mt-12 max-w-md rounded-2xl border border-red-900/70 bg-zinc-900 p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-950 text-red-400">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h2 className="text-lg font-bold text-white">Access Denied</h2>
        <p className="mt-1.5 text-sm text-zinc-300">
          Administrator privileges are required to view this control panel.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            to="/"
            className="rounded-lg bg-zinc-800 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            Back Home
          </Link>
          <Link
            to="/admin/login"
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-500"
          >
            Admin Login
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
