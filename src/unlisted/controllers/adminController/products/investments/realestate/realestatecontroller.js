import pool from '../../../../../../config/db.js';
import xlsx from 'xlsx';
import path from 'path';

/**
 * Safely parse an integer value that may have been corrupted by Excel
 * date auto-formatting (e.g. "Dec-18" → 18, "Jan-5" → 5).
 */
function safeInt(val) {
  if (val == null || val === '') return null;
  if (typeof val === 'number') return Math.round(val);
  const str = val.toString().trim();
  const direct = parseInt(str, 10);
  if (!isNaN(direct) && String(direct) === str) return direct;
  const match = str.match(/(\d+)/);
  if (match) return parseInt(match[1], 10);
  return null;
}

/**
 * Safely parse a numeric/decimal value (for NUMERIC/BIGINT columns).
 */
function safeNumeric(val) {
  if (val == null || val === '') return null;
  if (typeof val === 'number') return val;
  const str = val.toString().trim().replace(/,/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
}

/**
 * Get a value from a row object by trying multiple possible header names.
 * CSV headers may vary in casing or formatting.
 */
function getVal(row, ...keys) {
  for (const key of keys) {
    if (row[key] !== undefined && row[key] !== '') return row[key];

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

// Utility helper to parse multipart/form-data CSV/Excel uploads without multer
const parseMultipartCSV = (req) => {
  return new Promise((resolve, reject) => {
    const contentType = req.headers['content-type'] || '';
    const boundaryMatch = contentType.match(/boundary=(.+)$/);
    if (!boundaryMatch) {
      return reject(new Error('No boundary found in Content-Type header'));
    }
    let boundary = boundaryMatch[1];
    if (boundary.startsWith('"') && boundary.endsWith('"')) {
      boundary = boundary.slice(1, -1);
    }
    
    let chunks = [];
    req.on('data', (chunk) => {
      chunks.push(chunk);
    });
    
    req.on('end', () => {
      try {
        const buffer = Buffer.concat(chunks);
        const boundaryBuffer = Buffer.from('--' + boundary);
        
        let lastIdx = 0;
        let idx = buffer.indexOf(boundaryBuffer);
        
        while (idx !== -1) {
          const part = buffer.slice(lastIdx, idx);
          if (part.length > 0) {
            let headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
            let headerLength = 4;
            if (headerEnd === -1) {
              headerEnd = part.indexOf(Buffer.from('\n\n'));
              headerLength = 2;
            }
            
            if (headerEnd !== -1) {
              const headerStr = part.slice(0, headerEnd).toString('utf-8');
              if (headerStr.includes('filename=')) {
                const filenameMatch = headerStr.match(/filename="([^"]+)"/i);
                const fileName = filenameMatch ? filenameMatch[1] : 'uploaded_file.csv';
                
                let fileData = part.slice(headerEnd + headerLength);
                // Strip leading \r\n or \n if present in the data part
                if (fileData.slice(0, 2).toString() === '\r\n') {
                  fileData = fileData.slice(2);
                } else if (fileData.slice(0, 1).toString() === '\n') {
                  fileData = fileData.slice(1);
                }
                // Strip trailing \r\n or \n
                if (fileData.slice(-2).toString() === '\r\n') {
                  fileData = fileData.slice(0, -2);
                } else if (fileData.slice(-1).toString() === '\n') {
                  fileData = fileData.slice(0, -1);
                }
                return resolve({ fileName, fileBuffer: fileData });
              }
            }
          }
          lastIdx = idx + boundaryBuffer.length;
          idx = buffer.indexOf(boundaryBuffer, lastIdx);
        }
        reject(new Error('No file part found in request'));
      } catch (err) {
        reject(err);
      }
    });
    
    req.on('error', (err) => reject(err));
  });
};

export const uploadRealEstate = async (req, res) => {
  const client = await pool.connect();

  try {
    let fileName;
    let fileBuffer;
    const contentType = req.headers['content-type'] || '';

    if (contentType.includes('application/json')) {
      const { fileName: fName, base64Data } = req.body || {};
      if (!fName || !base64Data) {
        client.release();
        return res.status(400).json({ success: false, message: 'No file uploaded or missing fields (fileName/base64Data) ❌' });
      }
      fileName = fName;
      const base64Content = base64Data.includes(';base64,') ? base64Data.split(';base64,').pop() : base64Data;
      fileBuffer = Buffer.from(base64Content, 'base64');
    } else if (contentType.includes('multipart/form-data')) {
      try {
        const parsed = await parseMultipartCSV(req);
        fileName = parsed.fileName;
        fileBuffer = parsed.fileBuffer;
      } catch (parseErr) {
        client.release();
        return res.status(400).json({
          success: false,
          message: `Failed to parse form-data: ${parseErr.message} ❌`,
        });
      }
    } else {
      client.release();
      return res.status(400).json({
        success: false,
        message: "Unsupported Content-Type. Please use application/json or multipart/form-data. ❌",
      });
    }

    await client.query("BEGIN");

    /* ===========================
       PARSE FILE (header-based)
    =========================== */
    let rows = [];
    const ext = path.extname(fileName).toLowerCase();

    if (ext === ".csv") {
      const data = fileBuffer.toString("utf-8");
      const workbook = xlsx.read(data, { type: "string" });
      rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    } else {
      const workbook = xlsx.read(fileBuffer, { type: "buffer" });
      rows = xlsx.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]]);
    }

    if (!rows.length) throw new Error("Empty file");

    /* ===========================
       CLEAN DATA (header-based)
    =========================== */
    const cleanData = [];

    for (const r of rows) {
      const project_name = getVal(r, 'project_name')?.toString().trim();
      if (!project_name) continue;

      // Dynamic status logic
      const rawStatus = getVal(r, 'status')?.toString().toLowerCase().trim();
      const finalStatus = rawStatus === 'closed' ? 'INACTIVE' : 'ACTIVE';

      cleanData.push([
        project_name,
        getVal(r, 'developer_name') || null,
        getVal(r, 'project_type') || null,
        getVal(r, 'location') || null,
        safeInt(getVal(r, 'total_area')),
        getVal(r, 'rera_id') || null,
        safeNumeric(getVal(r, 'total_asset_value')),
        // [REMOVED] funded_percentage is no longer in the DB
        safeNumeric(getVal(r, 'min_investment')),
        safeNumeric(getVal(r, 'processing_fee')),
        safeInt(getVal(r, 'lockin_period_months')),
        safeNumeric(getVal(r, 'yield_percentage')),
        getVal(r, 'current_status') || null,
        finalStatus,
        (() => {
          const v = getVal(r, 'sanctions');
          if (v == null) return false;
          return v === true || v.toString().toUpperCase() === 'TRUE';
        })(),
        safeInt(getVal(r, 'total_units')),
        safeNumeric(getVal(r, 'market_price')),
        safeNumeric(getVal(r, 'discounted_price')),
        safeNumeric(getVal(r, 'buyback_price')),
        safeInt(getVal(r, 'buyback_duration_months')),
        getVal(r, 'ownership_structure') || null,
        getVal(r, 'trustee_name') || null,
        getVal(r, 'llp_name') || null,
        (() => {
          let img = getVal(r, 'image_url', 'image');
          if (img && typeof img === 'string') {
            // Step 1: Fix missing slash between .net and public (e.g., cloudfront.netpublic/ → cloudfront.net/public/)
            img = img.replace('cloudfront.netpublic/', 'cloudfront.net/public/');
            // Step 2: Remove any accidental double /public/public/ that the above fix may create
            img = img.replace('/public/public/', '/public/');
            // Step 3: Encode literal spaces in filenames
            img = img.replace(/ /g, '%20');
          }
          return img || null;
        })()
      ]);
    }

    if (!cleanData.length) {
      throw new Error("No valid data found");
    }

    /* ===========================
       BATCH INSERT
    =========================== */
    const BATCH_SIZE = 20;
    const COLS_PER_ROW = 23; // Decreased from 24

    for (let i = 0; i < cleanData.length; i += BATCH_SIZE) {

      const batch = cleanData.slice(i, i + BATCH_SIZE);

      const values = batch.map((_, j) => {
        const base = j * COLS_PER_ROW;
        return `(
          $${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},
          $${base + 6},$${base + 7},$${base + 8},$${base + 9},$${base + 10},
          $${base + 11},$${base + 12},$${base + 13},$${base + 14},
          $${base + 15},$${base + 16},$${base + 17},$${base + 18},
          $${base + 19},$${base + 20},$${base + 21},$${base + 22},
          $${base + 23},
          NOW(), NOW()
        )`;
      }).join(",");

      await client.query(
        `INSERT INTO tbl_real_estate_investments (
          project_name, developer_name, project_type, location,
          total_area, rera_id, total_asset_value,
          min_investment, processing_fee, lockin_period_months,
          yield_percentage, current_status, status,
          sanctions, total_units,
          market_price, discounted_price, buyback_price,
          buyback_duration_months, ownership_structure,
          trustee_name, llp_name,
          image_url, created_at, updated_at
        ) VALUES ${values}
        ON CONFLICT (project_name) DO UPDATE SET
          developer_name = EXCLUDED.developer_name,
          project_type = EXCLUDED.project_type,
          location = EXCLUDED.location,
          total_area = EXCLUDED.total_area,
          rera_id = EXCLUDED.rera_id,
          total_asset_value = EXCLUDED.total_asset_value,
          min_investment = EXCLUDED.min_investment,
          processing_fee = EXCLUDED.processing_fee,
          lockin_period_months = EXCLUDED.lockin_period_months,
          yield_percentage = EXCLUDED.yield_percentage,
          current_status = COALESCE(EXCLUDED.current_status, tbl_real_estate_investments.current_status),
          status = EXCLUDED.status,
          sanctions = EXCLUDED.sanctions,
          total_units = EXCLUDED.total_units,
          market_price = EXCLUDED.market_price,
          discounted_price = EXCLUDED.discounted_price,
          buyback_price = EXCLUDED.buyback_price,
          buyback_duration_months = EXCLUDED.buyback_duration_months,
          ownership_structure = EXCLUDED.ownership_structure,
          trustee_name = EXCLUDED.trustee_name,
          llp_name = EXCLUDED.llp_name,
          image_url = COALESCE(EXCLUDED.image_url, tbl_real_estate_investments.image_url),
          updated_at = NOW();`,
        batch.flat()
      );
    }

    await client.query("COMMIT");

    return res.json({
      success: true,
      inserted: cleanData.length
    });

  } catch (error) {
    await client.query("ROLLBACK");
    console.error("ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message
    });

  } finally {
    client.release();
  }
};

export const updateRealEstate = async (req, res) => {
  const { id } = req.params;
  const {
    project_name, developer_name, project_type, location,
    total_area, rera_id, total_asset_value,
    min_investment, processing_fee, lockin_period_months,
    yield_percentage, current_status, status,
    sanctions, total_units,
    market_price, discounted_price, buyback_price,
    buyback_duration_months, ownership_structure,
    trustee_name, llp_name,
    image_url
  } = req.body;

  if (!id) {
    return res.status(400).json({ message: "ID is required ❌" });
  }

  try {
    const result = await pool.query(
      `UPDATE tbl_real_estate_investments
             SET project_name = $1,
                 developer_name = $2,
                 project_type = $3,
                 location = $4,
                 total_area = $5,
                 rera_id = $6,
                 total_asset_value = $7,
                 min_investment = $8,
                 processing_fee = $9,
                 lockin_period_months = $10,
                 yield_percentage = $11,
                 current_status = $12,
                 status = $13,
                 sanctions = $14,
                 total_units = $15,
                 market_price = $16,
                 discounted_price = $17,
                 buyback_price = $18,
                 buyback_duration_months = $19,
                 ownership_structure = $20,
                 trustee_name = $21,
                 llp_name = $22,
                 image_url = $23,
                 updated_at = NOW()
             WHERE id = $24
             RETURNING *`,
      [
        project_name?.trim() || null,
        developer_name?.trim() || null,
        project_type?.trim() || null,
        location?.trim() || null,
        safeInt(total_area),
        rera_id?.trim() || null,
        safeNumeric(total_asset_value),
        safeNumeric(min_investment),
        safeNumeric(processing_fee),
        safeInt(lockin_period_months),
        safeNumeric(yield_percentage),
        current_status?.trim() || null,
        status?.trim() || 'ACTIVE',
        sanctions === true || sanctions === 'true' || sanctions === 'TRUE',
        safeInt(total_units),
        safeNumeric(market_price),
        safeNumeric(discounted_price),
        safeNumeric(buyback_price),
        safeInt(buyback_duration_months),
        ownership_structure?.trim() || null,
        trustee_name?.trim() || null,
        llp_name?.trim() || null,
        image_url?.trim() || null,
        id
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Real Estate Property not found ❌" });
    }

    return res.json({
      message: "Real Estate Property updated successfully ✅",
      data: result.rows[0]
    });

  } catch (err) {
    console.error("REAL ESTATE UPDATE ERROR:", err);
    return res.status(500).json({
      message: "Update failed ❌",
      error: err.message
    });
  }
};

/**
 * DELETE /api/unlisted/admin/real-estate/:id
 * Deletes a real estate property.
 */
export const deleteRealEstate = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        message: "Real Estate Property ID is required"
      });
    }

    const result = await pool.query(
      `DELETE FROM tbl_real_estate_investments WHERE id = $1 RETURNING *`,
      [id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Real Estate Property not found"
      });
    }

    res.status(200).json({
      message: "Real Estate Property deleted successfully ✅",
      deleted: result.rows[0]
    });

  } catch (err) {
    console.error("DELETE ERROR:", err);

    res.status(500).json({
      message: "Delete failed ❌",
      error: err.message
    });
  }
};

export default uploadRealEstate;