import express from "express";
import unlistedAuthRoutes from "./unlistedAuth.routes.js";

const router = express.Router();

router.use("/auth", unlistedAuthRoutes);

export default router;
