import crypto from "crypto";
import pool from "../config/db.js";

// Razorpay Webhook Handler
// export const razorpayWebhook = async (req, res) => {
//   const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

//   const signature = req.headers["x-razorpay-signature"];

//   const expected = crypto
//     .createHmac("sha256", secret)
//     .update(JSON.stringify(req.body))
//     .digest("hex");

//   if (expected !== signature) {
//     return res.status(400).send("Invalid signature");
//   }

//   const event = req.body;

//   if (event.event === "payment.captured") {
//     const payment = event.payload.payment.entity;

//     await pool.query(
//       `UPDATE tbl_dsa_payments
//        SET status='PAID', paid_at=NOW()
//        WHERE razorpay_order_id=$1`,
//       [payment.order_id]
//     );
//   }

//   res.json({ status: "ok" });
// };

// CashFree Webhook Handler
// export const cashfreeWebhook = async (req, res) => {
//   try {
//     const signature = req.headers["x-webhook-signature"];

//     // 🔐 verify webhook signature
//     const expected = crypto
//       .createHmac("sha256", process.env.CASHFREE_WEBHOOK_SECRET)
//       .update(JSON.stringify(req.body))
//       .digest("base64");

//     if (signature !== expected) {
//       return res.status(400).send("Invalid signature");
//     }

//     const data = req.body;

//     if (data.type === "PAYMENT_SUCCESS_WEBHOOK") {
//       const orderId = data.data.order.order_id;

//       const result = await pool.query(
//         `SELECT * FROM tbl_dsa_payments WHERE cf_order_id=$1`,
//         [orderId]
//       );

//       if (result.rows.length) {
//         const payment = result.rows[0];

//         await pool.query(
//           `UPDATE tbl_dsa_payments 
//            SET status='PAID', paid_at=NOW()
//            WHERE cf_order_id=$1`,
//           [orderId]
//         );

//         // 🔥 BACKUP AGREEMENT CREATION
//         if (!payment.agreement_id) {
//           const agreement = await createAgreement(payment.user_id, "PAY_DIRECTLY");

//           await pool.query(
//             `UPDATE tbl_dsa_payments 
//              SET agreement_id=$1 
//              WHERE cf_order_id=$2`,
//             [agreement.id, orderId]
//           );
//         }
//       }
//     }

//     res.json({ status: "ok" });

//   } catch (err) {
//     res.status(500).send("Webhook error");
//   }
// };

export const cashfreeWebhook = async (req, res) => {
    const client = await pool.connect();

    try {
        const signature = req.headers["x-webhook-signature"];
        const rawBody = req.body;

        console.log("BODY TYPE:", typeof req.body);
        console.log("IS BUFFER:", Buffer.isBuffer(req.body));
        console.log("BODY:", req.body);

        // 🔐 VERIFY SIGNATURE (as per docs)
        const expected = crypto
            .createHmac("sha256", process.env.CASHFREE_WEBHOOK_SECRET)
            .update(rawBody)
            .digest("base64");

        if (signature !== expected) {
            return res.status(400).send("Invalid signature");
        }

        // const data = req.body;
        const data = JSON.parse(rawBody.toString());

        const orderId = data?.data?.order?.order_id;
        const paymentData = data?.data?.payment;

        if (!orderId || !paymentData) {
            return res.json({ status: "invalid_payload" });
        }

        await client.query("BEGIN");

        const result = await client.query(
            `SELECT * FROM tbl_dsa_payments 
       WHERE cf_order_id=$1 
       FOR UPDATE`,
            [orderId]
        );

        if (!result.rows.length) {
            await client.query("COMMIT");
            return res.json({ status: "not_found" });
        }

        const payment = result.rows[0];

        // ✅ IDEMPOTENCY
        if (payment.status === "PAID" && data.type === "PAYMENT_SUCCESS_WEBHOOK") {
            await client.query("COMMIT");
            return res.json({ status: "already_processed" });
        }

        // 🔥 HANDLE EVENTS
        if (data.type === "PAYMENT_SUCCESS_WEBHOOK") {
            await client.query(
                `UPDATE tbl_dsa_payments 
         SET status='PAID',
             cf_payment_id=$1,
             paid_at=$2,
             metadata=$3
         WHERE cf_order_id=$4`,
                [
                    paymentData.cf_payment_id,
                    paymentData.payment_time,
                    JSON.stringify({
                        payment_group: paymentData.payment_group,
                        payment_method: paymentData.payment_method,
                        bank_reference: paymentData.bank_reference,
                        message: paymentData.payment_message,
                    }),
                    orderId
                ]
            );
        }

        if (data.type === "PAYMENT_FAILED_WEBHOOK") {
            await client.query(
                `UPDATE tbl_dsa_payments 
         SET status='FAILED',
             metadata=$1
         WHERE cf_order_id=$2`,
                [
                    JSON.stringify({
                        error: data.data.error_details,
                        message: paymentData.payment_message,
                    }),
                    orderId
                ]
            );
        }

        if (data.type === "PAYMENT_USER_DROPPED_WEBHOOK") {
            await client.query(
                `UPDATE tbl_dsa_payments 
         SET status='FAILED',
             metadata=$1
         WHERE cf_order_id=$2`,
                [
                    JSON.stringify({
                        message: paymentData.payment_message,
                        reason: "USER_DROPPED"
                    }),
                    orderId
                ]
            );
        }

        await client.query("COMMIT");

        return res.json({ status: "ok" });

    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Webhook Error:", err.message);

        return res.status(500).send("Webhook error");

    } finally {
        client.release();
    }
};