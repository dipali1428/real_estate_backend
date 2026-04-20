import express from 'express';

import { getAllFunds, scheduleMeeting } from "../../../controller/investments/pms/pmsController.js"

// import * as wishlistController from '../../../controller/investments/pms/pmsWishlistController.js';

import { authenticateToken } from '../../../../middleware/authMiddleware.js';
// import { requireUnlistedUser } from '../../../../middleware/roleMiddleware.js';

const router = express.Router();

router.get('/funds', getAllFunds);

// // Wishlist Routes
// router.post('/add-wishlist', authenticateToken, requireUnlistedUser, wishlistController.addPMSWishlist);
// router.get('/my-wishlist', authenticateToken, requireUnlistedUser, wishlistController.getPMSWishlist);
// router.delete('/remove-wishlist/:id', authenticateToken, requireUnlistedUser, wishlistController.removePMSWishlist);
// router.get('/wishlist-count', authenticateToken, requireUnlistedUser, wishlistController.getPMSWishlistCount);

router.post('/meetings/schedule', authenticateToken, scheduleMeeting);

// NOTE: PMS Admin routes (upload, delete) have been moved to:
// unlisted/routes/adminroutes/admin.routes.js → /api/unlisted/admin/pms/*

export default router;