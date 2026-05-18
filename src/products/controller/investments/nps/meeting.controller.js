import pool from '../../../../config/db.js';
import { Resend } from 'resend';
import dotenv from 'dotenv';

dotenv.config();

const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Create Meeting
 */
export const createMeeting = async (req, res) => {
    try {
        const userId = req.user?.id || req.user?.userId || req.user?.user_id;
        const meetingData = req.body;



        if (!userId) {
            return res.status(401).json({ success: false, message: "User not authenticated" });
        }

        const {
            selectedDate,
            selectedTime,
            topic,
            note,
            meetingType,
            phone,
            whatsapp_number,
            notify_whatsapp
        } = meetingData;

        // 1. Fetch User Data (Name & Email) from tbl_registeredusers
        const userResult = await pool.query(
            'SELECT name, email FROM tbl_registeredusers WHERE id = $1',
            [userId]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({ success: false, message: `User with ID ${userId} not found in database` });
        }

        const { name, email } = userResult.rows[0];

        // 2. Check if slot exists
        const checkResult = await pool.query(
            'SELECT id FROM tbl_nps_meetings WHERE meeting_date = $1 AND meeting_time = $2 LIMIT 1',
            [selectedDate, selectedTime]
        );

        if (checkResult.rows.length > 0) {
            return res.status(400).json({ success: false, message: 'This meeting slot is already booked' });
        }

        // 3. Insert into database
        const insertQuery = `
            INSERT INTO tbl_nps_meetings (
                user_id, meeting_date, meeting_time, topic, note,
                whatsapp_number, notify_whatsapp, notify_email, meeting_link,
                meeting_type, status, created_at
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'PENDING', NOW())
            RETURNING *;
        `;

        const meetingLink = meetingType === 'in-person' ? null : 'https://meet.google.com/oio-bdwb-cxy';

        const values = [
            userId, selectedDate, selectedTime, topic, note || '',
            whatsapp_number || phone || null,
            notify_whatsapp !== undefined ? notify_whatsapp : true,
            true,
            meetingLink,
            meetingType
        ];

        const result = await pool.query(insertQuery, values);
        const meeting = result.rows[0];

        const formattedDate = new Date(selectedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
        const formattedTime = selectedTime;

        // 4. Send Email via Resend
        try {
            await resend.emails.send({
                from: "Infinity Arthvishva <no-reply@infinityarthvishva.com>",
                to: email,
                cc: "info@infinityarthvishva.com",
                subject: `NPS Meeting Scheduled: ${topic} - Infinity Arthvishva`,
                html: `
                <div style="font-family: Arial, sans-serif; background-color: #f9f9f9; padding: 20px;">
                    <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); overflow: hidden;">
                        <div style="text-align: center; padding: 25px 0; background-color: #ffffff;">
                            <img src="https://www.infinityarthvishva.com/logo.png" alt="Infinity Arthvishva Logo" style="width: 160px; height: auto;" />
                        </div>

                        <div style="background: linear-gradient(90deg, #2076C7, #1CADA3); color: #ffffff; padding: 30px; text-align: center;">
                            <h2 style="margin: 0; font-size: 24px; font-weight: bold;">NPS Meeting Scheduled Successfully</h2>
                            <p style="margin: 10px 0 0; font-size: 16px; opacity: 0.9;">Topic: ${topic}</p>
                        </div>

                        <div style="padding: 40px; color: #333333; line-height: 1.8;">
                            <p style="font-size: 18px; margin-bottom: 20px;">Dear <b>${name}</b>,</p>
                            <p style="font-size: 16px;">We are pleased to confirm that your consultation meeting for <b>NPS</b> has been successfully scheduled.</p>
                            
                            <div style="background-color: #f8fafc; border-radius: 15px; padding: 25px; margin: 30px 0; border: 1px solid #e2e8f0;">
                                <div style="margin-bottom: 15px;">
                                    <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Date & Time</p>
                                    <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold; color: #1e293b;">${formattedDate} at ${formattedTime}</p>
                                </div>
                                <div style="margin-bottom: 15px;">
                                    <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Meeting Type</p>
                                    <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold; color: #1e293b;">${meetingType.charAt(0).toUpperCase() + meetingType.slice(1)}</p>
                                </div>
                                ${meetingType !== 'in-person' ? `
                                <div>
                                    <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Meeting Link</p>
                                    <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold;"><a href="https://meet.google.com/oio-bdwb-cxy" style="color: #2076C7; text-decoration: none;">Join Google Meet</a></p>
                                </div>
                                ` : `
                                <div>
                                    <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Location</p>
                                    <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold;">1001 & 1201, 7 Business Square<br/>Shivajinagar, Pune, MH 411016</p>
                                </div>
                                `}
                                <div style="margin-top: 15px;">
                                    <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Status</p>
                                    <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold; color: #10b981;">Confirmed</p>
                                </div>
                            </div>

                            <p style="font-size: 15px;">Our expert advisor will join you at the scheduled time to discuss your NPS investment objectives in detail.</p>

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
            console.error("Resend NPS Meeting Email Error:", emailErr);
        }

        return res.status(201).json({
            success: true,
            message: 'Meeting scheduled successfully',
            data: meeting,
        });
    } catch (error) {
        console.error('Create Meeting Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to create meeting',
        });
    }
};

/**
 * Get My Meetings (for logged in user)
 */
export const getMyMeetings = async (req, res) => {
    try {
        const userId = req.user?.id || req.user?.userId || req.user?.user_id;

        if (!userId) {
            return res.status(401).json({ success: false, message: "User not authenticated" });
        }

        const query = `
            SELECT m.*, u.name as customer_name, u.email as customer_email 
            FROM tbl_nps_meetings m
            LEFT JOIN tbl_registeredusers u ON m.user_id = u.id
            WHERE m.user_id = $1 
            ORDER BY m.meeting_date DESC, m.meeting_time DESC
        `;
        const result = await pool.query(query, [userId]);
        const meetings = result.rows;
        const now = new Date();

        // Auto-update status for past meetings
        for (const meeting of meetings) {
            if (meeting.status?.toUpperCase() === 'PENDING') {
                try {
                    const meetingDate = new Date(meeting.meeting_date);
                    const [time, modifier] = meeting.meeting_time.split(' ');
                    let [hours, minutes] = time.split(':');

                    if (hours === '12') hours = '00';
                    if (modifier === 'PM') hours = parseInt(hours, 10) + 12;

                    meetingDate.setHours(parseInt(hours, 10), parseInt(minutes, 10), 0);

                    // Add 1 hour buffer for meeting duration
                    const meetingEndTime = new Date(meetingDate.getTime() + 60 * 60 * 1000);

                    if (meetingEndTime < now) {
                        await pool.query('UPDATE tbl_nps_meetings SET status = $1 WHERE id = $2', ['INCOMPLETE', meeting.id]);
                        meeting.status = 'INCOMPLETE';
                    }
                } catch (err) {
                    console.error(`Error auto-updating status for meeting ${meeting.id}:`, err);
                }
            }
        }

        return res.status(200).json({
            success: true,
            data: meetings,
        });
    } catch (error) {
        console.error('Get My Meetings Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * Update NPS meeting (Reschedule)
 */
export const updateMeeting = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id || req.user?.userId || req.user?.user_id;
        const { meeting_date, meeting_time, topic, note, meeting_type, whatsapp_number, notify_whatsapp } = req.body;

        if (!userId) {
            return res.status(401).json({ success: false, message: "User not authenticated" });
        }

        // Verify ownership
        const ownershipCheck = await pool.query(
            'SELECT * FROM tbl_nps_meetings WHERE id = $1 AND user_id = $2',
            [id, userId]
        );

        if (ownershipCheck.rows.length === 0) {
            return res.status(403).json({ success: false, message: "Unauthorized: Meeting not found or doesn't belong to you" });
        }

        const updateQuery = `
            UPDATE tbl_nps_meetings 
            SET meeting_date = $1, 
                meeting_time = $2, 
                topic = $3, 
                note = $4, 
                meeting_type = $5, 
                whatsapp_number = $6, 
                notify_whatsapp = $7,
                status = 'PENDING'
            WHERE id = $8 AND user_id = $9
            RETURNING *;
        `;

        const values = [
            meeting_date,
            meeting_time,
            topic,
            note,
            meeting_type,
            whatsapp_number,
            notify_whatsapp !== undefined ? notify_whatsapp : true,
            id,
            userId
        ];

        const result = await pool.query(updateQuery, values);

        return res.status(200).json({
            success: true,
            message: "Meeting rescheduled successfully",
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Update Meeting Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message || 'Failed to update meeting',
        });
    }
};
