import db from "../config/db.js";

export const registerDeviceToken = async ({ userId, fcmToken, platform }) => {

  const query = `
    INSERT INTO tbl_user_device_tokens (user_id, fcm_token, platform, is_active, created_at, updated_at)
    VALUES ($1, $2, $3, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    ON CONFLICT (fcm_token)
    DO UPDATE SET
      user_id = EXCLUDED.user_id,
      platform = EXCLUDED.platform,
      is_active = TRUE,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *;
  `;

  const result = await db.query(query, [userId, fcmToken, platform]);

  return result.rows[0];
};

export const removeDeviceToken = async (fcmToken) => {

  const query = `
    UPDATE tbl_user_device_tokens
    SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP
    WHERE fcm_token = $1
    RETURNING *;
  `;

  const result = await db.query(query, [fcmToken]);

  return result.rows[0];
};