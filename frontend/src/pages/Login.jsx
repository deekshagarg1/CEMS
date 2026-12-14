import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api, { clearAuth, getUploadUrl, notifyAuthChange } from "../services/api";
import "../assets/css/Login.css";

const ROLES = ["student", "faculty", "admin"];

function Login() {
  const navigate = useNavigate();
  const [role, setRole] = useState("student");
  const [formData, setFormData] = useState({ email: "", password: "", name: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      let res;
      if (role === "admin") {
        res = await api.post("/auth/admin/login", {
          name: formData.name,
          password: formData.password,
        });
      } else if (role === "student") {
        res = await api.post("/auth/student/login", {
          email: formData.email,
          password: formData.password,
        });
      } else {
        res = await api.post("/auth/faculty/login", {
          email: formData.email,
          password: formData.password,
        });
      }

      const data = res.data;
      clearAuth();

      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role || role);
      localStorage.setItem("userName", data.name || "");
      if (data.id) localStorage.setItem("userId", String(data.id));
      if (data.email) localStorage.setItem("userEmail", data.email);

      if (data.profile_pic) {
        localStorage.setItem("profilePic", getUploadUrl(data.profile_pic));
      }

      notifyAuthChange();

      const userRole = data.role || role;
      if (userRole === "admin") {
        navigate("/admin/manage-events");
      } else if (userRole === "faculty") {
        navigate("/faculty/my-events");
      } else {
        navigate("/student/registered");
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Login failed. Please check your credentials.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <img src="/mits_logo.png" alt="logo" />
          </div>
        </div>

        <h2 className="auth-title">Welcome Back</h2>
        <p className="auth-subtitle">Sign in to your account to continue</p>

        {/* ROLE TABS */}
        <div className="role-tabs">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              className={`role-tab ${role === r ? "active" : ""}`}
              onClick={() => { setRole(r); setError(""); }}
            >
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>

        {error && (
          <div
            style={{
              background: "#fee2e2",
              color: "#dc2626",
              border: "1px solid #fca5a5",
              borderRadius: 10,
              padding: "10px 14px",
              fontSize: "0.86rem",
              marginBottom: 16,
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleLogin}>
          {role === "admin" ? (
            <div className="field-group">
              <label className="field-label">Admin Name</label>
              <input
                className="field-input"
                type="text"
                name="name"
                value={formData.name}
                placeholder="Admin Name"
                required
                onChange={handleChange}
              />
            </div>
          ) : (
            <div className="field-group">
              <label className="field-label">Email</label>
              <input
                className="field-input"
                type="email"
                name="email"
                value={formData.email}
                placeholder="john.doe@college.edu"
                required
                onChange={handleChange}
              />
            </div>
          )}

          <div className="field-group">
            <div className="field-row">
              <span className="field-label">Password</span>
            </div>
            <input
              className="field-input"
              type="password"
              name="password"
              value={formData.password}
              placeholder="••••••••"
              required
              onChange={handleChange}
            />
          </div>

          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/sign">Create Account</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
