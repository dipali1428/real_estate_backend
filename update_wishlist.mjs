import pg from 'pg';
const { Client } = pg;

const client = new Client({
  host: 'localhost',
  user: 'postgres',
  password: 'infi123',
  database: 'infi_dash_db',
  port: 5432,
});

async function run() {
  await client.connect();

  const items = await client.query("SELECT * FROM tbl_wishlist WHERE product_type = 'real-estate'");
  
  for (const item of items.rows) {
    let productData = item.product_data;
    if (typeof productData === 'string') {
        try {
            productData = JSON.parse(productData);
        } catch(e) {
            continue;
        }
    }
    
    if(!item.product_id) continue;
    
    const dbProp = await client.query('SELECT image_url FROM tbl_real_estate_investments WHERE id = $1', [item.product_id]);
    if (dbProp.rows.length > 0) {
      productData.logo_url = dbProp.rows[0].image_url;
      productData.image_url = dbProp.rows[0].image_url;
      await client.query('UPDATE tbl_wishlist SET product_data = $1 WHERE id = $2', [JSON.stringify(productData), item.id]);
      console.log('Updated wishlist item:', item.id, item.product_name);
    }
  }
  
  console.log('Finished updating wishlist items');
  await client.end();
}

run().catch(console.error);
