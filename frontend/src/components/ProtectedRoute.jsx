import { Navigate, useNavigate } from "react-router-dom";
import { getToken, getRole } from "../services/api";
import "../assets/css/pages.css";

function ProtectedRoute({ allowedRoles, children }) {
  const navigate = useNavigate();
  const token = getToken();
  const role = getRole();

  if (!token || !role) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return (
      <div className="page-wrapper">
        <div className="content-card">
          <div className="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <h3>Access Denied</h3>
            <p>You do not have permission to view this page.</p>
            <button className="btn-primary" style={{ marginTop: 8 }} onClick={() => navigate("/")}>
              Go to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
