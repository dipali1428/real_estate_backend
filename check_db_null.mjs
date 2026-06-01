import pg from 'pg';
const { Client } = pg;
const client = new Client({ host: 'localhost', user: 'postgres', password: 'infi123', database: 'infi_dash_db', port: 5432 });
await client.connect();
const res = await client.query(`
    SELECT id, project_name, image_url 
    FROM tbl_real_estate_investments 
    WHERE project_name LIKE 'CHAANDRAI%' OR project_name LIKE 'YOGAKSHEMA%';
`);
console.log(res.rows);
process.exit(0);
