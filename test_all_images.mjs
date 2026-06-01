(async () => {
  const urls = [
    { name: 'THE CUBE', url: 'https://diva2ast20wqu.cloudfront.net/public/products/The%20Cube.jpeg' },
    { name: 'CHAANDRAI ICON 1', url: 'https://diva2ast20wqu.cloudfront.net/public/products/CHAANDRAI%20ICON%201.jpg' },
    { name: 'YOGAKSHEMA', url: 'https://diva2ast20wqu.cloudfront.net/public/products/YOGAKSHEMA%20RESIDENCY%20PHASE%201%20-%203.jpg' },
  ];

  for (const item of urls) {
    try {
      const res = await fetch(item.url, { method: 'HEAD' });
      const icon = res.ok ? '✅' : '❌';
      console.log(`${icon} [${res.status}] ${item.name}`);
      console.log(`   ${item.url}`);
    } catch (e) {
      console.log(`❌ FETCH ERROR: ${item.name} - ${e.message}`);
    }
  }
})();
