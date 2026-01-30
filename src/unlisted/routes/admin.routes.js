import express from "express";
import adminDashboard from "../controllers/adminController/adminDashboard.controller.js";
import { getAllCompanies, addCompany, updateCompany, deleteCompany } from "../controllers/adminController/adminCompany.controller.js";
import getAllUsers from "../controllers/adminController/adminUsers.controller.js";
import getAllTransactions from "../controllers/adminController/adminTransactions.controller.js";
import unlistedAuth from "../middleware/unlistedAuth.middleware.js";

const router = express.Router();

router.get("/dashboard", unlistedAuth(['UNLISTED_ADMIN']), adminDashboard);

router.get("/companies", unlistedAuth(['UNLISTED_ADMIN']), getAllCompanies);
router.post("/companies/add", unlistedAuth(['UNLISTED_ADMIN']), addCompany);
router.put("/companies/update", unlistedAuth(['UNLISTED_ADMIN']), updateCompany);
router.delete("/companies/delete", unlistedAuth(['UNLISTED_ADMIN']), deleteCompany);

router.get("/users", unlistedAuth(['UNLISTED_ADMIN']), getAllUsers);
router.get("/transactions", unlistedAuth(['UNLISTED_ADMIN']), getAllTransactions);

export default router;
