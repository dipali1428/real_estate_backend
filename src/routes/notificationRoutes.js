import express from "express";

const router = express.Router();

import { registerToken, unregisterToken } from "../controllers/notificationController.js";
import { authenticateToken } from "../../src/middleware/authMiddleware.js";
// import { requireDsaAndCustomer } from "../../src/middleware/roleMiddleware.js";

// user routes
router.post("/register-token", authenticateToken, registerToken);
router.post("/unregister-token", authenticateToken, unregisterToken);

// router.get("/my", authenticateToken, getMyNotifications);
// router.get("/unread-count", authenticateToken, getUnreadCount);
// router.patch("/read/:id", authenticateToken, markNotificationAsRead);

// admin routes
// router.post(
//     "/send",
//     // authenticateToken,
//     // requireDsaAndCustomer,
//     sendSingleNotification
// );
// router.get("/test-notification", sendSingleNotification1);

// router.post(
//     "/send-bulk",
//     authenticateToken,
//     // requireDsaAndCustomer(["ADMIN", "SUPER_ADMIN"]),
//     sendBulkNotification
// );

export default router;
