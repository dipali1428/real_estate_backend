import multer from "multer";
import sharp from "sharp";
import { s3 } from "../config/s3.js";
import path from "path";
import crypto from "crypto";
import pool from "../config/db.js";
import { log } from "console";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 30 * 1024 * 1024 }, // 30MB
});

// ---------------------------- For Detail Lead Document Uploads ----------------------------
export const uploadAndCompress = upload.array("documents");

const sanitizeForS3 = (value) =>
  value.replace(/[^a-zA-Z0-9-_]/g, "_");

export const compressAndUploadToS3 = async (
  file,
  { userId, leadCode, department, document_key }
) => {
  const isImage = file.mimetype.startsWith("image/");
  const ext = path.extname(file.originalname).toLowerCase();

  let finalBuffer = file.buffer;
  let contentType = file.mimetype;
  let finalExt = ext;

  if (isImage) {
    finalBuffer = await sharp(file.buffer)
      .resize({ width: 1200, withoutEnlargement: true })
      .jpeg({ quality: 50 })
      .toBuffer();

    contentType = "image/jpeg";
    finalExt = ".jpg";
  }

  const uniqueId = crypto.randomUUID();
  const safeLeadCode = sanitizeForS3(leadCode);

  const s3Key = `users/${userId}/leads/${safeLeadCode}/${department}/${document_key}/${uniqueId}${finalExt}`;

  const uploadRes = await s3.upload({
    Bucket: process.env.S3_BUCKET_NAME,
    Key: s3Key,
    Body: finalBuffer,
    ContentType: contentType,
    // ContentDisposition: "inline",
  })
    .promise();

  return {
    key: uploadRes.Key,
    url: uploadRes.Location, // ✅ THIS IS THE LIVE URL
  };
};

// ---------------------------- For Profile Picture Uploads ----------------------------
export const uploadProfileImageMiddleware = upload.single("profile_photo");

export const uploadProfileImageToS3 = async (file, userId) => {
  if (!file.mimetype.startsWith("image/")) {
    throw new Error("Only image files are allowed");
  }

  const buffer = await sharp(file.buffer)
    .resize({ width: 500, height: 500, fit: "cover" })
    .jpeg({ quality: 60 })
    .toBuffer();

  const key = `users/${userId}/profile/profile.jpg`;

  const uploadRes = await s3
    .upload({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: "image/jpeg",
    })
    .promise();

  return {
    key: uploadRes.Key,
    url: uploadRes.Location,
  };
};

// For Tds Excel Upload
export const uploadExcelMiddleware = upload.single("file");

// ---------------------------- For Campaign Image Uploads ----------------------------
export const uploadCampaignImage = upload.single("image");

const sanitize = (val) => val.replace(/[^a-zA-Z0-9-_]/g, "_");

export const createCampaign = async (req, res) => {
  try {
    const { templateName, category, subCategory, description } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: "Image required" });
    }

    // compress
    const buffer = await sharp(file.buffer)
      .resize({ width: 1200 })
      .jpeg({ quality: 60 })
      .toBuffer();

    const uuid = crypto.randomUUID();

    const key = `campaigns/${sanitize(category)}/${sanitize(subCategory)}/${sanitize(templateName) + "_" + uuid}.jpg`;

    const uploadRes = await s3.upload({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: "image/jpeg",
    }).promise();

    // Insert into PostgreSQL
    const result = await pool.query(
      `INSERT INTO tbl_marketing_campaigns 
      (template_name, category, sub_category, description, image_url, image_key, uploaded_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      RETURNING *`,
      [
        templateName,
        category,
        subCategory,
        description,
        uploadRes.Location,
        uploadRes.Key,
        req.user.id,
      ]
    );

    res.status(200).json(result.rows[0]);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ----------------------------- For Playbook Agreement Uploads ----------------------------
export const uploadPayoutGridFile = upload.single("file");

export const uploadPayoutGrid = async (req, res) => {
  try {
    const { payoutGridName, mainCategory, subCategory } = req.body;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ message: "File is required" });
    }

    const ext = path.extname(file.originalname);
    const uuid = crypto.randomUUID();

    const key = `payout-grid/${sanitize(mainCategory)}/${sanitize(subCategory)}/${sanitize(payoutGridName)}_${uuid}${ext}`;

    const uploadRes = await s3.upload({
      Bucket: process.env.S3_BUCKET_NAME,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    }).promise();

    const result = await pool.query(
      `INSERT INTO tbl_payout_grid_structures
      (payout_grid_name, main_category, sub_category, file_url, file_key, uploaded_by)
      VALUES ($1,$2,$3,$4,$5,$6)
      RETURNING *`,
      [
        payoutGridName,
        mainCategory,
        subCategory,
        uploadRes.Location,
        uploadRes.Key,
        req.user.id,
      ]
    );

    res.status(201).json(result.rows[0]);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};