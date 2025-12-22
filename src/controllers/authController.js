import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import dotenv from "dotenv";
import { Resend } from "resend";
const otpStore = new Map();
import axios from "axios";

dotenv.config();
const resend = new Resend(process.env.RESEND_API_KEY);

// 🔹 REGISTER PARTNER
export const registerPartner = async (req, res) => {
  try {
    const {
      name,
      email,
      mobile,
      pan,
      city,
      head,
      category,
      password,
      confirm_password,
      rm_referral,
    } = req.body;

    // Validation
    if (
      !name ||
      !email ||
      !mobile ||
      !pan ||
      !city ||
      !head ||
      !category ||
      !password
    )
      return res.status(400).json({ message: "All fields are required." });

    if (password !== confirm_password)
      return res.status(400).json({ message: "Passwords do not match." });

    // Check Email / Mobile /Pan
    const emailCheck = await pool.query(
      `SELECT id FROM tbl_registeredusers WHERE email = $1`,
      [email]
    );
    if (emailCheck.rows.length > 0)
      return res.status(400).json({ message: "Email already registered." });

    const mobileCheck = await pool.query(
      `SELECT id FROM tbl_registeredusers WHERE mobile = $1`,
      [mobile]
    );
    if (mobileCheck.rows.length > 0)
      return res
        .status(400)
        .json({ message: "Mobile number already registered." });

    const panCheck = await pool.query(
      `SELECT id FROM tbl_registeredusers WHERE pan = $1`,
      [pan]
    );
    if (panCheck.rows.length > 0)
      return res
        .status(400)
        .json({ message: "PAN number already registered." });

    // 3️⃣ Resolve RM from referral code (OPTIONAL)
    let referredByRM = null;
    if (rm_referral && rm_referral.trim() !== "") {
      const rmResult = await pool.query(
        `
        SELECT id
        FROM tbl_registeredusers
        WHERE referral_code = $1
        AND role IN ('RM')
        LIMIT 1
        `,
        [rm_referral.trim()]
      );

      if (rmResult.rows.length === 0) {
        return res.status(400).json({
          message: "Invalid RM referral code.",
        });
      }

      referredByRM = rmResult.rows[0].id;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // ✅ No adv_id in query — PostgreSQL trigger handles it
    const insertQuery = `
      INSERT INTO tbl_registeredusers (name, email, mobile, pan, city, head, category, password, referred_by_rm)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, adv_id, name, email, mobile;
    `;
    const { rows } = await pool.query(insertQuery, [
      name,
      email,
      mobile,
      pan,
      city,
      head,
      category,
      hashedPassword,
      referredByRM,
    ]);

    const user = rows[0];

    // ✅ Send welcome email via Resend
    try {
      await resend.emails.send({
        from: "Infinity Arthvishva <no-reply@infinityarthvishva.com>",
        to: email,
        subject: "Welcome to Infinity Arthvishva!",
        html: `
       <div style="font-family: Arial, sans-serif; background-color: #f9f9f9; padding: 5px;">
          <div style="max-width: 800px; margin: 0 auto; background: #ffffff; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.08); overflow: hidden;">

           <div style="text-align: center; padding: 20px 0;">
              <img src="https://www.infinityarthvishva.com/logo.png " alt="Infinity Arthvishva Logo" style="width: 150px; height: auto;" />
            </div>

            <div style="background: linear-gradient(90deg, #2076C7, #1CADA3); color: #ffffff; padding: 20px 20px;">
              <h2 style="margin: 0; font-size: 22px;">Advisory Code Activated Successfully – Welcome to Infinity Arthvishva</h2>
            </div>

        <div style="padding: 25px; color: #333333; line-height: 1.6;">
            <p style="font-size: 16px;">Dear ${name},</p>

          <p style="font-size: 15px;">
            We&rsquo;re pleased to inform you that your Advisory Code has been successfully activated!<br/>
            Welcome to <b>Infinity Arthvishva.</b>.
          </p>

          <div style="margin-top: 15px; font-size: 15px;">
            <p><b>Advisory Code:</b> ${user.adv_id}</p>
            <p><b>Username:</b> ${email}</p>
            <p><b>Password:</b> ${password}</p>
          </div>

          <p style="margin-top: 20px; font-size: 15px;">
            You can now log in to your DSA Portal to explore your dashboard, manage clients, and access exclusive advisory tools and resources.
          </p>

          <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 25px 0;"/>

          <p style="font-size: 14px; margin: 0;">📧 <b>Email:</b> info@infinityarthvishva.com</p>
          <p style="font-size: 14px; margin: 5px 0;">📞 <b>Toll-Free Number:</b> 1800 532 7600</p>
          <p style="font-size: 14px; margin: 5px 0 20px;">🌐 <b>Website:</b> <a href="https://www.infinityarthvishva.com" style="color: #2076C7; text-decoration: none;">www.infinityarthvishva.com</a></p>

          <p style="font-size: 15px;">Thank you for being a valued part of our advisory network. We look forward to a successful journey together!</p>

          <p style="font-weight: bold; margin-top: 20px;">Best regards,<br/>Team Infinity Arthvishva</p>

          <small style="display: block; color: #888888; font-size: 12px; text-align: center; margin-top: 25px;">
            This is an automated email. Please do not reply.
          </small>
        </div>
      </div>
    </div>

        `,
      });
    } catch (emailErr) {
      console.error("Resend Email Error:", emailErr);
    }

    // 🔸 Respond success
    return res.status(201).json({
      message: "Registration successful! A confirmation email has been sent,",
      user,
    });
  } catch (err) {
    console.error("Register error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// 🔹 LOGIN PARTNER
export const loginPartner = async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password)
      return res
        .status(400)
        .json({ message: "Email/Phone and password required." });

    const query = `SELECT * FROM tbl_registeredusers WHERE email = $1 OR mobile = $1`;
    const { rows } = await pool.query(query, [identifier]);

    if (rows.length === 0)
      return res.status(400).json({ message: "Invalid Email or Mobile." });

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid Password." });

    // Create JWT payload
    const payload = {
      id: user.id,
      adv_id: user.adv_id,
      email: user.email,
      role: user.role,
    };

    // Generate JWT
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "30h",
    });

    delete user.password;

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        role: user.role,
      },
    });
    // return res
    //   .cookie("authToken", token, {
    //     httpOnly: true, // 👈 This is the key security setting
    //     secure: process.env.NODE_ENV === "production",
    //     maxAge: 30 * 60 * 60 * 1000, // 30 hours in milliseconds
    //     path: "/",
    //     sameSite: "Lax",
    //   })
    //   .status(200)
    //   .json({
    //     message: "Login successful",
    //     user: { id: user.id, role: user.role },
    //     // NOTE: The token itself does not need to be in the JSON body anymore!
    //   });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

// 🔹 SEND LOGIN OTP
export const sendLoginOtp = async (req, res) => {
  const { identifier } = req.body;

  const checkUserQuery = `
      SELECT id 
      FROM tbl_registeredusers 
      WHERE email = $1 OR mobile = $1
      LIMIT 1;
    `;

  const { rows } = await pool.query(checkUserQuery, [identifier]);

  if (rows.length === 0) {
    return res.status(404).json({
      exists: false,
      message: "User not registered",
    });
  }

  if (!/^[0-9]{10}$/.test(identifier)) {
    return res.status(400).json({ message: "Invalid mobile number" });
  }

  const response = await axios.post(
    process.env.UDO_VERIFY_URL,
    {
      configId: process.env.UDO_CONFIG_ID,
      to: `91${identifier}`,
    },
    {
      headers: {
        apikey: process.env.UDO_API_KEY,
        "Content-Type": "application/json",
      },
    }
  );

  const { verifyId } = response.data;

  // 🔐 Store in memory for 1 minute
  otpStore.set(identifier, {
    verifyId,
    expiresAt: Date.now() + 60 * 1000,
  });

  return res.json({
    message: "OTP sent successfully",
  });
};

// 🔹 VERIFY LOGIN OTP
export const verifyLoginOtp = async (req, res) => {
  try {
    const { identifier, otp } = req.body;

    const record = otpStore.get(identifier);
    if (!record || Date.now() > record.expiresAt) {
      otpStore.delete(identifier);
      return res.status(400).json({ message: "OTP expired or invalid" });
    }

    // 1️⃣ Validate OTP with UDO
    const response = await axios.post(
      process.env.UDO_VALIDATE_URL,
      {
        verifyId: record.verifyId,
        otp,
      },
      {
        headers: {
          apikey: process.env.UDO_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    if (response.data.error) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    // 2️⃣ OTP is valid → remove from store
    otpStore.delete(identifier);

    // 3️⃣ FETCH USER (SAME AS loginPartner)
    const { rows } = await pool.query(
      `SELECT * FROM tbl_registeredusers WHERE mobile = $1`,
      [identifier]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    const user = rows[0];

    // 4️⃣ CREATE JWT (SAME PAYLOAD AS loginPartner)
    const payload = {
      id: user.id,
      adv_id: user.adv_id,
      email: user.email,
      role: user.role,
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "30h",
    });

    // 5️⃣ RETURN SAME RESPONSE STRUCTURE
    return res.status(200).json({
      message: "OTP login successful",
      token,
      user: {
        id: user.id,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("OTP verify error:", err);
    return res.status(500).json({ message: "OTP verification failed" });
  }
};

// 🔹 VERIFY PROFILE
export const verifyUser = async (req, res) => {
  try {
    const { identifier } = req.body;

    if (!identifier) {
      return res.status(400).json({ message: "Identifier is required" });
    }

    const query = `
      SELECT id 
      FROM tbl_registeredusers 
      WHERE email = $1 OR mobile = $1
      LIMIT 1;
    `;

    const { rows } = await pool.query(query, [identifier]);

    if (rows.length === 0) {
      return res.status(404).json({
        exists: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      exists: true,
      // user: rows[0],
      message: "User exists",
    });
  } catch (error) {
    console.error("Verify user error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// 🔹 UPDATE PASSWORD
export const updatePassword = async (req, res) => {
  try {
    const { identifier, newPassword } = req.body;

    if (!identifier || !newPassword) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    // Check if user exists via email or mobile
    const checkQuery = `
      SELECT id 
      FROM tbl_registeredusers
      WHERE email = $1 OR mobile = $1
      LIMIT 1;
    `;

    const result = await pool.query(checkQuery, [identifier]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Account not found." });
    }

    const userId = result.rows[0].id;

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    const updateQuery = `
      UPDATE tbl_registeredusers
      SET password = $1, updated_at = NOW()
      WHERE id = $2;
    `;

    await pool.query(updateQuery, [hashedPassword, userId]);

    return res.status(200).json({
      message: "Password updated successfully.",
    });
  } catch (error) {
    console.error("Update password error:", error);
    return res.status(500).json({ message: "Internal server error." });
  }
};
