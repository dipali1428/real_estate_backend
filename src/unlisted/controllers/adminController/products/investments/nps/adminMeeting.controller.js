import pool from '../../../../../../config/db.js';
import { Resend } from 'resend';
import dotenv from 'dotenv';

dotenv.config();

const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Get All Meetings
 */
export const getAllMeetings = async (req, res) => {
    try {
        const query = `
            SELECT m.*, u.name as customer_name, u.email as customer_email 
            FROM tbl_nps_meetings m
            LEFT JOIN tbl_registeredusers u ON m.user_id = u.id
            ORDER BY m.meeting_date DESC, m.meeting_time DESC
        `;
        const result = await pool.query(query);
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
        console.error('Get Meetings Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * Get Meeting By ID
 */
export const getMeetingById = async (req, res) => {
    try {
        const { id } = req.params;
        const query = `
            SELECT m.*, u.name as customer_name, u.email as customer_email 
            FROM tbl_nps_meetings m
            LEFT JOIN tbl_registeredusers u ON m.user_id = u.id
            WHERE m.id = $1 
            LIMIT 1
        `;
        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Meeting not found' });
        }

        return res.status(200).json({
            success: true,
            data: result.rows[0],
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * Update Meeting (General update/Reschedule)
 */
export const updateMeeting = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            meeting_date,
            meeting_time,
            topic,
            note,
            meeting_type,
            status,
            phone,
            meeting_link
        } = req.body;

        const finalQuery = `
            UPDATE tbl_nps_meetings 
            SET 
                meeting_date = COALESCE($1, meeting_date),
                meeting_time = COALESCE($2, meeting_time),
                topic = COALESCE($3, topic),
                note = COALESCE($4, note),
                meeting_type = COALESCE($5, meeting_type),
                status = COALESCE($6, status),
                whatsapp_number = COALESCE($7, whatsapp_number),
                meeting_link = COALESCE($8, meeting_link),
                updated_at = NOW()
            WHERE id = $9 
            RETURNING *
        `;

        const result = await pool.query(finalQuery, [
            meeting_date || null,
            meeting_time || null,
            topic || null,
            note || null,
            meeting_type || null,
            status || null,
            phone || null,
            meeting_link || null,
            id
        ]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Meeting not found' });
        }

        const updatedMeeting = result.rows[0];

        // Fetch User Data for Email
        const userResult = await pool.query(
            'SELECT name, email FROM tbl_registeredusers WHERE id = $1',
            [updatedMeeting.user_id]
        );

        if (userResult.rows.length > 0) {
            const { name, email } = userResult.rows[0];
            const formattedDate = new Date(updatedMeeting.meeting_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

            // Send Update Email via Resend
            try {
                await resend.emails.send({
                    from: "Infinity Arthvishva <no-reply@infinityarthvishva.com>",
                    to: email,
                    cc: "shitolerutuja198@gmail.com",
                    subject: `NPS Meeting Updated: ${updatedMeeting.topic} - Infinity Arthvishva`,
                    html: `
                    <div style="font-family: Arial, sans-serif; background-color: #f9f9f9; padding: 20px;">
                        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); overflow: hidden;">
                            <div style="text-align: center; padding: 25px 0; background-color: #ffffff;">
                                <img src="https://www.infinityarthvishva.com/logo.png" alt="Infinity Arthvishva Logo" style="width: 160px; height: auto;" />
                            </div>

                            <div style="background: linear-gradient(90deg, #2076C7, #1CADA3); color: #ffffff; padding: 30px; text-align: center;">
                                <h2 style="margin: 0; font-size: 24px; font-weight: bold;">NPS Meeting Rescheduled</h2>
                                <p style="margin: 10px 0 0; font-size: 16px; opacity: 0.9;">Topic: ${updatedMeeting.topic}</p>
                            </div>

                            <div style="padding: 40px; color: #333333; line-height: 1.8;">
                                <p style="font-size: 18px; margin-bottom: 20px;">Dear <b>${name}</b>,</p>
                                <p style="font-size: 16px;">This is to inform you that your NPS consultation meeting has been updated with the following details:</p>
                                
                                <div style="background-color: #f8fafc; border-radius: 15px; padding: 25px; margin: 30px 0; border: 1px solid #e2e8f0;">
                                    <div style="margin-bottom: 15px;">
                                        <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">New Date & Time</p>
                                        <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold; color: #1e293b;">${formattedDate} at ${updatedMeeting.meeting_time}</p>
                                    </div>
                                    <div style="margin-bottom: 15px;">
                                        <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Meeting Type</p>
                                        <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold; color: #1e293b;">${updatedMeeting.meeting_type ? updatedMeeting.meeting_type.charAt(0).toUpperCase() + updatedMeeting.meeting_type.slice(1) : 'N/A'}</p>
                                    </div>
                                    <div style="margin-bottom: 15px;">
                                        <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Meeting Link</p>
                                        <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold;"><a href="https://meet.google.com/oio-bdwb-cxy" style="color: #2076C7; text-decoration: none;">Join Google Meet</a></p>
                                    </div>
                                    <div>
                                        <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Status</p>
                                        <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold; color: #2076C7;">${updatedMeeting.status.charAt(0).toUpperCase() + updatedMeeting.status.slice(1)}</p>
                                    </div>
                                </div>

                                <p style="font-size: 15px;">Our expert advisor will join you at the newly scheduled time.</p>

                                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 35px 0;"/>

                                <div style="font-size: 13px; color: #64748b;">
                                    <p style="margin: 0;">📧 <b>Support:</b> info@infinityarthvishva.com</p>
                                    <p style="margin: 5px 0;">📞 <b>Toll-Free:</b> 1800 532 7600</p>
                                    <p style="margin: 5px 0;">🌐 <b>Website:</b> <a href="https://www.infinityarthvishva.com" style="color: #2076C7; text-decoration: none;">www.infinityarthvishva.com</a></p>
                                </div>

                                <p style="font-weight: bold; margin-top: 30px; font-size: 16px; color: #1e293b;">Best regards,<br/><span style="color: #2076C7;">Team Infinity Arthvishva</span></p>
                            </div>
                        </div>
                    </div>
                    `,
                });
            } catch (emailErr) {
                console.error("Resend NPS Meeting Update Email Error:", emailErr);
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Meeting updated successfully',
            data: updatedMeeting,
        });
    } catch (error) {
        console.error('Update Meeting Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * Update Meeting Status
 */
export const updateMeetingStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const query = 'UPDATE tbl_nps_meetings SET status = $1 WHERE id = $2 RETURNING *';
        const result = await pool.query(query, [status.toUpperCase(), id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Meeting not found' });
        }

        const updatedMeeting = result.rows[0];

        // Fetch user details for notification
        const userResult = await pool.query(
            'SELECT name, email FROM tbl_registeredusers WHERE id = $1',
            [updatedMeeting.user_id]
        );

        if (userResult.rows.length > 0) {
            const { name, email } = userResult.rows[0];
            const formattedDate = new Date(updatedMeeting.meeting_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

            try {
                await resend.emails.send({
                    from: "Infinity Arthvishva <no-reply@infinityarthvishva.com>",
                    to: email,
                    cc: "shitolerutuja198@gmail.com",
                    subject: `Meeting Status Updated: ${updatedMeeting.topic} - Infinity Arthvishva`,
                    html: `
                    <div style="font-family: Arial, sans-serif; background-color: #f9f9f9; padding: 20px;">
                        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); overflow: hidden;">
                            <div style="text-align: center; padding: 25px 0; background-color: #ffffff;">
                                <img src="https://www.infinityarthvishva.com/logo.png" alt="Infinity Arthvishva Logo" style="width: 160px; height: auto;" />
                            </div>

                            <div style="background: linear-gradient(90deg, #2076C7, #1CADA3); color: #ffffff; padding: 30px; text-align: center;">
                                <h2 style="margin: 0; font-size: 24px; font-weight: bold;">Meeting Status Updated</h2>
                                <p style="margin: 10px 0 0; font-size: 16px; opacity: 0.9;">${updatedMeeting.topic}</p>
                            </div>

                            <div style="padding: 40px; color: #333333; line-height: 1.8;">
                                <p style="font-size: 18px; margin-bottom: 20px;">Dear <b>${name}</b>,</p>
                                <p style="font-size: 16px;">The status of your scheduled meeting has been updated to <b>${status.toUpperCase()}</b>.</p>
                                
                                <div style="background-color: #f8fafc; border-radius: 15px; padding: 25px; margin: 30px 0; border: 1px solid #e2e8f0;">
                                    <div style="margin-bottom: 15px;">
                                        <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">Date & Time</p>
                                        <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold; color: #1e293b;">${formattedDate} at ${updatedMeeting.meeting_time}</p>
                                    </div>
                                    <div>
                                        <p style="margin: 0; font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: bold; letter-spacing: 1px;">New Status</p>
                                        <p style="margin: 5px 0 0; font-size: 16px; font-weight: bold; color: ${status === 'completed' ? '#10b981' : '#f43f5e'}; text-transform: uppercase;">${status}</p>
                                    </div>
                                </div>

                                <p style="font-size: 15px;">If you have any questions regarding this status change, please feel free to reach out to us.</p>

                                <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 35px 0;"/>

                                <div style="font-size: 13px; color: #64748b;">
                                    <p style="margin: 0;">📧 <b>Support:</b> info@infinityarthvishva.com</p>
                                    <p style="margin: 5px 0;">📞 <b>Toll-Free:</b> 1800 532 7600</p>
                                </div>

                                <p style="font-weight: bold; margin-top: 30px; font-size: 16px; color: #1e293b;">Best regards,<br/><span style="color: #2076C7;">Team Infinity Arthvishva</span></p>
                            </div>
                        </div>
                    </div>
                    `,
                });
            } catch (emailErr) {
                console.error("Resend Status Email Error:", emailErr);
            }
        }

        return res.status(200).json({
            success: true,
            message: 'Meeting status updated',
            data: updatedMeeting,
        });
    } catch (error) {
        console.error('Update Status Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};


/**
 * Delete Meeting
 */
export const deleteMeeting = async (req, res) => {
    try {
        const { id } = req.params;
        const query = 'DELETE FROM tbl_nps_meetings WHERE id = $1 RETURNING *';
        const result = await pool.query(query, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Meeting not found' });
        }

        return res.status(200).json({
            success: true,
            message: 'Meeting deleted successfully',
        });
    } catch (error) {
        console.error('Delete Meeting Error:', error);
        return res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
