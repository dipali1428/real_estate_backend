import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import cibilRoutes from "./routes/cibilRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import publicRoutes from "./routes/publicRoutes.js";
import dsaRoutes from "./routes/DsaRoutes/dsaRoutes.js";
import adminRoutes from "./routes/AdminRoutes/adminRoutes.js";
import rmRoutes from "./routes/RmRoutes/rmRoutes.js";
import deptRoutes from "./routes/DeptRoutes/deptRoutes.js";
import accountRoute from "./routes/AccountRoutes/accountRoute.js";
import unlistedRoutes from "./unlisted/routes/index.js";
const app = express();

app.use(
  cors({
    origin: [
      "http://localhost:3000",
      // "http://192.168.1.83:3000",
      "https://www.infinityarthvishva.com",
      "https://infinityarthvishva.com",
    ],
    credentials: true,
  })
);
app.use(express.json());
// app.use(express.json({ limit: "10mb" }));
// app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.get("/__test", (req, res) => {
  res.json({ message: "APP IS LOADED" });
});


// ✅ Health route
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Infi Dash Express Backend Running" });
});

// ✅ Auth routes
app.use("/api/auth", authRoutes); 
app.use("/api/cibil", cibilRoutes); 
app.use("/api/public", publicRoutes);
app.use("/api/contact", contactRoutes);

// ✅ Admin routes
app.use("/api/dashboard", dsaRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/rm", rmRoutes);
app.use("/api/department", deptRoutes);
app.use("/api/accounts",accountRoute);


// unlisted routes
app.use('/api/unlisted', unlistedRoutes);

// ✅ Error handler
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    console.error("Invalid JSON received");
    return res.status(400).json({ message: "Invalid JSON format" });
  }
  next(err);
});


export default app;
