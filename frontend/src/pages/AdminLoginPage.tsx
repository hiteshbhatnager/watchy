import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { adminService } from "../services/admin.service";
import { PasswordInput } from "../components/PasswordInput";

export function AdminLoginPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const trimmed = identifier.trim();
      const payload = trimmed.includes("@")
        ? { email: trimmed, password }
        : { userName: trimmed, password };

      const res = await adminService.login(payload);
      setUser(res.data.user);
      navigate("/admin", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto mt-10 max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-7 shadow-2xl">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/15 text-rose-400">
        <ShieldCheck className="h-6 w-6" />
      </div>

      <h1 className="text-center text-2xl font-bold text-white">
        Admin Portal
      </h1>
      <p className="mt-1 text-center text-sm text-zinc-300">
        Sign in with an administrator account. Only existing admins can add new admins.
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-red-800 bg-red-950/60 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm text-zinc-300">
            Admin Email or Username
          </label>
          <input
            type="text"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="admin@example.com or username"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
          />
        </div>

        <PasswordInput
          label="Admin Password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter admin password"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50"
        >
          {submitting ? "Signing in..." : "Sign In to Admin Panel"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-zinc-400">
        Standard user?{" "}
        <Link to="/login" className="text-rose-400 hover:underline">
          Go to user login
        </Link>
      </p>
    </section>
  );
}
