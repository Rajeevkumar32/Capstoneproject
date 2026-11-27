import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await API.post("/auth/forgot-password/question", { email });
      setQuestion(res.data.question);
      setStep(2);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not find account");
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await API.post("/auth/forgot-password/reset", {
        email,
        answer,
        new_password: newPassword,
      });
      setSuccess(res.data.message || "Password reset! Redirecting...");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(err.response?.data?.detail || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>🔐 Forgot Password</h1>

      {step === 1 && (
        <form onSubmit={handleEmailSubmit} className="form">
          <p style={{ marginBottom: 12, color: "#cbd5e1" }}>
            Enter your email to reset your password.
          </p>
          <input
            type="email"
            placeholder="Your registered email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {error && <p className="error">{error}</p>}
          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Checking..." : "Continue"}
          </button>
          <p style={{ marginTop: 12, fontSize: 14 }}>
            Remembered it? <Link to="/login">Back to Login</Link>
          </p>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleResetSubmit} className="form">
          <div className="card" style={{ marginTop: 0 }}>
            <p style={{ color: "#94a3b8", fontSize: 13 }}>SECURITY QUESTION</p>
            <p style={{ fontSize: 15, color: "#e2e8f0", fontWeight: 500 }}>
              {question}
            </p>
          </div>

          <input
            type="text"
            placeholder="Your answer"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="New password (min 6 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={6}
          />
          {error && <p className="error">{error}</p>}
          {success && <p className="success">{success}</p>}
          <button type="submit" className="btn" disabled={loading}>
            {loading ? "Resetting..." : "Reset Password"}
          </button>
          <p style={{ marginTop: 12, fontSize: 14 }}>
            <Link to="/login">Back to Login</Link>
          </p>
        </form>
      )}
    </div>
  );
}