import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          🏛️ Civic Dashboard
        </Link>

        <div className="navbar-links">
          <Link to="/" className="navbar-link">Home</Link>

          {user?.role === "citizen" && (
            <Link to="/citizen" className="navbar-link">Citizen</Link>
          )}

          {user?.role === "admin" && (
            <Link to="/admin" className="navbar-link">Admin</Link>
          )}

          {(user?.role === "analyst" || user?.role === "admin") && (
            <Link to="/analyst" className="navbar-link">Analytics</Link>
          )}

          {user ? (
            <div className="navbar-user">
              <span className="navbar-username">
                👤 {user.name}
                <span className="navbar-role">({user.role})</span>
              </span>
              <button onClick={handleLogout} className="btn btn-danger btn-sm">
                Logout
              </button>
            </div>
          ) : (
            <div className="navbar-auth">
              <Link to="/login" className="btn btn-sm">Login</Link>
              <Link to="/signup" className="btn btn-sm">Sign Up</Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}