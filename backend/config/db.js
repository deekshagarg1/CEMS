const mysql = require("mysql2");

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD ?? "1234",
  database: process.env.DB_NAME || "dcems",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

db.getConnection((err, connection) => {
  if (err) {
    console.error("DB Error:", err.message);
  } else {
    console.log("MySQL Connected");
    connection.release();
  }
});

module.exports = db;
