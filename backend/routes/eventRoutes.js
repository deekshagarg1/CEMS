const router = require("express").Router();
const event = require("../controllers/eventController");
const authMiddleware = require("../middleware/auth");
const upload = require("../middleware/upload");

const { requireRole } = authMiddleware;

// PUBLIC & AUTHENTICATED SPECIFIC ROUTES (must come before /:id)
router.get("/", event.getAllEvents);
router.get("/my-registrations", authMiddleware, requireRole("student"), event.getMyRegistrations);
router.get("/all-registrations", authMiddleware, requireRole("admin"), event.getAllRegistrations);
router.get("/my-events", authMiddleware, requireRole("faculty", "admin"), event.getMyEvents);
router.get("/:id/registrations", authMiddleware, requireRole("faculty", "admin"), event.getEventRegistrations);
router.get("/:id", event.getEventById);

// FACULTY / ADMIN
router.post("/create", authMiddleware, requireRole("faculty", "admin"), upload.single("image"), event.createEvent);
router.put("/update/:id", authMiddleware, requireRole("faculty", "admin"), upload.single("image"), event.updateEvent);
router.delete("/delete/:id", authMiddleware, requireRole("faculty", "admin"), event.deleteEvent);

// STUDENT
router.post("/register", authMiddleware, requireRole("student"), event.registerForEvent);

module.exports = router;
