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

// Fix 1: Remove the double /public/public/ from all URLs
const fix1 = await client.query(`
  UPDATE tbl_real_estate_investments
  SET image_url = REPLACE(image_url, '/public/public/', '/public/'),
      updated_at = NOW()
  WHERE image_url LIKE '%/public/public/%'
  RETURNING project_name, image_url
`);

console.log(`\n✅ Fixed double /public/ in ${fix1.rowCount} rows:`);
fix1.rows.forEach(r => console.log(`   ${r.project_name} -> ${r.image_url}`));

// Verify final state
const final = await client.query(
  `SELECT id, project_name, image_url FROM tbl_real_estate_investments ORDER BY project_name`
);

console.log('\n=== FINAL IMAGE URL STATE ===');
final.rows.forEach(r => {
  const hasDoublePublic = r.image_url?.includes('/public/public/');
  const icon = hasDoublePublic ? '❌ STILL BROKEN' : '✅';
  console.log(`${icon} ${r.project_name}`);
  console.log(`   -> ${r.image_url}`);
});

await client.end();
