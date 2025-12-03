import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import cibilRoutes from "./routes/cibilRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";

import adminRoutes from "./routes/AdminRoutes/adminRoutes.js";

const app = express();

app.use(
  cors({
    origin: [
      // "http://localhost:3000",
      // "http://192.168.1.83:3000",
      // "https://infinityarthvishva.com",
      // "https://web-frontend-main-three.vercel.app",
      "*",
    ],
    credentials: true,
    // allowedHeaders: ["Content-Type", "Authoriza   tion"],
  })
);
app.use(express.json());

// ✅ Health route
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Infi Dash Express Backend Running" });
});

// ✅ Auth routes
app.use("/api/auth", authRoutes);
app.use("/api/cibil", cibilRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/support", supportRoutes);

// ✅ Admin routes
app.use("/api/admin/", adminRoutes);

// ✅ Error handler
app.use((err, req, res, next) => {
  console.error("Global Error:", err.message);
  res.status(500).json({ message: "Internal server error" });
});

export default app;
