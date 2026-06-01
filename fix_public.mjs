import pg from 'pg';
const { Client } = pg;
const client = new Client({ host: 'localhost', user: 'postgres', password: 'infi123', database: 'infi_dash_db', port: 5432 });
await client.connect();
const res = await client.query(`
    UPDATE tbl_real_estate_investments 
    SET image_url = REPLACE(image_url, '/public/public/', '/public/')
    WHERE image_url LIKE '%/public/public/%';
`);
console.log(`Updated ${res.rowCount} rows`);
process.exit(0);
