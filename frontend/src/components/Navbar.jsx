import React, { useState, useEffect } from "react";
import "../assets/css/Navbar.css";
import { Link, useNavigate } from "react-router-dom";
import { clearAuth, getToken, getRole, getUserName, notifyAuthChange } from "../services/api";

function Navbar() {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [role, setRole] = useState(() => (getToken() ? getRole() : null));
  const [theme, setTheme] = useState(() =>
    localStorage.getItem("theme") === "dark" ? "dark" : "light"
  );
  const [profilePic, setProfilePic] = useState(() =>
    getToken() ? localStorage.getItem("profilePic") || null : null
  );
  const [userName, setUserName] = useState(() =>
    getToken() ? getUserName() : ""
  );

  // ===== SYNC AUTH STATE =====
  useEffect(() => {
    const checkAuth = () => {
      const token = getToken();
      const storedRole = getRole();
      const pic = localStorage.getItem("profilePic");
      const name = getUserName();

      if (token && storedRole) {
        setRole(storedRole);
        setProfilePic(pic || null);
        setUserName(name || "");
      } else {
        setRole(null);
        setProfilePic(null);
        setUserName("");
      }
    };

    checkAuth();
    window.addEventListener("storage", checkAuth);
    window.addEventListener("authChange", checkAuth);
    return () => {
      window.removeEventListener("storage", checkAuth);
      window.removeEventListener("authChange", checkAuth);
    };
  }, []);

  // ===== SYNC THEME CLASS =====
  useEffect(() => {
    if (theme === "dark") {
      document.body.classList.add("dark");
    } else {
      document.body.classList.remove("dark");
    }
  }, [theme]);

  // ===== TOGGLE THEME =====
  const toggleTheme = () => {
    const next = theme === "light" ? "dark" : "light";
    localStorage.setItem("theme", next);
    setTheme(next);
  };

  // ===== LOGOUT =====
  const handleLogout = () => {
    clearAuth();
    setRole(null);
    setProfilePic(null);
    setUserName("");
    setMenuOpen(false);
    notifyAuthChange();
    navigate("/");
  };

  const isLoggedIn = !!role;
  const initials = userName ? userName.charAt(0).toUpperCase() : "U";

  return (
    <nav className="navbar">
      {/* BRAND */}
      <div className="nav-left" onClick={() => navigate("/")}>
        <div className="nav-logo-icon">
          <img src="/mits_logo.png" alt="logo" />
        </div>
        <span>CEMS</span>
      </div>

      {/* HAMBURGER */}
      <div className="menu-icon" onClick={() => setMenuOpen(!menuOpen)}>
        {menuOpen ? "✕" : "☰"}
      </div>

      {/* RIGHT LINKS */}
      <div className={`nav-right ${menuOpen ? "active" : ""}`}>
        {/* COMMON */}
        <Link to="/" onClick={() => setMenuOpen(false)}>Home</Link>
        <Link to="/events" onClick={() => setMenuOpen(false)}>All Events</Link>
        <Link to="/about" onClick={() => setMenuOpen(false)}>About</Link>
        <Link to="/contact" onClick={() => setMenuOpen(false)}>Contact</Link>

        {/* THEME */}
        <button onClick={toggleTheme} className="theme-btn">
          {theme === "light" ? "🌙 Dark" : "☀️ Light"}
        </button>

        {/* ADMIN */}
        {role === "admin" && (
          <>
            <Link to="/admin/manage-students" onClick={() => setMenuOpen(false)}>Students</Link>
            <Link to="/admin/manage-faculty" onClick={() => setMenuOpen(false)}>Faculty</Link>
            <Link to="/admin/manage-events" onClick={() => setMenuOpen(false)}>Manage Events</Link>
            <Link to="/admin/registrations" onClick={() => setMenuOpen(false)}>Registrations</Link>
          </>
        )}

        {/* STUDENT */}
        {role === "student" && (
          <>
            <Link to="/student/registered" onClick={() => setMenuOpen(false)}>Registered Events</Link>
            <Link to="/student/certificates" onClick={() => setMenuOpen(false)}>Certificates</Link>
          </>
        )}

        {/* FACULTY */}
        {role === "faculty" && (
          <>
            <Link to="/faculty/create-event" onClick={() => setMenuOpen(false)}>Create Event</Link>
            <Link to="/faculty/my-events" onClick={() => setMenuOpen(false)}>My Events</Link>
          </>
        )}

        {/* AUTH */}
        {!isLoggedIn ? (
          <div className="auth-buttons">
            <Link to="/login" className="btn login" onClick={() => setMenuOpen(false)}>Login</Link>
            <Link to="/sign" className="btn signup" onClick={() => setMenuOpen(false)}>Register</Link>
          </div>
        ) : (
          <>
            <Link to="/profile" className="nav-profile" onClick={() => setMenuOpen(false)}>
              {profilePic ? (
                <img src={profilePic} alt="Profile" onError={(e) => { e.target.style.display = "none"; }} />
              ) : (
                <div className="nav-avatar-placeholder">{initials}</div>
              )}
              <span>{userName || "Profile"}</span>
            </Link>
            <button onClick={handleLogout} className="btn logout">
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
