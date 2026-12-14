const db = require("../config/db");

// ===== PUBLIC - GET ALL EVENTS =====
exports.getAllEvents = (req, res) => {
  db.query(
    `SELECT e.*,
      CASE WHEN e.role='faculty' THEN f.name ELSE a.name END AS creator_name,
      (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.event_id) AS registration_count
     FROM events e
     LEFT JOIN faculty f ON e.created_by = f.faculty_id AND e.role = 'faculty'
     LEFT JOIN admin a ON e.created_by = a.admin_id AND e.role = 'admin'
     ORDER BY e.event_date DESC, e.created_at DESC`,
    (err, result) => {
      if (err) return res.status(500).json({ message: "Server error", detail: err.message });
      res.json(result);
    }
  );
};

// ===== FACULTY/ADMIN - CREATE EVENT =====
exports.createEvent = (req, res) => {
  const title = req.body.title?.trim();
  const description = req.body.description?.trim();
  const category = req.body.category?.trim() || "Other";
  const event_date = req.body.event_date?.trim();
  const location = req.body.location?.trim() || null;

  if (!title || !description || !event_date) {
    return res.status(400).json({ message: "Title, description, and event date are required" });
  }

  const image = req.file ? req.file.filename : null;
  const created_by = req.user.id;
  const role = req.user.role;

  const insertEvent = () => {
    const sql = `
      INSERT INTO events (title, description, category, event_date, location, image, created_by, role)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;
    db.query(
      sql,
      [title, description, category, event_date, location, image, created_by, role],
      (err, result) => {
        if (err) {
          console.error("Create event DB error:", err.message);
          return res.status(500).json({ message: "Failed to create event", detail: err.message });
        }
        res.status(201).json({ message: "Event created", event_id: result.insertId });
      }
    );
  };

  if (role === "faculty") {
    db.query("SELECT status FROM faculty WHERE faculty_id = ?", [created_by], (err, rows) => {
      if (err) return res.status(500).json({ message: "Server error" });
      if (rows.length === 0) return res.status(404).json({ message: "Faculty account not found" });
      if (rows[0].status === "inactive") {
        return res.status(403).json({ message: "Inactive faculty accounts cannot create events" });
      }
      insertEvent();
    });
  } else {
    insertEvent();
  }
};

// ===== FACULTY/ADMIN - GET OWN EVENTS =====
exports.getMyEvents = (req, res) => {
  const created_by = req.user.id;
  const role = req.user.role;

  db.query(
    `SELECT e.*,
      (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.event_id) AS registration_count
     FROM events e
     WHERE e.created_by = ? AND e.role = ?
     ORDER BY e.event_date DESC, e.created_at DESC`,
    [created_by, role],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Server error", detail: err.message });
      res.json(result);
    }
  );
};

// ===== FACULTY/ADMIN - UPDATE EVENT =====
exports.updateEvent = (req, res) => {
  const title = req.body.title?.trim();
  const description = req.body.description?.trim();
  const category = req.body.category?.trim() || "Other";
  const event_date = req.body.event_date?.trim() || null;
  const location = req.body.location?.trim() || null;
  const { id } = req.params;
  const newImage = req.file ? req.file.filename : null;

  if (!title || !description) {
    return res.status(400).json({ message: "Title and description are required" });
  }

  const isAdmin = req.user.role === "admin";
  const whereClause = isAdmin
    ? "WHERE event_id=?"
    : "WHERE event_id=? AND created_by=? AND role=?";
  const whereParams = isAdmin ? [id] : [id, req.user.id, req.user.role];

  const sql = newImage
    ? `UPDATE events SET title=?, description=?, category=?, event_date=?, location=?, image=? ${whereClause}`
    : `UPDATE events SET title=?, description=?, category=?, event_date=?, location=? ${whereClause}`;

  const params = newImage
    ? [title, description, category, event_date, location, newImage, ...whereParams]
    : [title, description, category, event_date, location, ...whereParams];

  db.query(sql, params, (err, result) => {
    if (err) {
      console.error("Update event error:", err.message);
      return res.status(500).json({ message: "Server error", detail: err.message });
    }
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Event not found or not authorized" });
    }
    res.json({ message: "Event updated" });
  });
};

// ===== FACULTY/ADMIN - DELETE EVENT =====
exports.deleteEvent = (req, res) => {
  const { id } = req.params;
  const isAdmin = req.user.role === "admin";
  const sql = isAdmin
    ? "DELETE FROM events WHERE event_id=?"
    : "DELETE FROM events WHERE event_id=? AND created_by=? AND role=?";
  const params = isAdmin ? [id] : [id, req.user.id, req.user.role];

  db.query(sql, params, (err, result) => {
    if (err) return res.status(500).json({ message: "Server error", detail: err.message });
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Event not found or not authorized" });
    }
    res.json({ message: "Event deleted" });
  });
};

// ===== STUDENT - EVENT REGISTER =====
exports.registerForEvent = (req, res) => {
  const student_id = req.user.id;
  const event_id = Number(req.body.event_id);

  if (!Number.isInteger(event_id) || event_id <= 0) {
    return res.status(400).json({ message: "Valid event_id is required" });
  }

  db.query("SELECT event_id FROM events WHERE event_id = ?", [event_id], (eventErr, events) => {
    if (eventErr) return res.status(500).json({ message: "Server error" });
    if (events.length === 0) return res.status(404).json({ message: "Event not found" });

    db.query(
      "SELECT registration_id FROM event_registrations WHERE event_id=? AND student_id=?",
      [event_id, student_id],
      (err, result) => {
        if (err) return res.status(500).json({ message: "Server error" });
        if (result.length > 0) return res.status(400).json({ message: "Already registered" });

        db.query(
          "INSERT INTO event_registrations (event_id, student_id) VALUES (?, ?)",
          [event_id, student_id],
          (insertErr) => {
            if (insertErr) {
              if (insertErr.code === "ER_DUP_ENTRY") {
                return res.status(400).json({ message: "Already registered" });
              }
              return res.status(500).json({ message: "Server error", detail: insertErr.message });
            }
            res.status(201).json({ message: "Registered successfully" });
          }
        );
      }
    );
  });
};

// ===== STUDENT - REGISTERED EVENTS =====
exports.getMyRegistrations = (req, res) => {
  const student_id = req.user.id;

  db.query(
    `SELECT e.*, er.registration_id, er.registered_at,
      CASE WHEN e.role='faculty' THEN f.name ELSE a.name END AS creator_name
     FROM event_registrations er
     JOIN events e ON er.event_id = e.event_id
     LEFT JOIN faculty f ON e.created_by = f.faculty_id AND e.role = 'faculty'
     LEFT JOIN admin a ON e.created_by = a.admin_id AND e.role = 'admin'
     WHERE er.student_id = ?
     ORDER BY er.registered_at DESC`,
    [student_id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Server error", detail: err.message });
      res.json(result);
    }
  );
};

// ===== FACULTY/ADMIN - REGISTRATIONS FOR AN EVENT =====
exports.getEventRegistrations = (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  db.query("SELECT event_id, title, created_by, role FROM events WHERE event_id = ?", [eventId], (err, events) => {
    if (err) return res.status(500).json({ message: "Server error" });
    if (events.length === 0) return res.status(404).json({ message: "Event not found" });

    const ev = events[0];
    if (req.user.role !== "admin" && (ev.created_by !== req.user.id || ev.role !== req.user.role)) {
      return res.status(403).json({ message: "Access denied. You can only view registrations for your own events." });
    }

    db.query(
      `SELECT er.registration_id, er.registered_at,
        s.student_id, s.name AS student_name, s.email AS student_email,
        s.enrollment_no, s.course, s.semester
       FROM event_registrations er
       JOIN students s ON er.student_id = s.student_id
       WHERE er.event_id = ?
       ORDER BY er.registered_at DESC`,
      [eventId],
      (regErr, regs) => {
        if (regErr) return res.status(500).json({ message: "Server error" });
        res.json(regs);
      }
    );
  });
};

// ===== ADMIN - ALL REGISTRATIONS =====
exports.getAllRegistrations = (req, res) => {
  db.query(
    `SELECT er.*,
      s.name AS student_name, s.email AS student_email,
      s.enrollment_no, s.course, s.semester,
      e.title AS event_title, e.event_date, e.location
     FROM event_registrations er
     JOIN students s ON er.student_id = s.student_id
     JOIN events e ON er.event_id = e.event_id
     ORDER BY er.registered_at DESC`,
    (err, result) => {
      if (err) return res.status(500).json({ message: "Server error", detail: err.message });
      res.json(result);
    }
  );
};

// ===== PUBLIC - SINGLE EVENT BY ID =====
exports.getEventById = (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  db.query(
    `SELECT e.*,
      CASE WHEN e.role='faculty' THEN f.name ELSE a.name END AS creator_name,
      (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.event_id) AS registration_count
     FROM events e
     LEFT JOIN faculty f ON e.created_by = f.faculty_id AND e.role = 'faculty'
     LEFT JOIN admin a ON e.created_by = a.admin_id AND e.role = 'admin'
     WHERE e.event_id = ?`,
    [eventId],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Server error" });
      if (result.length === 0) return res.status(404).json({ message: "Event not found" });
      res.json(result[0]);
    }
  );
};
