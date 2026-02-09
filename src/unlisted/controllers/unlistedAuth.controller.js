// import bcrypt from "bcrypt";
// import jwt from "jsonwebtoken";
// import db from "../../config/db.js";

// /* ----------------- REGISTER DEFAULT UNLISTED USER ----------------- */
// export const registerUnlistedUser = async (req, res) => {
//   try {
//     const { name, email, password } = req.body;

//     if (!name || !email || !password) {
//       console.log("Register attempt failed: Missing fields", req.body);
//       return res.status(400).json({ message: "All fields are required" });
//     }

//     // check email
//     const existing = await db.query(
//       "SELECT id FROM unlisted_users WHERE email=$1",
//       [email]
//     );

//     if (existing.rows.length) {
//       console.log(`Register attempt failed: Email exists - ${email}`);
//       return res.status(400).json({ message: "Email already exists" });
//     }

//     const hashedPassword = await bcrypt.hash(password, 10);

//     const result = await db.query(
//       `INSERT INTO unlisted_users (name,email,password,role,createdAt,updatedAt)
//        VALUES ($1,$2,$3,'UNLISTED_USER',NOW(),NOW())
//        RETURNING id,name,email,role`,
//       [name, email, hashedPassword]
//     );

//     console.log("User registered:", result.rows[0]); // ✅ Log the registered user

//     res.status(201).json({
//       message: "User registered successfully",
//       user: result.rows[0]
//     });

//   } catch (err) {
//     console.error("Register Error:", err);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// /* ----------------- SINGLE LOGIN (ADMIN + USER) ----------------- */
// export const loginUnlisted = async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     if (!email || !password) {
//       console.log("Login attempt failed: Missing fields", req.body);
//       return res.status(400).json({ message: "Email and password required" });
//     }

//     // find user (admin OR user)
//     const result = await db.query(
//       "SELECT id,email,password,role FROM unlisted_users WHERE email=$1",
//       [email]
//     );

//     if (!result.rows.length) {
//       console.log(`Login attempt failed: User not found - ${email}`);
//       return res.status(400).json({ message: "Invalid credentials" });
//     }

//     const user = result.rows[0];

//     const isMatch = await bcrypt.compare(password, user.password);
//     if (!isMatch) {
//       console.log(`Login attempt failed: Wrong password - ${email}`);
//       return res.status(400).json({ message: "Invalid credentials" });
//     }

//     const token = jwt.sign(
//       { id: user.id, role: user.role },
//       process.env.JWT_SECRET,
//       { expiresIn: "1d" }
//     );

//     console.log(`Login successful for ${email}, role: ${user.role}`); // ✅ Log successful login

//     res.json({
//       message: "Login successful",
//       token,
//       role: user.role
//     });

//   } catch (err) {
//     console.error("Login Error:", err);
//     res.status(500).json({ message: "Server error" });
//   }
// };
