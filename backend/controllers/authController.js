const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());

// ===== STUDENT REGISTER =====
exports.studentRegister = (req, res) => {
  const name = req.body.name?.trim();
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password;
  const enrollment_no = req.body.enrollment_no?.trim();
  const course = req.body.course?.trim();
  const semesterNum = Number(req.body.semester);

  if (!name || !email || !password || !enrollment_no || !course || !req.body.semester) {
    return res.status(400).json({ message: "All required student fields must be provided" });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: "Please provide a valid email address" });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters long" });
  }
  if (!Number.isInteger(semesterNum) || semesterNum < 1 || semesterNum > 12) {
    return res.status(400).json({ message: "Semester must be a valid number between 1 and 12" });
  }

  const profile_pic = req.file ? `profiles/${req.file.filename}` : null;
  const hash = bcrypt.hashSync(password, 10);
  const sql = `INSERT INTO students (name, email, password, enrollment_no, course, semester, profile_pic)
               VALUES (?, ?, ?, ?, ?, ?, ?)`;

  db.query(sql, [name, email, hash, enrollment_no, course, semesterNum, profile_pic], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Email or enrollment number is already registered" });
      }
      return res.status(400).json({ message: "Registration failed", detail: err.message });
    }
    res.status(201).json({ message: "Student Registered", student_id: result.insertId });
  });
};

// ===== STUDENT LOGIN =====
exports.studentLogin = (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  db.query("SELECT * FROM students WHERE email = ?", [email], (err, result) => {
    if (err) return res.status(500).json({ message: "Server error" });
    if (result.length === 0) return res.status(401).json({ message: "Invalid email or password" });

    const student = result[0];
    if (student.status === "inactive") {
      return res.status(403).json({ message: "Account is deactivated. Please contact admin." });
    }

    const match = bcrypt.compareSync(password, student.password);
    if (!match) return res.status(401).json({ message: "Invalid email or password" });

    const token = jwt.sign(
      { id: student.student_id, role: "student" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      role: "student",
      name: student.name,
      email: student.email,
      id: student.student_id,
      profile_pic: student.profile_pic,
    });
  });
};

// ===== STUDENT PROFILE GET =====
exports.getStudentProfile = (req, res) => {
  const id = req.user.id;
  db.query(
    "SELECT student_id, name, email, enrollment_no, course, semester, profile_pic, status FROM students WHERE student_id = ?",
    [id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Server error" });
      if (result.length === 0) return res.status(404).json({ message: "Student not found" });
      res.json(result[0]);
    }
  );
};

// ===== STUDENT PROFILE UPDATE =====
exports.updateStudentProfile = (req, res) => {
  const id = req.user.id;
  const name = req.body.name?.trim();
  const course = req.body.course?.trim();
  const semesterNum = Number(req.body.semester);
  const profile_pic = req.file ? `profiles/${req.file.filename}` : null;

  if (!name || !course || !req.body.semester) {
    return res.status(400).json({ message: "Name, course, and semester are required" });
  }
  if (!Number.isInteger(semesterNum) || semesterNum < 1 || semesterNum > 12) {
    return res.status(400).json({ message: "Semester must be between 1 and 12" });
  }

  let sql, params;
  if (profile_pic) {
    sql = "UPDATE students SET name=?, course=?, semester=?, profile_pic=? WHERE student_id=?";
    params = [name, course, semesterNum, profile_pic, id];
  } else {
    sql = "UPDATE students SET name=?, course=?, semester=? WHERE student_id=?";
    params = [name, course, semesterNum, id];
  }

  db.query(sql, params, (err, result) => {
    if (err) return res.status(500).json({ message: "Server error", detail: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: "Student not found" });
    res.json({ message: "Profile updated", ...(profile_pic ? { profile_pic } : {}) });
  });
};

// ===== FACULTY REGISTER =====
exports.facultyRegister = (req, res) => {
  const name = req.body.name?.trim();
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password;
  const designation = req.body.designation?.trim();

  if (!name || !email || !password || !designation) {
    return res.status(400).json({ message: "All required faculty fields must be provided" });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: "Please provide a valid email address" });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters long" });
  }

  const profile_pic = req.file ? `profiles/${req.file.filename}` : null;
  const hash = bcrypt.hashSync(password, 10);
  const sql = `INSERT INTO faculty (name, email, password, designation, profile_pic) VALUES (?, ?, ?, ?, ?)`;

  db.query(sql, [name, email, hash, designation, profile_pic], (err, result) => {
    if (err) {
      if (err.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ message: "Email is already registered" });
      }
      return res.status(400).json({ message: "Registration failed", detail: err.message });
    }
    res.status(201).json({ message: "Faculty Registered", faculty_id: result.insertId });
  });
};

// ===== FACULTY LOGIN =====
exports.facultyLogin = (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  db.query("SELECT * FROM faculty WHERE email = ?", [email], (err, result) => {
    if (err) return res.status(500).json({ message: "Server error" });
    if (result.length === 0) return res.status(401).json({ message: "Invalid email or password" });

    const faculty = result[0];
    if (faculty.status === "inactive") {
      return res.status(403).json({ message: "Account is deactivated. Please contact admin." });
    }

    const match = bcrypt.compareSync(password, faculty.password);
    if (!match) return res.status(401).json({ message: "Invalid email or password" });

    const token = jwt.sign(
      { id: faculty.faculty_id, role: "faculty" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      role: "faculty",
      name: faculty.name,
      email: faculty.email,
      id: faculty.faculty_id,
      profile_pic: faculty.profile_pic,
    });
  });
};

// ===== FACULTY PROFILE GET =====
exports.getFacultyProfile = (req, res) => {
  const id = req.user.id;
  db.query(
    "SELECT faculty_id, name, email, designation, profile_pic, status FROM faculty WHERE faculty_id = ?",
    [id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Server error" });
      if (result.length === 0) return res.status(404).json({ message: "Faculty not found" });
      res.json(result[0]);
    }
  );
};

// ===== FACULTY PROFILE UPDATE =====
exports.updateFacultyProfile = (req, res) => {
  const id = req.user.id;
  const name = req.body.name?.trim();
  const designation = req.body.designation?.trim();
  const profile_pic = req.file ? `profiles/${req.file.filename}` : null;

  if (!name || !designation) {
    return res.status(400).json({ message: "Name and designation are required" });
  }

  let sql, params;
  if (profile_pic) {
    sql = "UPDATE faculty SET name=?, designation=?, profile_pic=? WHERE faculty_id=?";
    params = [name, designation, profile_pic, id];
  } else {
    sql = "UPDATE faculty SET name=?, designation=? WHERE faculty_id=?";
    params = [name, designation, id];
  }

  db.query(sql, params, (err, result) => {
    if (err) return res.status(500).json({ message: "Server error", detail: err.message });
    if (result.affectedRows === 0) return res.status(404).json({ message: "Faculty not found" });
    res.json({ message: "Profile updated", ...(profile_pic ? { profile_pic } : {}) });
  });
};

// ===== ADMIN LOGIN =====
exports.adminLogin = (req, res) => {
  const name = req.body.name?.trim();
  const password = req.body.password;

  if (!name || !password) {
    return res.status(400).json({ message: "Admin name and password are required" });
  }

  db.query("SELECT * FROM admin WHERE name = ?", [name], (err, result) => {
    if (err) return res.status(500).json({ message: "Server error", detail: err.message });
    if (result.length === 0) return res.status(401).json({ message: "Invalid admin credentials" });

    const matchedAdmin = result.find((admin) => {
      if (!admin.password || !admin.password.startsWith("$2")) return false;
      return bcrypt.compareSync(password, admin.password);
    });

    if (!matchedAdmin) {
      return res.status(401).json({ message: "Invalid admin credentials" });
    }

    const token = jwt.sign(
      { id: matchedAdmin.admin_id, role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      role: "admin",
      name: matchedAdmin.name,
      id: matchedAdmin.admin_id,
    });
  });
};

// ===== ADMIN PROFILE GET =====
exports.getAdminProfile = (req, res) => {
  const id = req.user.id;
  db.query("SELECT admin_id, name FROM admin WHERE admin_id = ?", [id], (err, result) => {
    if (err) return res.status(500).json({ message: "Server error" });
    if (result.length === 0) return res.status(404).json({ message: "Admin not found" });
    res.json({ ...result[0], role: "admin" });
  });
};
