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

const res = await client.query(
  `SELECT id, project_name, image_url FROM tbl_real_estate_investments ORDER BY project_name`
);

console.log(`\nTotal properties: ${res.rows.length}`);
console.log('\n=== IMAGE URL STATE ===');
res.rows.forEach(r => {
  const status = r.image_url ? '✅' : '❌ NULL';
  console.log(`${status} [${r.id}] ${r.project_name}`);
  if (r.image_url) console.log(`     -> ${r.image_url}`);
});

const nullCount = res.rows.filter(r => !r.image_url).length;
console.log(`\n❌ Properties with NULL image_url: ${nullCount}/${res.rows.length}`);

await client.end();
