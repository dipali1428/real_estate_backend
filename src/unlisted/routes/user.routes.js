import express from 'express';
import { authenticateToken } from '../../middleware/authMiddleware.js';
import { requireUnlistedUser } from '../../middleware/roleMiddleware.js';

// Controllers
import userDashboard
  from '../controllers/userController/userDashboard.controller.js';
import userPortfolio
  from '../controllers/userController/userPortfolio.controller.js';
import userTransactions
  from '../controllers/userController/userTransaction.controller.js';
import getAllCompanies
  from '../controllers/userController/userCompany.controller.js';
import filterTransactions
  from '../controllers/userController/userTransactionsFilter.controller.js';

// import kycUpload from '../middleware/kycUpload.middleware.js';

// KYC Controller
// import {
//   getUserKyc,
//   submitUserKyc,
// } from '../controllers/userController/userKyc.controller.js';

// Orders Controller
import {
  placeBuyOrder,
  placeSellOrder,
  getUserOrders,
} from '../controllers/userController/userOrders.controller.js';

import getUserShares
  from '../controllers/userController/userShares.controller.js';
import {
  getUserProfile,
 updateUserProfile,
  changePassword,
  deleteAccount,
} from '../controllers/userController/userProfile.controller.js';

const router = express.Router();

// ==========================
// DASHBOARD
// ==========================
router.get('/dashboard', authenticateToken, userDashboard);

// ==========================
// PORTFOLIO
// ==========================
router.get('/portfolio', authenticateToken, userPortfolio);

// ==========================
// TRANSACTIONS
// ==========================
router.get('/transactions', authenticateToken, userTransactions);

router.get('/transactions/filter', authenticateToken, filterTransactions);

// ==========================
// COMPANIES
// ==========================
router.get('/shares', getUserShares);

// ==========================
// PROFILE
// ==========================
router.get('/profile', authenticateToken, getUserProfile);

// ==========================
// KYC
// ==========================
// router.get('/kyc', authenticateToken, getUserKyc);

// router.post(
//   '/kyc',
//   authenticateToken,
//   kycUpload.fields([
//     { name: 'pan', maxCount: 1 },
//     { name: 'id_proof', maxCount: 1 },
//     { name: 'address', maxCount: 1 },
//     { name: 'bank', maxCount: 1 },
//   ]),
//   submitUserKyc
// );

// ==========================
// ORDERS (BUY / SELL)
// ==========================
// router.post('/orders/buy', authenticateToken, placeBuyOrder);
// router.post('/orders/sell', authenticateToken, placeSellOrder);
// router.get('/orders', authenticateToken, getUserOrders);

// ==========================
// LOGOUT
// ==========================
router.post('/logout', authenticateToken, (req, res) => {
  res.json({
    success: true,
    message: 'Logout successful. Please delete the token on client side.',
  });
});

router.put('/updateprofile', authenticateToken, updateUserProfile);

router.put('/change-password', authenticateToken,  changePassword );

router.delete('/delete-account', authenticateToken, deleteAccount);

export default router;
