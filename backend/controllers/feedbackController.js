const db = require("../config/db");

exports.submitFeedback = (req, res) => {
  const student_id = req.user.id;
  const event_id = Number(req.body.event_id);
  const rating = Number(req.body.rating);
  const organization = Number(req.body.organization || 0);
  const content = Number(req.body.content || 0);
  const highlight = req.body.highlight?.trim() || "";
  const improve = req.body.improve?.trim() || "";
  const recommend = req.body.recommend?.trim() || "";
  const comments = req.body.comments?.trim() || "";

  if (!Number.isInteger(event_id) || event_id <= 0) {
    return res.status(400).json({ message: "Valid event_id is required" });
  }
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Rating must be between 1 and 5" });
  }

  // Verify student registered for this event
  db.query(
    "SELECT registration_id FROM event_registrations WHERE event_id=? AND student_id=?",
    [event_id, student_id],
    (regErr, regs) => {
      if (regErr) return res.status(500).json({ message: "Server error" });
      if (regs.length === 0) {
        return res.status(403).json({ message: "You must be registered for this event to submit feedback" });
      }

      db.query(
        "SELECT feedback_id FROM feedback WHERE event_id=? AND student_id=?",
        [event_id, student_id],
        (err, result) => {
          if (err) return res.status(500).json({ message: "Server error" });
          if (result.length > 0) {
            return res.json({ message: "Feedback already submitted" });
          }

          db.query(
            `INSERT INTO feedback (event_id, student_id, rating, organization, content, highlight, improve, recommend, comments)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [event_id, student_id, rating, organization, content, highlight, improve, recommend, comments],
            (insertErr) => {
              if (insertErr) {
                return res.status(500).json({ message: "Server error", detail: insertErr.message });
              }
              res.status(201).json({ message: "Feedback submitted" });
            }
          );
        }
      );
    }
  );
};

exports.checkFeedback = (req, res) => {
  const student_id = req.user.id;
  const eventId = Number(req.params.eventId);

  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  db.query(
    "SELECT feedback_id FROM feedback WHERE event_id=? AND student_id=?",
    [eventId, student_id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Server error" });
      res.json({ submitted: result.length > 0 });
    }
  );
};

exports.getEventFeedback = (req, res) => {
  const eventId = Number(req.params.id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ message: "Invalid event ID" });
  }

  const fetchFeedback = () => {
    db.query(
      `SELECT f.*, s.name AS student_name
       FROM feedback f
       JOIN students s ON f.student_id = s.student_id
       WHERE f.event_id = ?
       ORDER BY f.created_at DESC`,
      [eventId],
      (err, result) => {
        if (err) return res.status(500).json({ message: "Server error" });
        res.json(result);
      }
    );
  };

  if (req.user.role === "admin") {
    return fetchFeedback();
  }

  db.query("SELECT created_by, role FROM events WHERE event_id = ?", [eventId], (err, events) => {
    if (err) return res.status(500).json({ message: "Server error" });
    if (events.length === 0) return res.status(404).json({ message: "Event not found" });
    if (events[0].created_by !== req.user.id || events[0].role !== req.user.role) {
      return res.status(403).json({ message: "Access denied. You can only view feedback for your own events." });
    }
    fetchFeedback();
  });
};
