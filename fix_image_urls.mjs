import pg from 'pg';
const { Client } = pg;

const client = new Client({
  host: 'localhost',
  user: 'postgres',
  password: 'infi123',
  database: 'infi_dash_db',
  port: 5432,
});

await client.connect();

// Direct URL updates based on CSV intent:
// cloudfront.netpublic -> cloudfront.net/public, spaces -> %20
const updates = [
  {
    project_name: 'CHAANDRAI ICON 1',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/CHAANDRAI%20ICON%201.jpg'
  },
  //https://diva2ast20wqu.cloudfront.netpublic/public/products/CHAANDRAI ICON 1.jpg
  {
    project_name: 'CHAANDRAI ICON 2',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/CHAANDRAI%20ICON%201.jpg'
  },
  {
    project_name: 'CHAANDRAI ICON 3',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/CHAANDRAI%20ICON%201.jpg'
  },
  {
    project_name: 'CHAANDRAI ICON 4',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/CHAANDRAI%20ICON%201.jpg'
  },
  {
    project_name: 'CHAANDRAI ICON 5',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/CHAANDRAI%20ICON%201.jpg'
  },
  {
    project_name: 'YOGAKSHEMA RESIDENCY PHASE 1 - 1',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/YOGAKSHEMA%20RESIDENCY%20PHASE%201%20-%203.jpg'
  },
  {
    project_name: 'YOGAKSHEMA RESIDENCY PHASE 1 - 2',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/YOGAKSHEMA%20RESIDENCY%20PHASE%201%20-%203.jpg'
  },
  {
    project_name: 'YOGAKSHEMA RESIDENCY PHASE 1 - 3',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/YOGAKSHEMA%20RESIDENCY%20PHASE%201%20-%203.jpg'
  },
  {
    project_name: 'YOGAKSHEMA RESIDENCY PHASE 1 - 4',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/YOGAKSHEMA%20RESIDENCY%20PHASE%201%20-%203.jpg'
  },
  {
    project_name: 'YOGAKSHEMA RESIDENCY PHASE 1 - 5',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/YOGAKSHEMA%20RESIDENCY%20PHASE%201%20-%203.jpg'
  },
  {
    project_name: 'YOGAKSHEMA RESIDENCY PHASE 1 - 6',
    image_url: 'https://diva2ast20wqu.cloudfront.net/public/products/YOGAKSHEMA%20RESIDENCY%20PHASE%201%20-%203.jpg'
  },
];

let updated = 0;
for (const u of updates) {
  const r = await client.query(
    'UPDATE tbl_real_estate_investments SET image_url = $1, updated_at = NOW() WHERE project_name = $2 RETURNING project_name, image_url',
    [u.image_url, u.project_name]
  );
  if (r.rowCount > 0) {
    updated++;
    console.log('✅ Updated:', r.rows[0].project_name, '->', r.rows[0].image_url);
  } else {
    console.log('⚠️  Not found in DB:', u.project_name);
  }
}

console.log(`\nTotal updated: ${updated}/${updates.length}`);

// Final verification
const final = await client.query(
  "SELECT project_name, image_url FROM tbl_real_estate_investments ORDER BY project_name"
);
console.log('\n=== FINAL STATE ===');
final.rows.forEach(r => console.log(r.project_name, '->', r.image_url));

await client.end();
