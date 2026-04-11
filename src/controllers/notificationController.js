// import db from "../config/db.js";

// import { sendPushToUser, sendPushToManyUsers } from "../services/notificationService.js";
import { registerDeviceToken, removeDeviceToken } from "../services/deviceTokenService.js";

export const registerToken = async (req, res) => {
    try {
        const userId = req.user.id;
        const { fcmToken, platform } = req.body;

        if (!fcmToken || !platform) {
            return res.status(400).json({
                success: false,
                message: "fcmToken and platform are required",
            });
        }

        const allowedPlatforms = ["web", "android", "ios"];
        if (!allowedPlatforms.includes(platform)) {
            return res.status(400).json({
                success: false,
                message: "platform must be one of web, android, ios",
            });
        }

        const savedToken = await registerDeviceToken({
            userId,
            fcmToken,
            platform,
            // deviceName,
        });

        return res.status(200).json({
            success: true,
            message: "Device token registered successfully",
            data: savedToken,
        });
    } catch (error) {
        console.error("registerToken error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to register device token",
        });
    }
}

export const unregisterToken = async (req, res) => {
    try {
        const { fcmToken } = req.body;

        if (!fcmToken) {
            return res.status(400).json({
                success: false,
                message: "fcmToken is required",
            });
        }

        await removeDeviceToken(fcmToken);

        return res.status(200).json({
            success: true,
            message: "Device token removed successfully",
        });
    } catch (error) {
        console.error("unregisterToken error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to remove device token",
        });
    }
}

// export const sendSingleNotification = async (req, res) => {
//     try {
//         const { userId, title, body, type } = req.body;

//         if (!userId || !title || !body) {
//             return res.status(400).json({
//                 success: false,
//                 message: "userId, title, and body are required",
//             });
//         }

//         const result = await sendPushToUser({
//             userId,
//             title,
//             body,
//             type,
//         });

//         return res.status(200).json({
//             success: true,
//             message: "Notification processed successfully",
//             data: result,
//         });
//     } catch (error) {
//         console.error("sendSingleNotification error:", error);
//         return res.status(500).json({
//             success: false,
//             message: "Failed to send notification",
//         });
//     }
// }

// export const sendSingleNotification1 = async (req, res) => {
//     try {

//         const result = await sendPushToUser({
//             userId: 2645,
//             title: "Test Notification",
//             body: "This Aaryan from backend test notification for web",
//             type: "test"
//         });

//         res.json({
//             success: true,
//             result
//         });

//     } catch (error) {
//         console.error(error);

//         res.status(500).json({
//             success: false,
//             message: "Notification failed"
//         });
//     }
// };

// export const sendBulkNotification = async (req, res) => {
//     try {
//         const { userIds, title, body, type, payload } = req.body;

//         if (!Array.isArray(userIds) || !userIds.length || !title || !body) {
//             return res.status(400).json({
//                 success: false,
//                 message: "userIds array, title, and body are required",
//             });
//         }

//         const results = await sendPushToManyUsers({
//             userIds,
//             title,
//             body,
//             type,
//             payload,
//         });

//         return res.status(200).json({
//             success: true,
//             message: "Bulk notifications processed successfully",
//             data: results,
//         });
//     } catch (error) {
//         console.error("sendBulkNotification error:", error);
//         return res.status(500).json({
//             success: false,
//             message: "Failed to send bulk notifications",
//         });
//     }
// }

// export const getMyNotifications = async (req, res) => {
//     try {
//         const userId = req.user.id;
//         const page = Number(req.query.page || 1);
//         const limit = Number(req.query.limit || 20);
//         const offset = (page - 1) * limit;

//         const result = await db.query(
//             `
//       SELECT id, title, body, type, payload, created_at
//       FROM tbl_notifications
//       WHERE user_id = $1
//       ORDER BY created_at DESC
//       LIMIT $2 OFFSET $3
//       `,
//             [userId, limit, offset]
//         );

//         return res.status(200).json({
//             success: true,
//             data: result.rows,
//             pagination: { page, limit },
//         });
//     } catch (error) {
//         console.error("getMyNotifications error:", error);
//         return res.status(500).json({
//             success: false,
//             message: "Failed to fetch notifications",
//         });
//     }
// }

// export const markNotificationAsRead = async (req, res) => {
//     try {
//         const userId = req.user.id;
//         const notificationId = req.params.id;

//         const result = await db.query(
//             `
//       UPDATE tbl_notifications
//       SET is_read = TRUE, updated_at = CURRENT_TIMESTAMP
//       WHERE id = $1 AND user_id = $2
//       RETURNING *;
//       `,
//             [notificationId, userId]
//         );

//         return res.status(200).json({
//             success: true,
//             message: "Notification marked as read",
//             data: result.rows[0] || null,
//         });
//     } catch (error) {
//         console.error("markNotificationAsRead error:", error);
//         return res.status(500).json({
//             success: false,
//             message: "Failed to mark notification as read",
//         });
//     }
// }

// export const getUnreadCount = async (req, res) => {
//     try {
//         const userId = req.user.id;

//         const result = await db.query(
//             `
//       SELECT COUNT(*)::int AS unread_count
//       FROM tbl_notifications
//       WHERE user_id = $1 AND is_read = FALSE
//       `,
//             [userId]
//         );

//         return res.status(200).json({
//             success: true,
//             data: result.rows[0],
//         });
//     } catch (error) {
//         console.error("getUnreadCount error:", error);
//         return res.status(500).json({
//             success: false,
//             message: "Failed to fetch unread count",
//         });
//     }
// }