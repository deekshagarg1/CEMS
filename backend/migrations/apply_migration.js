const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");

const db = mysql.createConnection({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD ?? "1234",
  database: process.env.DB_NAME || "dcems",
});

const query = (sql, params = []) =>
  new Promise((resolve, reject) =>
    db.query(sql, params, (err, res) => (err ? reject(err) : resolve(res)))
  );

db.connect(async (err) => {
  if (err) {
    console.error("Migration DB connection failed:", err.message);
    process.exit(1);
  }
  try {
    // 1. Add unique constraint on event_registrations(event_id, student_id) if missing
    const indexes = await query(
      "SHOW INDEX FROM event_registrations WHERE Key_name = 'unique_reg'"
    );
    if (indexes.length === 0) {
      await query(
        "ALTER TABLE event_registrations ADD UNIQUE KEY unique_reg (event_id, student_id)"
      );
      console.log("Added UNIQUE KEY unique_reg on event_registrations(event_id, student_id)");
    } else {
      console.log("UNIQUE KEY unique_reg already exists on event_registrations");
    }

    // 2. Hash any plaintext passwords in admin table
    const admins = await query("SELECT admin_id, name, password FROM admin");
    for (const admin of admins) {
      if (admin.password && !admin.password.startsWith("$2")) {
        const hash = bcrypt.hashSync(admin.password, 10);
        await query("UPDATE admin SET password = ? WHERE admin_id = ?", [hash, admin.admin_id]);
        console.log(`Hashed plaintext password for admin_id=${admin.admin_id} (${admin.name})`);
      }
    }

    console.log("Migration completed successfully.");
  } catch (e) {
    console.error("Migration failed:", e.message);
    process.exitCode = 1;
  } finally {
    db.end();
  }
});
