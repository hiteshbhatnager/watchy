import { useAuth } from "../context/AuthContext";

export function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="flex items-center justify-between border-b px-4 py-3" aria-label="Site header">
      <div className="font-bold">Watchy</div>
      <div>{/* Search bar boilerplate */}</div>
      <div className="flex items-center gap-3">
        {user ? (
          <>
            <span>{user.userName}</span>
            <button type="button" onClick={logout}>
              Logout
            </button>
          </>
        ) : (
          <span>Guest</span>
        )}
      </div>
    </header>
  );
}
