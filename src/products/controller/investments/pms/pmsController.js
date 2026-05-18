import pool from '../../../../config/db.js';
import { Resend } from 'resend';
import dotenv from 'dotenv';

dotenv.config();
const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * GET All PMS Funds
 */
export const getAllPMSFunds = async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM tbl_pms_funds ORDER BY fund_name ASC');
        res.json(rows);
    } catch (err) {
        console.error('GET PMS FUNDS ERROR:', err);
        res.status(500).json({ success: false, message: 'Failed to fetch PMS funds' });
    }
};

/**
 * SCHEDULE PMS Meeting & Send Email
 */
export const schedulePMSMeeting = async (req, res) => {
    try {
        const { pms_fund_id, pms_fund_name, meeting_time, user_details } = req.body || {};
        
        if (!pms_fund_id) {
             return res.status(400).json({ success: false, message: "Missing pms_fund_id in request body" });
        }
        const userId = req.user?.id; // Assuming authenticateToken middleware is used

        if (!userId) {
            return res.status(401).json({ success: false, message: "User not authenticated" });
        }

        // 1. Fetch User Data (Name & Email)
        const userResult = await pool.query(
            'SELECT name, email FROM tbl_registeredusers WHERE id = $1',
            [userId]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const { name, email } = userResult.rows[0];

        // 2. Save Meeting to Database
        const meetingResult = await pool.query(
            `INSERT INTO tbl_pms_meetings (
                user_id, pms_fund_id, pms_fund_name, meeting_time, 
                whatsapp_number, notify_whatsapp, notify_email, meet_link
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
            [
                userId,
                pms_fund_id,
                pms_fund_name,
                meeting_time,
                user_details?.whatsapp,
                user_details?.notifyWhatsApp || true,
                user_details?.notifyEmail || true,
                user_details?.meetLink
            ]
        );

        const meeting = meetingResult.rows[0];
        const formattedDate = new Date(meeting_time).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
        const formattedTime = new Date(meeting_time).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

        // 3. Send Email via Resend
        if (user_details?.notifyEmail !== false) {
            try {
                await resend.emails.send({
                    from: "Infinity Arthvishva <no-reply@infinityarthvishva.com>",
                    to: email,
                    cc: "rahul@infinityinvestments.co.in",
                    subject: `Meeting Scheduled: ${pms_fund_name} - Infinity Arthvishva`,
                    html: `
                    <div style="font-family: Arial, sans-serif; background-color: #f9f9f9; padding: 20px;">
                        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); overflow: hidden;">
                            <div style="text-align: center; padding: 25px 0; background-color: #ffffff;">
                                <img src="https://www.infinityarthvishva.com/logo.png" alt="Infinity Arthvishva Logo" style="width: 160px; height: auto;" />
                            </div>

                            <div style="background: linear-gradient(90deg, #2076C7, #1CADA3); color: #ffffff; padding: 30px; text-align: center;">
                                <h2 style="margin: 0; font-size: 24px; font-weight: bold;">Meeting Scheduled Successfully</h2>
                                <p style="margin: 10px 0 0; font-size: 16px; opacity: 0.9;">Consultation for ${pms_fund_name}</p>
                            </div>

                            <div style="padding: 40px; color: #333333; line-height: 1.8;">
                                <p style="font-size: 18px; margin-bottom: 20px;">Dear <b>${name}</b>,</p>
                                <p style="font-size: 16px;">We are pleased to confirm that your consultation meeting for the <b>${pms_fund_name}</b> strategy has been successfully scheduled.</p>
                                
                                <div style="background-color: #f8fafc; border-radius: 15px; padding: 25px; margin: 30px 0; border: 1px solid #e2e8f0;">
                                    <div style="margin-bottom: 15px;">
                                        <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Date & Time</p>
                                        <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold; color: #1e293b;">${formattedDate} at ${formattedTime}</p>
                                    </div>
                                    <div style="margin-bottom: 15px;">
                                        <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Meeting Link</p>
                                        <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold;"><a href="${user_details?.meetLink}" style="color: #2076C7; text-decoration: none;">Join Google Meet</a></p>
                                    </div>
                                    <div>
                                        <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Status</p>
                                        <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold; color: #10b981;">Confirmed</p>
                                    </div>
                                </div>

                                <p style="font-size: 15px;">A calendar invitation has also been sent to your email. Our expert advisor will join you at the scheduled time to discuss your investment objectives in detail.</p>

                                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 35px 0;"/>

                                <div style="font-size: 13px; color: #64748b;">
                                    <p style="margin: 0;">📧 <b>Support:</b> info@infinityarthvishva.com</p>
                                    <p style="margin: 5px 0;">📞 <b>Toll-Free:</b> 1800 532 7600</p>
                                    <p style="margin: 5px 0;">🌐 <b>Website:</b> <a href="https://www.infinityarthvishva.com" style="color: #2076C7; text-decoration: none;">www.infinityarthvishva.com</a></p>
                                </div>

                                <p style="font-weight: bold; margin-top: 30px; font-size: 16px; color: #1e293b;">Best regards,<br/><span style="color: #2076C7;">Team Infinity Arthvishva</span></p>

                                <small style="display: block; color: #94a3b8; font-size: 11px; text-align: center; margin-top: 40px; line-height: 1.4;">
                                    This is an automated notification from Infinity Arthvishva Systems. Please do not reply directly to this email.
                                </small>
                            </div>
                        </div>
                    </div>
                    `,
                });
            } catch (emailErr) {
                console.error("Resend Meeting Email Error:", emailErr);
            }
        }

        res.status(201).json({
            success: true,
            message: "Meeting scheduled successfully",
            data: meeting
        });

    } catch (err) {
        console.error('SCHEDULE MEETING ERROR:', err);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to schedule meeting',
            details: err.message
        });
    }
};

/**
 * Get the status of a PMS meeting
 * GET /api/products/investments/pms/meetings/status/:id
 */
export const getPMSMeetingStatus = async (req, res) => {
    const { id } = req.params;

    try {
        const query = "SELECT * FROM tbl_pms_meetings WHERE id = $1";
        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Meeting not found" });
        }

        res.json(result.rows[0]);
    } catch (error) {
        console.error("Error fetching meeting status:", error);
        res.status(500).json({ 
            error: "Failed to fetch meeting status", 
            details: error.message 
        });
    }
};
