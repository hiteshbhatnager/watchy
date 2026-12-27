import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { authService } from "../services/auth.service";
import { Logo } from "../components/Logo";
import { PasswordInput } from "../components/PasswordInput";

export function LoginPage() {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/";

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

      const res = await authService.login(payload);
      setUser(res.data.user);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto mt-10 max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-7 shadow-2xl">
      <div className="mb-5 flex justify-center">
        <Logo size="lg" />
      </div>
      <h1 className="text-center text-2xl font-bold text-white">Welcome back</h1>
      <p className="mt-1 text-center text-sm text-zinc-300">
        Sign in with your username or email.
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-red-800 bg-red-950/50 p-3 text-sm text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div>
          <label className="mb-1 block text-sm text-zinc-300">
            Email or Username
          </label>
          <input
            type="text"
            required
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="you@example.com or username"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
          />
        </div>

        <PasswordInput
          label="Password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-rose-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-50"
        >
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-zinc-400">
        Don&apos;t have an account?{" "}
        <Link to="/register" className="text-rose-400 hover:underline">
          Create one
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-zinc-500">
        Administrator?{" "}
        <Link to="/admin/login" className="text-zinc-300 hover:text-white hover:underline">
          Sign in to Admin Portal →
        </Link>
      </p>
    </section>
  );
}
