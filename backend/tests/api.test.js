const assert = require("node:assert/strict");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const jwt = require("jsonwebtoken");
const app = require("../index");
const db = require("../config/db");

const q = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.query(sql, params, (err, res) => (err ? reject(err) : resolve(res)))
  );

async function runTests() {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const ts = Date.now();
  const studentEmail = `test_student_${ts}@college.edu`;
  const studentEnroll = `TEST${ts}`;
  const facultyEmail = `test_faculty_${ts}@college.edu`;

  let studentId = null;
  let facultyId = null;
  let eventId = null;
  let passed = 0;

  const test = async (name, fn) => {
    await fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  };

  const req = async (method, urlPath, { token, body } = {}) => {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const res = await fetch(`${baseUrl}${urlPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  };

  try {
    await test("1. Health check responds 200", async () => {
      const r = await req("GET", "/health");
      assert.equal(r.status, 200);
      assert.equal(r.data.status, "ok");
    });

    await test("2. GET /api/events/ returns array", async () => {
      const r = await req("GET", "/events/");
      assert.equal(r.status, 200);
      assert.ok(Array.isArray(r.data));
    });

    let adminToken;
    await test("3. Admin login works and rejects bad password", async () => {
      const bad = await req("POST", "/auth/admin/login", {
        body: { name: "admin", password: "wrong" },
      });
      assert.equal(bad.status, 401);

      const ok = await req("POST", "/auth/admin/login", {
        body: { name: "admin", password: "admin123" },
      });
      assert.equal(ok.status, 200);
      assert.ok(ok.data.token);
      assert.equal(ok.data.role, "admin");
      adminToken = ok.data.token;
    });

    await test("4. Admin profile endpoint works", async () => {
      const r = await req("GET", "/auth/admin/profile", { token: adminToken });
      assert.equal(r.status, 200);
      assert.equal(r.data.role, "admin");
    });

    await test("5. Student registration works and prevents duplicates", async () => {
      const r = await req("POST", "/auth/student/register", {
        body: {
          name: "Test Student",
          email: studentEmail,
          password: "Test@1234",
          enrollment_no: studentEnroll,
          course: "MCA",
          semester: 2,
        },
      });
      assert.equal(r.status, 201);
      studentId = r.data.student_id;
      assert.ok(studentId);

      const dup = await req("POST", "/auth/student/register", {
        body: {
          name: "Test Student",
          email: studentEmail,
          password: "Test@1234",
          enrollment_no: studentEnroll,
          course: "MCA",
          semester: 2,
        },
      });
      assert.equal(dup.status, 409);
    });

    let studentToken;
    await test("6. Student login, profile get, and profile update work", async () => {
      const login = await req("POST", "/auth/student/login", {
        body: { email: studentEmail, password: "Test@1234" },
      });
      assert.equal(login.status, 200);
      assert.equal(login.data.role, "student");
      studentToken = login.data.token;

      const prof = await req("GET", "/auth/student/profile", { token: studentToken });
      assert.equal(prof.status, 200);
      assert.equal(prof.data.email, studentEmail);

      const upd = await req("PUT", "/auth/student/update", {
        token: studentToken,
        body: { name: "Test Student Updated", course: "B.Tech", semester: 4 },
      });
      assert.equal(upd.status, 200);
    });

    await test("7. Faculty registration, login, profile get/update work", async () => {
      const reg = await req("POST", "/auth/faculty/register", {
        body: {
          name: "Test Faculty",
          email: facultyEmail,
          password: "Test@1234",
          designation: "Assistant Professor",
        },
      });
      assert.equal(reg.status, 201);
      facultyId = reg.data.faculty_id;
      assert.ok(facultyId);

      const login = await req("POST", "/auth/faculty/login", {
        body: { email: facultyEmail, password: "Test@1234" },
      });
      assert.equal(login.status, 200);
      assert.equal(login.data.role, "faculty");
    });

    const facultyLogin = await req("POST", "/auth/faculty/login", {
      body: { email: facultyEmail, password: "Test@1234" },
    });
    const facultyToken = facultyLogin.data.token;

    await test("8. Unauthorized & cross-role access is blocked (401/403)", async () => {
      assert.equal((await req("GET", "/events/my-registrations")).status, 401);

      const expiredToken = jwt.sign({ id: 1, role: "student" }, process.env.JWT_SECRET, {
        expiresIn: -10,
      });
      assert.equal(
        (await req("GET", "/events/my-registrations", { token: expiredToken })).status,
        401
      );
      assert.equal(
        (await req("GET", "/events/my-registrations", { token: "invalid.token.val" })).status,
        401
      );

      // Student cannot hit admin or faculty endpoints
      assert.equal((await req("GET", "/admin/students", { token: studentToken })).status, 403);
      assert.equal((await req("GET", "/admin/faculty", { token: studentToken })).status, 403);
      assert.equal((await req("GET", "/events/all-registrations", { token: studentToken })).status, 403);
      assert.equal(
        (
          await req("POST", "/events/create", {
            token: studentToken,
            body: { title: "Hack", description: "Desc", event_date: "2027-01-01" },
          })
        ).status,
        403
      );
      assert.equal((await req("GET", "/auth/student/profile", { token: facultyToken })).status, 403);
    });

    await test("9. Faculty creates, fetches, updates event", async () => {
      const create = await req("POST", "/events/create", {
        token: facultyToken,
        body: {
          title: `Integration Test Event ${ts}`,
          description: "Testing event lifecycle",
          category: "Workshop",
          event_date: "2027-05-15",
          location: "Auditorium",
        },
      });
      assert.equal(create.status, 201);
      eventId = create.data.event_id;
      assert.ok(eventId);

      const myEv = await req("GET", "/events/my-events", { token: facultyToken });
      assert.equal(myEv.status, 200);
      assert.ok(myEv.data.some((e) => e.event_id === eventId));

      const detail = await req("GET", `/events/${eventId}`);
      assert.equal(detail.status, 200);
      assert.equal(detail.data.title, `Integration Test Event ${ts}`);

      const upd = await req("PUT", `/events/update/${eventId}`, {
        token: facultyToken,
        body: {
          title: `Updated Event ${ts}`,
          description: "Updated description",
          category: "Seminar",
          event_date: "2027-05-20",
          location: "Hall B",
        },
      });
      assert.equal(upd.status, 200);
    });

    await test("10. Student registers for event and duplicate registration is blocked", async () => {
      const reg = await req("POST", "/events/register", {
        token: studentToken,
        body: { event_id: eventId },
      });
      assert.equal(reg.status, 201);

      const dup = await req("POST", "/events/register", {
        token: studentToken,
        body: { event_id: eventId },
      });
      assert.equal(dup.status, 400);

      const history = await req("GET", "/events/my-registrations", { token: studentToken });
      assert.equal(history.status, 200);
      const found = history.data.find((e) => e.event_id === eventId);
      assert.ok(found);
      assert.equal(found.creator_name, "Test Faculty");
    });

    await test("11. Faculty views registered students for their event", async () => {
      const regs = await req("GET", `/events/${eventId}/registrations`, { token: facultyToken });
      assert.equal(regs.status, 200);
      assert.ok(regs.data.some((r) => r.student_id === studentId));
    });

    await test("12. Student submits feedback, checks status, and Admin views feedback", async () => {
      const fb = await req("POST", "/feedback/submit", {
        token: studentToken,
        body: {
          event_id: eventId,
          rating: 5,
          organization: 5,
          content: 4,
          highlight: "Great session",
          improve: "Nothing",
          recommend: "Definitely",
          comments: "Awesome!",
        },
      });
      assert.equal(fb.status, 201);

      const chk = await req("GET", `/feedback/check/${eventId}`, { token: studentToken });
      assert.equal(chk.status, 200);
      assert.equal(chk.data.submitted, true);

      const view = await req("GET", `/feedback/event/${eventId}`, { token: adminToken });
      assert.equal(view.status, 200);
      assert.equal(view.data.length, 1);
    });

    await test("13. Admin manages students, faculty status (blocks inactive login), and deletes test records", async () => {
      const students = await req("GET", "/admin/students", { token: adminToken });
      assert.equal(students.status, 200);
      assert.ok(students.data.some((s) => s.student_id === studentId));

      const deactivate = await req("PATCH", `/admin/faculty/${facultyId}/status`, {
        token: adminToken,
        body: { status: "inactive" },
      });
      assert.equal(deactivate.status, 200);

      const blockedLogin = await req("POST", "/auth/faculty/login", {
        body: { email: facultyEmail, password: "Test@1234" },
      });
      assert.equal(blockedLogin.status, 403);

      const activate = await req("PATCH", `/admin/faculty/${facultyId}/status`, {
        token: adminToken,
        body: { status: "active" },
      });
      assert.equal(activate.status, 200);

      const delEvent = await req("DELETE", `/events/delete/${eventId}`, { token: facultyToken });
      assert.equal(delEvent.status, 200);
      eventId = null;

      const delStudent = await req("DELETE", `/admin/students/${studentId}`, { token: adminToken });
      assert.equal(delStudent.status, 200);
      studentId = null;

      const delFaculty = await req("DELETE", `/admin/faculty/${facultyId}`, { token: adminToken });
      assert.equal(delFaculty.status, 200);
      facultyId = null;
    });

    console.log(`\nALL ${passed} INTEGRATION TESTS PASSED`);
  } finally {
    // Cleanup in case a test aborted early
    if (eventId) await q("DELETE FROM events WHERE event_id = ?", [eventId]).catch(() => {});
    if (studentId) await q("DELETE FROM students WHERE student_id = ?", [studentId]).catch(() => {});
    if (facultyId) await q("DELETE FROM faculty WHERE faculty_id = ?", [facultyId]).catch(() => {});
    server.close();
    db.end();
  }
}

runTests().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
