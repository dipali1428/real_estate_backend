import express from "express";
import { authenticateToken } from "../../../middleware/authMiddleware.js";
import { requireUnlistedAdmin } from "../../../middleware/roleMiddleware.js";
import adminDashboard from "../../controllers/adminController/adminDashboard.controller.js";
import { getAllUsers, addUser, updateUser, deleteUser } from "../../controllers/adminController/adminUsers.controller.js";
import { getAllTransactions, getPendingTransactions, approveTransaction, rejectTransaction, addTransaction, } from "../../controllers/adminController/adminTransactions.controller.js";
import { getAllShares, addShare, updateShare, deleteShare, uploadSharesWithHistory, getSharePriceGraph } from "../../controllers/adminController/adminShares.controller.js";
import { getUserPortfolio } from "../../controllers/adminController/adminUserPortfolio.controller.js";
import { getAllEnquiries } from '../../controllers/adminController/enquiryController.js';
import { getDematAccount } from "../../controllers/userController/demat.js"
import { uploadPMSFunds, deletePMSFund, updatePMSFund } from '../../controllers/adminController/products/investments/pms/pmsAdmin.controller.js';
import { uploadRealEstate, updateRealEstate, deleteRealEstate } from "../../controllers/adminController/products/investments/realestate/realestatecontroller.js";
import { uploadBondsCSV, deleteBond, updateBond } from "../../controllers/adminController/products/investments/bonds/bondAdminController.js";
import { getAllBonds } from "../../../products/controller/investments/bonds/bondController.js";
import { uploadFDPlans } from "../../controllers/adminController/products/investments/FD/fdUpload.controller.js";
// import { getAdminFDPlans } from "../../controllers/adminController/products/investments/FD/fdGetPlan.controller.js";
import { deleteFDPlan } from "../../controllers/adminController/products/investments/FD/fdDelete.controller.js";
import { updateFDPlan } from "../../controllers/adminController/products/investments/FD/fdUpdate.controller.js";
import { uploadAIFFunds, deleteAIFFund, updateAIFFund } from '../../controllers/adminController/products/investments/aif/aifAdmin.controller.js';
import { getAIFFunds } from "../../../products/controller/investments/aif/aifController.js";
import upload from "../../../config/multer.js";
import { getAllMeetings, getMeetingById, updateMeeting, updateMeetingStatus, deleteMeeting } from "../../controllers/adminController/products/investments/nps/adminMeeting.controller.js";
import { uploadNCDsCSV, deleteNCD, updateNCD } from "../../controllers/adminController/products/investments/ncd/ncdAdminController.js";
import { getAllTickets } from "../../controllers/adminController/customersupport/getAllTickets.js";
import { getTicketDetails } from "../../controllers/adminController/customersupport/getTicketDetails.js";
import { replyTicket } from "../../controllers/adminController/customersupport/replyTicket.js";
import { updateTicketStatus } from "../../controllers/adminController/customersupport/updateTicketStatus.js";
import { closeTicket } from "../../controllers/adminController/customersupport/closeTicket.js";
import { getTicketStats } from "../../controllers/adminController/customersupport/getTicketStats.js";
import { uploadHomeLoanPlans, deleteHomeLoanPlan, updateHomeLoanPlan } from '../../controllers/adminController/products/finance/homeloan/homeLoanAdmin.controller.js';
import { uploadMortgageLoanPlans, deleteMortgageLoanPlan, updateMortgageLoanPlan } from '../../controllers/adminController/products/finance/mortgageloan/mortgageLoanAdmin.controller.js';
import { uploadCreditCards, getAllCreditCards, updateCreditCard, deleteCreditCard } from '../../controllers/adminController/products/finance/creditcard/creditcard.controller.js';
import { uploadEducationLoans, updateEducationLoan, deleteEducationLoan } from '../../controllers/adminController/products/finance/educationloan/educationloancontroller.js';
import { uploadCattleInsurance, updateCattleInsurance, deleteCattleInsurance } from '../../controllers/adminController/products/finance/cattleinsurance/cattleinsurancecontroller.js';
import { uploadPetInsurance, updatePetInsurance, deletePetInsurance } from '../../controllers/adminController/products/insurance/petinsurance/petinsurancecontroller.js';
import { uploadCSV } from "../../../middleware/uploadCSVMiddleware.js";

const router = express.Router()
router.get("/dashboard", authenticateToken, requireUnlistedAdmin, adminDashboard);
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
router.get("/user/portfolio", authenticateToken, requireUnlistedAdmin, getUserPortfolio);

//   =========================== PMS FUNDS (Admin) ===========================

router.post("/pms/upload", authenticateToken, requireUnlistedAdmin, uploadPMSFunds);
router.put("/pms/update/:id", authenticateToken, requireUnlistedAdmin, updatePMSFund);
router.delete("/pms/delete/:id", authenticateToken, requireUnlistedAdmin, deletePMSFund);

/* ===========================
   AIF FUNDS (Admin)
=========================== */
router.get("/aif/funds", getAIFFunds);
router.post("/aif/upload", authenticateToken, requireUnlistedAdmin, uploadAIFFunds);
router.put("/aif/update/:id", authenticateToken, requireUnlistedAdmin, updateAIFFund);
router.delete("/aif/delete/:id", authenticateToken, requireUnlistedAdmin, deleteAIFFund);

// =========================== Real estate file uploading  ===========================
router.post("/real-estate", authenticateToken, requireUnlistedAdmin, uploadRealEstate);
router.post("/real-estate", uploadRealEstate);
router.put("/real-estate/:id", authenticateToken, requireUnlistedAdmin, updateRealEstate);
router.delete("/real-estate/:id", authenticateToken, requireUnlistedAdmin, deleteRealEstate);
router.get("/user/demat/:userId", authenticateToken, requireUnlistedAdmin, getDematAccount);

// router.post('/enquiries', createEnquiry);
router.get("/enquirieslist", authenticateToken, requireUnlistedAdmin, getAllEnquiries);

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
router.post("/fd/upload", authenticateToken, requireUnlistedAdmin, upload.single("file"), uploadFDPlans);
router.delete("/fd/delete/:id", authenticateToken, requireUnlistedAdmin, deleteFDPlan);
// router.get("/fd/plans", authenticateToken, requireUnlistedAdmin, getAdminFDPlans);
router.put("/fd/update/:id", authenticateToken, requireUnlistedAdmin, updateFDPlan);

// AIF FUNDS (Admin)
router.post("/aif/upload", authenticateToken, requireUnlistedAdmin, uploadAIFFunds);
router.delete("/aif/:id", authenticateToken, requireUnlistedAdmin, deleteAIFFund);
/* ===========================
   NPS Admin routes
=========================== */
router.get("/nps/meetings", authenticateToken, requireUnlistedAdmin, getAllMeetings);
router.get("/nps/meetings/:id", authenticateToken, requireUnlistedAdmin, getMeetingById);
router.put("/nps/meetings/:id", authenticateToken, updateMeeting);
router.put("/nps/meetings/:id/status", authenticateToken, requireUnlistedAdmin, updateMeetingStatus);
router.delete("/nps/meetings/:id", authenticateToken, requireUnlistedAdmin, deleteMeeting);
router.post("/ncd/upload", authenticateToken, requireUnlistedAdmin, upload.single("file"), uploadNCDsCSV);
router.put("/ncd/update/:id", authenticateToken, requireUnlistedAdmin, updateNCD);
router.delete("/ncd/delete/:id", authenticateToken, requireUnlistedAdmin, deleteNCD);

/* ===========================
   HOME LOAN (Admin)
=========================== */
// router.get("/home-loan/plans", authenticateToken, requireUnlistedAdmin, getAllHomeLoanPlans);
router.post("/home-loan/upload", authenticateToken, requireUnlistedAdmin, uploadHomeLoanPlans);
router.put("/home-loan/update/:id", authenticateToken, requireUnlistedAdmin, updateHomeLoanPlan);
router.delete("/home-loan/delete/:id", authenticateToken, requireUnlistedAdmin, deleteHomeLoanPlan);

router.post("/mortgage-loan/upload", authenticateToken, uploadMortgageLoanPlans);
router.put("/mortgage-loan/update/:id", authenticateToken, updateMortgageLoanPlan);
router.delete("/mortgage-loan/delete/:id", authenticateToken, deleteMortgageLoanPlan);

/* ===========================
   CREDIT CARDS (Admin)
=========================== */
router.post("/credit-card/upload", authenticateToken, requireUnlistedAdmin, uploadCreditCards);
router.get("/credit-card/all", authenticateToken, getAllCreditCards);
router.put("/credit-card/:id", authenticateToken, requireUnlistedAdmin, updateCreditCard);
router.delete("/credit-card/:id", authenticateToken, requireUnlistedAdmin, deleteCreditCard);

/* ===========================
   EDUCATION LOANS (Admin)
=========================== */
router.post("/education-loan/upload", authenticateToken, requireUnlistedAdmin, uploadEducationLoans);
router.put("/education-loan/:id", authenticateToken, requireUnlistedAdmin, updateEducationLoan);
router.delete("/education-loan/:id", authenticateToken, requireUnlistedAdmin, deleteEducationLoan);

/* ===========================
   CATTLE INSURANCE (Admin)
=========================== */
router.post("/cattle-insurance/upload", authenticateToken, requireUnlistedAdmin, uploadCattleInsurance);
router.put("/cattle-insurance/:id", authenticateToken, requireUnlistedAdmin, updateCattleInsurance);
router.delete("/cattle-insurance/:id", authenticateToken, requireUnlistedAdmin, deleteCattleInsurance);

/* ===========================
   PET INSURANCE (Admin)
=========================== */
router.post("/pet-insurance/upload", authenticateToken, requireUnlistedAdmin, uploadPetInsurance);
router.put("/pet-insurance/:id", authenticateToken, requireUnlistedAdmin, updatePetInsurance);
router.delete("/pet-insurance/:id", authenticateToken, requireUnlistedAdmin, deletePetInsurance);

// Customer Support Routes
router.get("/tickets", getAllTickets);
router.get("/tickets/stats", getTicketStats);
router.get("/tickets/:ticket_id", getTicketDetails);
router.post("/tickets/:ticket_id/reply", replyTicket);
router.patch("/tickets/:ticket_id/status", updateTicketStatus);
router.patch("/tickets/:ticket_id/close", closeTicket);


export default router;