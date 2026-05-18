import express from "express";
import { authenticateToken } from "../../../middleware/authMiddleware.js";
import { requireUnlistedAdmin } from "../../../middleware/roleMiddleware.js";
// Dashboard
import adminDashboard from "../../controllers/adminController/adminDashboard.controller.js";
// Users
import { getAllUsers, addUser, updateUser, deleteUser } from "../../controllers/adminController/adminUsers.controller.js";
// Transactions
import { getAllTransactions, getPendingTransactions, approveTransaction, rejectTransaction, addTransaction, } from "../../controllers/adminController/adminTransactions.controller.js";
import { getAllShares, addShare, updateShare, deleteShare, uploadSharesWithHistory, getSharePriceGraph } from "../../controllers/adminController/adminShares.controller.js";
// User Portfolio
import { getUserPortfolio } from "../../controllers/adminController/adminUserPortfolio.controller.js";

import { createEnquiry, getAllEnquiries } from '../../controllers/adminController/enquiryController.js';

import { getDematAccount } from "../../controllers/userController/demat.js"
// PMS Admin
import { uploadPMSFunds, deletePMSFund,updatePMSFund} from '../../controllers/adminController/products/investments/pms/pmsAdmin.controller.js';

import {uploadRealEstate,updateRealEstate,deleteRealEstate} from "../../controllers/adminController/products/investments/realestate/realestatecontroller.js";
import { uploadBondsCSV,deleteBond,updateBond} from "../../controllers/adminController/products/investments/bonds/bondAdminController.js";
import { getAllBonds } from "../../../products/controller/investments/bonds/bondController.js";

import { uploadFDPlans } from "../../controllers/adminController/products/investments/FD/fdUpload.controller.js";
import { getAdminFDPlans } from "../../controllers/adminController/products/investments/FD/fdGetPlan.controller.js";
import { deleteFDPlan } from "../../controllers/adminController/products/investments/FD/fdDelete.controller.js";
import { updateFDPlan } from "../../controllers/adminController/products/investments/FD/fdUpdate.controller.js";
import { uploadAIFFunds, deleteAIFFund,updateAIFFund} from '../../controllers/adminController/products/investments/aif/aifAdmin.controller.js';
import { getAIFFunds } from "../../../products/controller/investments/aif/aifController.js";
import upload from "../../../config/multer.js";
import { getAllMeetings,getMeetingById ,updateMeeting,updateMeetingStatus ,deleteMeeting } from "../../controllers/adminController/products/investments/nps/adminMeeting.controller.js";
import { uploadNCDsCSV, deleteNCD, updateNCD } from "../../controllers/adminController/products/investments/ncd/ncdAdminController.js";
// import { getAllTickets } from "../../controllers/adminController/customersupport/getAllTickets.js";
// import { getTicketDetails } from "../../controllers/adminController/customersupport/getTicketDetails.js";
// import { replyTicket } from "../../controllers/adminController/customersupport/";
// import { updateTicketStatus } from "../../controllers/adminController/customersupport/updateTicketStatus.js";
// import { assignTicket } from "../../controllers/adminController/customersupport/assignTicket.js";
// import { closeTicket } from "../../controllers/adminController/customersupport/closeTicket.js";
// import { getTicketStats } from "../../controllers/adminController/customersupport/getTicketStats.js";

const router = express.Router();
/* ===========================
   DASHBOARD
=========================== */
router.get("/dashboard", authenticateToken, requireUnlistedAdmin, adminDashboard);

/* ===========================
   COMPANIES
=========================== */
// router.get("/companies",  getAllCompanies);
// router.post("/companies/add", authenticateToken, requireUnlistedAdmin, addCompany);
// router.put("/companies/update", authenticateToken, requireUnlistedAdmin, updateCompany);
// router.delete("/companies/delete", authenticateToken, requireUnlistedAdmin, deleteCompany);
// these all are for future use api 
/* ===========================
   USERS
=========================== */

router.get("/users", authenticateToken, requireUnlistedAdmin, getAllUsers);

router.post("/users/add", authenticateToken, requireUnlistedAdmin, addUser);

router.put("/users/update/:id", authenticateToken, requireUnlistedAdmin, updateUser);

router.delete("/users/delete/:id", authenticateToken, requireUnlistedAdmin, deleteUser);



/* ===========================
   TRANSACTIONS
=========================== */
router.get("/transactions", authenticateToken, requireUnlistedAdmin, getAllTransactions);
router.get("/transactions/pending", authenticateToken, requireUnlistedAdmin, getPendingTransactions);
router.post("/transactions/add", authenticateToken, requireUnlistedAdmin, addTransaction);
router.post("/transactions/approve", authenticateToken, requireUnlistedAdmin, approveTransaction);
router.post("/transactions/reject", authenticateToken, requireUnlistedAdmin, rejectTransaction);

/* ===========================
   SHARES
=========================== */
router.get("/shares", getAllShares);
router.post("/shares/add", authenticateToken, requireUnlistedAdmin, addShare);
router.put("/shares/update/:id", authenticateToken, requireUnlistedAdmin, updateShare);
router.delete("/shares/delete/:id", authenticateToken, requireUnlistedAdmin, deleteShare);
router.post("/shares/uploadSharesWithHistory", authenticateToken, requireUnlistedAdmin, uploadSharesWithHistory);
router.get("/shares/:share_id/graph", getSharePriceGraph);
// =========================== USER PORTFOLIO ===========================
router.get("/user/portfolio", authenticateToken, requireUnlistedAdmin, getUserPortfolio);
//   =========================== PMS FUNDS (Admin) ===========================

router.post("/pms/upload", authenticateToken, requireUnlistedAdmin, uploadPMSFunds);
router.put("/pms/update/:id", authenticateToken, requireUnlistedAdmin, updatePMSFund);
router.delete("/pms/delete/:id", authenticateToken, requireUnlistedAdmin, deletePMSFund);

/* ===========================
   AIF FUNDS (Admin)
=========================== */
router.get("/aif/funds",getAIFFunds);
router.post("/aif/upload", authenticateToken, requireUnlistedAdmin, uploadAIFFunds);
router.put("/aif/update/:id", authenticateToken, requireUnlistedAdmin, updateAIFFund);
router.delete("/aif/delete/:id", authenticateToken, requireUnlistedAdmin, deleteAIFFund);
// =========================== Real estate file uploading  ===========================
router.post("/real-estate", authenticateToken,
   requireUnlistedAdmin, uploadRealEstate);
   router.post("/real-estate", uploadRealEstate);
router.put("/real-estate/:id", authenticateToken, requireUnlistedAdmin, updateRealEstate);
router.delete("/real-estate/:id", authenticateToken, requireUnlistedAdmin, deleteRealEstate);
router.get("/user/demat/:userId", authenticateToken, requireUnlistedAdmin, getDematAccount);
// router.post('/enquiries', createEnquiry);
router.get("/enquiries", requireUnlistedAdmin, getAllEnquiries);
/* ===========================
   BONDS
=========================== */
router.get("/bonds/all", authenticateToken, requireUnlistedAdmin, getAllBonds);
router.post("/bonds/upload", authenticateToken, requireUnlistedAdmin, upload.single("file"), uploadBondsCSV);
router.delete("/bonds/delete/:bond_id", authenticateToken, requireUnlistedAdmin, deleteBond);
router.put("/bonds/update/:bond_id", authenticateToken, requireUnlistedAdmin, updateBond);
/*=============================
FD admin dashboard route
=============================*/
//1.upload
router.post("/fd/upload", authenticateToken, requireUnlistedAdmin, upload.single("file"), uploadFDPlans);
//2.delete
router.delete("/fd/delete/:id", authenticateToken, requireUnlistedAdmin, deleteFDPlan);
//3.Get
router.get("/fd/plans", authenticateToken, requireUnlistedAdmin, getAdminFDPlans);
//4.Update
router.put("/fd/update/:id", authenticateToken, requireUnlistedAdmin, updateFDPlan);
// AIF FUNDS (Admin)
router.post("/aif/upload", authenticateToken, requireUnlistedAdmin, uploadAIFFunds);
router.delete("/aif/:id", authenticateToken, requireUnlistedAdmin, deleteAIFFund);
/* ===========================
   NPS Admin routes
=========================== */
// 1. Get all meetings
router.get("/nps/meetings", authenticateToken, requireUnlistedAdmin,  getAllMeetings);
// 2. Get single meeting
router.get("/nps/meetings/:id", authenticateToken, requireUnlistedAdmin, getMeetingById);
// 3. Update meeting (reschedule etc)
router.put("/nps/meetings/:id", authenticateToken,updateMeeting);
// 4. Update status
router.put("/nps/meetings/:id/status", authenticateToken, requireUnlistedAdmin, updateMeetingStatus);
// 5. Delete meeting
router.delete("/nps/meetings/:id", authenticateToken, requireUnlistedAdmin, deleteMeeting);
// NCD FUNDS (Admin)
router.post("/ncd/upload", authenticateToken, requireUnlistedAdmin, upload.single("file"), uploadNCDsCSV);
router.put("/ncd/update/:id", authenticateToken, requireUnlistedAdmin, updateNCD);
router.delete("/ncd/delete/:id", authenticateToken, requireUnlistedAdmin, deleteNCD);
// Get All Tickets
// router.get("/tickets",getAllTickets);
// Get Single Ticket Details
// router.get("/tickets/:ticket_id",getTicketDetails);
// Reply To Ticket
// router.post( "/tickets/reply",replyTicket);
// // Update Ticket Status
// router.patch( "/tickets/status",updateTicketStatus);
// // Assign Ticket
// router.patch("/tickets/assign",assignTicket);
// // CloseTicket
// router.patch("/tickets/close",closeTicket);
// // Ticket Dashboard Stats
// router.get("/tickets/stats",getTicketStats);
// ===========================LOGOUT ===========================
router.post("/logout", authenticateToken, requireUnlistedAdmin, (req, res) => {
   res.json({
      success: true,
      message: "Logout successful. Please delete the token on client side.",
   });
});

export default router;