import axios from "axios";
import cheerio from "cheerio";
import cron from "node-cron";
import pool from "../config/db.js";

// Clean share name
const cleanShareName = (name) =>
  name.replace(/\b(Unlisted Shares|Limited|Ltd|Share|Shares)\b/gi, "").trim();

// Convert share name → URL slug
const generateSlug = (name) =>
  name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-") +
  "-unlisted-shares";

export const fetchAndStoreNews = async () => {
  try {
    console.log("📰 Fetching latest news for all shares...");

    const sharesResult = await pool.query(
      "SELECT id, shares_name FROM shares"
    );
    const shares = sharesResult.rows;

    if (!shares.length) {
      console.log("⚠ No shares found.");
      return;
    }

    for (let share of shares) {
      const slug = generateSlug(share.shares_name);
      const url = `https://unlistedzone.com/shares/${slug}/`;

      console.log("🔎 Scraping:", url);

      try {
        const { data } = await axios.get(url, {
          headers: {
            "User-Agent": "Mozilla/5.0",
          },
        });

        const $ = cheerio.load(data);

        const articles = [];

        $(".post-item").each((i, el) => {
          const title = $(el).find("h2 a").text().trim();
          const articleUrl = $(el).find("h2 a").attr("href");
          const date = $(el).find(".post-date").text().trim();

          if (title) {
            articles.push({ title, articleUrl, date });
          }
        });

        console.log(
          `📄 ${articles.length} articles found for ${share.shares_name}`
        );

        for (let article of articles) {
          await pool.query(
            `INSERT INTO corporate_actions
            (share_id, title, description, type, source, source_url, action_date)
            VALUES ($1,$2,$3,$4,$5,$6,$7)
            ON CONFLICT (title) DO NOTHING`,
            [
              share.id,
              article.title,
              "Latest news update",
              "ARTICLE",
              "UnlistedZone",
              article.articleUrl,
              article.date ? new Date(article.date) : new Date(),
            ]
          );

          console.log("✅ Saved:", article.title);
        }

      } catch (err) {
        console.log(`❌ Failed for ${share.shares_name}`);
      }
    }

    console.log("🎉 News fetch completed!");

  } catch (error) {
    console.error("❌ Error:", error.message);
  }
};
