import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

// ✅ Middleware to verify JWT and attach user info to request
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];

  // Expected header format: Authorization: Bearer <token>
  const token = authHeader && authHeader.split(" ")[1];

  if (!token)
    return res.status(401).json({ message: "Access denied. Token missing." });

  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      console.error("JWT Verification Error:", err);
      return res.status(403).json({ message: "Invalid or expired token." });
    }

    // Attach decoded user info to request
    req.user = decoded;
    next();
  });
};
