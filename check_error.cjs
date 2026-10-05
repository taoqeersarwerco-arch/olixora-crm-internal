const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  
  page.on('console', msg => {
    if (msg.type() === 'error') {
      console.log('BROWSER_ERROR:', msg.text());
    }
  });

  page.on('pageerror', error => {
    console.log('PAGE_ERROR:', error.message);
  });

  try {
    await page.goto('http://localhost:5173/inventory', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 2000));
  } catch (err) {
    console.log('GOTO_ERROR:', err.message);
  }

  await browser.close();
})();
