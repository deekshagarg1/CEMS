const router = require("express").Router();
const feedback = require("../controllers/feedbackController");
const authMiddleware = require("../middleware/auth");

const { requireRole } = authMiddleware;

router.post("/submit", authMiddleware, requireRole("student"), feedback.submitFeedback);
router.get("/check/:eventId", authMiddleware, requireRole("student"), feedback.checkFeedback);
router.get("/event/:id", authMiddleware, requireRole("admin", "faculty"), feedback.getEventFeedback);

module.exports = router;
