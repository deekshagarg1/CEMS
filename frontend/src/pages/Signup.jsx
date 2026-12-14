import "../assets/css/Signup.css";
import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../services/api";

const UserIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="8" r="4" stroke="#9ca3af" strokeWidth="1.5" />
    <path d="M4 20c0-4 3.582-7 8-7s8 3 8 7" stroke="#9ca3af" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

function Signup() {
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [role, setRole] = useState("student");
  const [profileFile, setProfileFile] = useState(null);
  const [profilePreview, setProfilePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirm_password: "",
    enrollment_no: "",
    course: "",
    semester: "",
    designation: "",
  });

  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
    setServerError("");
  };

  const handleProfilePic = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setServerError("Only image files are allowed for profile pictures.");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setServerError("Profile picture must be smaller than 3MB.");
      return;
    }

    setProfileFile(file);

    const reader = new FileReader();
    reader.onloadend = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX = 200;
        let { width, height } = img;
        if (width > height) {
          if (width > MAX) { height = (height * MAX) / width; width = MAX; }
        } else {
          if (height > MAX) { width = (width * MAX) / height; height = MAX; }
        }
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        setProfilePreview(canvas.toDataURL("image/jpeg", 0.7));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const validateForm = () => {
    const newErrors = {};

    const nameRegex = /^[A-Za-z\s]+$/;
    if (!formData.name.trim() || !nameRegex.test(formData.name.trim())) {
      newErrors.name = "Name can only contain letters and spaces.";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim() || !emailRegex.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }

    const passwordRegex = /^[A-Z](?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{7,}$/;
    if (!passwordRegex.test(formData.password)) {
      newErrors.password =
        "Must start with a capital letter, include a small letter, number, and special character (Min 8).";
    }

    if (formData.password !== formData.confirm_password) {
      newErrors.confirm_password = "Passwords do not match.";
    }

    if (role === "student") {
      const enrollmentRegex = /^[A-Za-z0-9]+$/;
      if (!formData.enrollment_no.trim() || !enrollmentRegex.test(formData.enrollment_no.trim())) {
        newErrors.enrollment_no = "Enrollment number can only contain letters and numbers.";
      }
      if (!formData.course.trim()) {
        newErrors.course = "Course is required.";
      }
      const sem = Number(formData.semester);
      if (!formData.semester || !Number.isInteger(sem) || sem < 1 || sem > 12) {
        newErrors.semester = "Semester must be a number between 1 and 12.";
      }
    }

    if (role === "faculty" && !formData.designation.trim()) {
      newErrors.designation = "Designation is required.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setServerError("");

    if (!validateForm()) return;

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("name", formData.name.trim());
      fd.append("email", formData.email.trim());
      fd.append("password", formData.password);

      if (role === "student") {
        fd.append("enrollment_no", formData.enrollment_no.trim());
        fd.append("course", formData.course.trim());
        fd.append("semester", String(Number(formData.semester)));
      }
      if (role === "faculty") {
        fd.append("designation", formData.designation.trim());
      }

      if (profileFile) {
        fd.append("profile_pic", profileFile);
      }

      const url = role === "student" ? "/auth/student/register" : "/auth/faculty/register";

      await api.post(url, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      alert("Registered Successfully! Please sign in.");
      navigate("/login");
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.sqlMessage ||
        err.message ||
        "Signup failed";
      setServerError(msg);
    } finally {
      setLoading(false);
    }
  };

  const errorStyle = { color: "red", fontSize: "12px", marginTop: "4px", display: "block" };

  return (
    <div className="signup-page">
      <div className="signup-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <img src="/mits_logo.png" alt="logo" />
          </div>
        </div>

        <h2 className="auth-title">Create Account</h2>
        <p className="auth-subtitle">Join our event management platform</p>

        <div className="role-tabs">
          <button
            type="button"
            className={`role-tab ${role === "student" ? "active" : ""}`}
            onClick={() => { setRole("student"); setErrors({}); setServerError(""); }}
          >
            Student
          </button>
          <button
            type="button"
            className={`role-tab ${role === "faculty" ? "active" : ""}`}
            onClick={() => { setRole("faculty"); setErrors({}); setServerError(""); }}
          >
            Faculty
          </button>
        </div>

        {serverError && (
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
            {serverError}
          </div>
        )}

        <form onSubmit={handleSignup} noValidate>
          {/* PROFILE PIC */}
          <div className="profile-upload-area">
            <div className="profile-upload-circle" onClick={() => fileRef.current?.click()}>
              {profilePreview ? (
                <img src={profilePreview} alt="Profile preview" />
              ) : (
                <div className="upload-placeholder">
                  <UserIcon />
                  <span>Upload Photo</span>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleProfilePic}
                style={{ display: "none" }}
              />
            </div>
            <span className="profile-upload-label">
              {profilePreview ? "Click to change photo" : "Profile Picture (optional)"}
            </span>
          </div>

          {/* COMMON FIELDS */}
          <div className="field-group">
            <label className="field-label">Full Name</label>
            <input
              className="field-input"
              type="text"
              name="name"
              value={formData.name}
              placeholder="John Doe"
              required
              onChange={handleChange}
            />
            {errors.name && <span style={errorStyle}>{errors.name}</span>}
          </div>

          <div className="field-group">
            <label className="field-label">College Email</label>
            <input
              className="field-input"
              type="email"
              name="email"
              value={formData.email}
              placeholder="john.doe@college.edu"
              required
              onChange={handleChange}
            />
            {errors.email && <span style={errorStyle}>{errors.email}</span>}
          </div>

          {/* STUDENT FIELDS */}
          {role === "student" && (
            <>
              <div className="field-group">
                <label className="field-label">Enrollment Number</label>
                <input
                  className="field-input"
                  type="text"
                  name="enrollment_no"
                  value={formData.enrollment_no}
                  placeholder="e.g. 0901CS221001"
                  required
                  onChange={handleChange}
                />
                {errors.enrollment_no && <span style={errorStyle}>{errors.enrollment_no}</span>}
              </div>
              <div className="field-group">
                <label className="field-label">Course</label>
                <input
                  className="field-input"
                  type="text"
                  name="course"
                  value={formData.course}
                  placeholder="Computer Science"
                  required
                  onChange={handleChange}
                />
                {errors.course && <span style={errorStyle}>{errors.course}</span>}
              </div>
              <div className="field-group">
                <label className="field-label">Semester</label>
                <input
                  className="field-input"
                  type="number"
                  name="semester"
                  value={formData.semester}
                  placeholder="e.g. 4"
                  min="1"
                  max="12"
                  required
                  onChange={handleChange}
                />
                {errors.semester && <span style={errorStyle}>{errors.semester}</span>}
              </div>
            </>
          )}

          {/* FACULTY FIELDS */}
          {role === "faculty" && (
            <div className="field-group">
              <label className="field-label">Designation</label>
              <input
                className="field-input"
                type="text"
                name="designation"
                value={formData.designation}
                placeholder="e.g. Assistant Professor"
                required
                onChange={handleChange}
              />
              {errors.designation && <span style={errorStyle}>{errors.designation}</span>}
            </div>
          )}

          {/* PASSWORD */}
          <div className="field-group">
            <label className="field-label">Password</label>
            <input
              className="field-input"
              type="password"
              name="password"
              value={formData.password}
              placeholder="••••••••"
              required
              onChange={handleChange}
            />
            {errors.password && <span style={errorStyle}>{errors.password}</span>}
          </div>

          <div className="field-group">
            <label className="field-label">Confirm Password</label>
            <input
              className="field-input"
              type="password"
              name="confirm_password"
              value={formData.confirm_password}
              placeholder="••••••••"
              required
              onChange={handleChange}
            />
            {errors.confirm_password && <span style={errorStyle}>{errors.confirm_password}</span>}
          </div>

          <button type="submit" className="btn-submit" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign In</Link>
        </p>
      </div>
    </div>
  );
}

export default Signup;
