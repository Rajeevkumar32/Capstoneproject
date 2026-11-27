import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="home-hero">
      {/* Hero content */}
      <div className="hero-content">
        <h1 className="hero-title">
          🏛️ Civic Open Data & Accountability Dashboard
        </h1>
        <p className="hero-subtitle">
          Report civic issues. Track their status. Analyze public data.
          Hold authorities accountable.
        </p>

        {user ? (
          <div className="hero-welcome">
            <h2>Welcome back, {user.name}! 👋</h2>
            <p>
              You're logged in as <strong>{user.role}</strong>.
            </p>
            <div className="hero-actions">
              {user.role === "citizen" && (
                <Link to="/citizen" className="btn btn-lg">
                  Go to Citizen Dashboard
                </Link>
              )}
              {user.role === "admin" && (
                <Link to="/admin" className="btn btn-lg">
                  Go to Admin Dashboard
                </Link>
              )}
              {(user.role === "analyst" || user.role === "admin") && (
                <Link to="/analyst" className="btn btn-lg">
                  📊 Open Analytics
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="hero-actions">
            <Link to="/signup" className="btn btn-lg">
              Get Started
            </Link>
            <Link to="/login" className="btn btn-secondary btn-lg">
              Login
            </Link>
          </div>
        )}
      </div>

      {/* Feature cards */}
      <div className="hero-features">
        <div className="feature-card">
          <div className="feature-icon">📝</div>
          <h3>Report Issues</h3>
          <p>
            Submit civic complaints with photos and voice notes. Track their
            status from Submitted to Resolved.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">📊</div>
          <h3>Analyze Data</h3>
          <p>
            Upload CSV or Excel files. Get instant quality reports, insights,
            and interactive charts.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">🏢</div>
          <h3>Explore Departments</h3>
          <p>
            Browse open data from Health, Education, Transport, Roads, and
            more — with voice search.
          </p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">🔍</div>
          <h3>Stay Accountable</h3>
          <p>
            Every action is tracked. Admins see activity logs, citizens see
            progress.
          </p>
        </div>
      </div>
    </div>
  );
}