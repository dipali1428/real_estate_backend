import axios from "axios";
import * as cheerio from "cheerio";
import pool from "../src/config/db.js"; // your PostgreSQL connection

export async function fetchNews() {
  try {
    const response = await axios.get("https://example.com/news"); // replace with actual source
    const html = response.data;
    const $ = cheerio.load(html);

    const newsItems = [];
    $(".news-item").each((i, el) => {
      const title = $(el).find(".title").text().trim();
      const type = $(el).find(".type").text().trim();
      const source = $(el).find(".source").text().trim();
      const source_url = $(el).find("a").attr("href");
      const share_name = $(el).find(".share-name").text().trim();

      if (title && share_name) {
        newsItems.push({ title, type, source, source_url, share_name });
      }
    });

    // Insert into PostgreSQL
    for (const item of newsItems) {
      await pool.query(
        `INSERT INTO corporate_actions (title, type, source, source_url, share_name, created_at)
         VALUES ($1,$2,$3,$4,$5,NOW())
         ON CONFLICT (title, share_name) DO NOTHING`,
        [item.title, item.type, item.source, item.source_url, item.share_name]
      );
    }

    console.log(`✅ ${newsItems.length} news articles inserted`);
  } catch (err) {
    console.error("News Fetch Error:", err.message);
  }
}
