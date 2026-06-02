import pool from '../../../../../../config/db.js';
import xlsx from 'xlsx';
import path from 'path';

function safeNumeric(val) {
  if (val == null || val === '') return null;
  if (typeof val === 'number') return val;
  const str = val.toString().trim().replace(/,/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
}

function getVal(row, ...keys) {
  for (const key of keys) {
    // Try normalized match (remove spaces, underscores, dashes, BOMs, etc.)
    const normalize = (str) => str.toLowerCase().replace(/[^a-z0-9]/g, '');
    const normalizedKey = normalize(key);
    
    for (const rowKey of Object.keys(row)) {
      if (normalize(rowKey) === normalizedKey) {
        if (row[rowKey] !== undefined && row[rowKey] !== '') return row[rowKey];
      }
    }
  }
  return null;
}

import fs from 'fs';

// ✅ Upload Credit Cards from CSV/XLSX (No Multer)
export const uploadCreditCards = async (req, res) => {
  try {
    const { fileName, base64Data } = req.body;
    if (!fileName || !base64Data) {
      return res.status(400).json({ success: false, message: 'No file uploaded ❌' });
    }

    const ext = path.extname(fileName).toLowerCase();
    
    // Extract base64 content
    const base64Content = base64Data.includes(';base64,') ? base64Data.split(';base64,').pop() : base64Data;
    const fileBuffer = Buffer.from(base64Content, 'base64');
    
    // File is processed directly from memory (fileBuffer)

    let rows = [];

    if (ext === '.csv') {
      const data = fileBuffer.toString('utf-8');
      const workbook = xlsx.read(data, { type: 'string' });
      rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    } else {
      const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
      rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    }

    if (!rows.length) {
      return res.status(400).json({ success: false, message: 'Empty file ❌' });
    }

    const cleanData = [];

    for (const r of rows) {
      const card_name = getVal(r, 'card name', 'card_name', 'cardname')?.toString().trim();
      if (!card_name) continue;

      const rawStatus = getVal(r, 'status')?.toString().toUpperCase().trim();
      const finalStatus = rawStatus === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';

      cleanData.push([
        card_name,
        getVal(r, 'bank name', 'bank_name', 'bank') || null,
        getVal(r, 'card type', 'card_type', 'type') || null,
        getVal(r, 'annual fee', 'annual_fee', 'fee')?.toString() || null,
        finalStatus,
        getVal(r, 'image url', 'image_url', 'image') || null,
        getVal(r, 'joining fee', 'joining_fee') || null,
        getVal(r, 'category') || null,
        getVal(r, 'best for', 'best_for') || null,
        getVal(r, 'tags') || null,
        getVal(r, 'highlights') || null,
        getVal(r, 'detailed features', 'detailed_features') || null
      ]);
    }

    if (!cleanData.length) {
      return res.status(400).json({ success: false, message: 'No valid data found in file ❌' });
    }

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const BATCH_SIZE = 50;
      const COLS_PER_ROW = 12;

      for (let i = 0; i < cleanData.length; i += BATCH_SIZE) {
        const batch = cleanData.slice(i, i + BATCH_SIZE);

        const values = batch.map((_, j) => {
          const base = j * COLS_PER_ROW;
          return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, $${base + 7}, $${base + 8}, $${base + 9}, $${base + 10}, $${base + 11}, $${base + 12}, NOW(), NOW())`;
        }).join(', ');

        await client.query(
          `INSERT INTO tbl_credit_cards (
             card_name, bank_name, card_type, annual_fee, status, image_url,
             joining_fee, category, best_for, tags, highlights, detailed_features,
             created_at, updated_at
           )
           VALUES ${values}
           ON CONFLICT (card_name, bank_name) DO UPDATE SET
             card_type  = EXCLUDED.card_type,
             annual_fee = EXCLUDED.annual_fee,
             status     = EXCLUDED.status,
             image_url  = COALESCE(EXCLUDED.image_url, tbl_credit_cards.image_url),
             joining_fee = EXCLUDED.joining_fee,
             category   = EXCLUDED.category,
             best_for   = EXCLUDED.best_for,
             tags       = EXCLUDED.tags,
             highlights = EXCLUDED.highlights,
             detailed_features = EXCLUDED.detailed_features,
             updated_at = NOW()`,
          batch.flat()
        );
      }

      await client.query('COMMIT');
      return res.json({ success: true, inserted: cleanData.length });
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('CREDIT CARD UPLOAD ERROR:', error);
      return res.status(500).json({ success: false, message: error.message });
    } finally {
      client.release();
    }
  } catch (err) {
    console.error('CREDIT CARD UPLOAD ERROR:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ✅ Get All Credit Cards
export const getAllCreditCards = async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM tbl_credit_cards ORDER BY created_at DESC`);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('GET CREDIT CARDS ERROR:', err);
    res.status(500).json({ success: false, message: 'Fetch failed ❌', error: err.message });
  }
};

// ✅ Update Credit Card
export const updateCreditCard = async (req, res) => {
  const { id } = req.params;
  const { card_name, bank_name, card_type, annual_fee, status, image_url, joining_fee, category, best_for, tags, highlights, detailed_features } = req.body;

  if (!id) {
    return res.status(400).json({ message: 'ID is required ❌' });
  }

  try {
    const result = await pool.query(
      `UPDATE tbl_credit_cards
       SET card_name = $1,
           bank_name = $2,
           card_type = $3,
           annual_fee = $4,
           status = $5,
           image_url = $6,
           joining_fee = $7,
           category = $8,
           best_for = $9,
           tags = $10,
           highlights = $11,
           detailed_features = $12,
           updated_at = NOW()
       WHERE id = $13
       RETURNING *`,
      [
        card_name?.trim() || null,
        bank_name?.trim() || null,
        card_type?.trim() || null,
        annual_fee?.trim() || null,
        status?.trim() || 'ACTIVE',
        image_url?.trim() || null,
        joining_fee?.trim() || null,
        category?.trim() || null,
        best_for?.trim() || null,
        tags?.trim() || null,
        highlights?.trim() || null,
        detailed_features?.trim() || null,
        id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Credit Card not found ❌' });
    }

    return res.json({ message: 'Credit Card updated successfully ✅', data: result.rows[0] });
  } catch (err) {
    console.error('UPDATE ERROR:', err);
    return res.status(500).json({ message: 'Update failed ❌', error: err.message });
  }
};

// ✅ Delete Credit Card
export const deleteCreditCard = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ message: 'ID is required' });
    }

    const result = await pool.query(
      `DELETE FROM tbl_credit_cards WHERE id = $1 RETURNING *`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Credit Card not found' });
    }

    res.status(200).json({ message: 'Credit Card deleted successfully ✅', deleted: result.rows[0] });
  } catch (err) {
    console.error('DELETE ERROR:', err);
    res.status(500).json({ message: 'Delete failed ❌', error: err.message });
  }
};
