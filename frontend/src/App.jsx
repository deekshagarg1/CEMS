import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import About from "./pages/About.jsx";
import Certificate from "./pages/student/Certificate";
import Contact from "./pages/Contact.jsx";
import AdminManageEvents from "./pages/admin/AdminManageEvents.jsx";
import AdminManageStudents from "./pages/admin/AdminManageStudents.jsx";
import AdminManageFaculty from "./pages/admin/AdminManageFaculty.jsx";
import Navbar from "./components/Navbar.jsx";
import Footer from "./components/Footer.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Profile from "./pages/Profile.jsx";
import EventDetail from "./pages/EventDetail.jsx";
import CreateEvent from "./pages/faculty/CreateEvent.jsx";
import RegisteredEvents from "./pages/student/RegisteredEvents.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Events from "./pages/Events.jsx";
import Registrations from "./pages/admin/Registrations.jsx";
import MyEvents from "./pages/faculty/MyEvents.jsx";
import MyCertificates from "./pages/student/MyCertificates";

function App() {
  return (
    <Router>
      <Navbar />

      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/sign" element={<Signup />} />
        <Route path="/about" element={<About />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route path="/contact" element={<Contact />} />

        {/* Authenticated Profile */}
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />

        {/* Student Routes */}
        <Route
          path="/student/registered"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <RegisteredEvents />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/certificates"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <MyCertificates />
            </ProtectedRoute>
          }
        />
        <Route
          path="/certificate/:id"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <Certificate />
            </ProtectedRoute>
          }
        />

        {/* Faculty Routes */}
        <Route
          path="/faculty/create-event"
          element={
            <ProtectedRoute allowedRoles={["faculty"]}>
              <CreateEvent />
            </ProtectedRoute>
          }
        />
        <Route
          path="/faculty/my-events"
          element={
            <ProtectedRoute allowedRoles={["faculty"]}>
              <MyEvents />
            </ProtectedRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/registrations"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <Registrations />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/manage-events"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminManageEvents />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/manage-students"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminManageStudents />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/manage-faculty"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminManageFaculty />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Footer />
    </Router>
  );
}

export default App;
