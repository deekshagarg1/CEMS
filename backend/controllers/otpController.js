const db = require("../config/db");
const otpGenerator = require("otp-generator");
const sendEmail = require("../utils/sendEmail");

exports.sendOTP = (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  if (!email) {
    return res.status(400).json({ message: "Email is required" });
  }

  const otp = otpGenerator.generate(6, {
    digits: true,
    alphabets: false,
    upperCase: false,
    specialChars: false,
  });
  const expiry = new Date(Date.now() + 5 * 60 * 1000);

  db.query(
    "INSERT INTO otp_verification (email, otp, expires_at) VALUES (?, ?, ?)",
    [email, otp, expiry],
    async (err) => {
      if (err) return res.status(500).json({ message: "Failed to create OTP", detail: err.message });

      try {
        await sendEmail(email, "OTP Verification", `Your OTP is ${otp}`);
        return res.json({ message: "OTP Sent" });
      } catch (emailErr) {
        console.error("Send email error:", emailErr.message);
        return res.status(500).json({ message: "Failed to send OTP email. Check email configuration." });
      }
    }
  );
};

exports.verifyOTP = (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const otp = req.body.otp?.trim();

  if (!email || !otp) {
    return res.status(400).json({ message: "Email and OTP are required" });
  }

  db.query(
    "SELECT * FROM otp_verification WHERE email=? AND otp=? AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1",
    [email, otp],
    (err, result) => {
      if (err) return res.status(500).json({ message: "Server error" });
      if (result.length === 0) {
        return res.status(400).json({ message: "Invalid or expired OTP" });
      }
      res.json({ message: "OTP Verified" });
    }
  );
};
