const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    recordVideo: {
      dir: '/home/jules/verification/videos/',
      size: { width: 800, height: 600 }
    }
  });
  const page = await context.newPage();

  try {
    console.log("Navigating to index.html...");
    await page.goto('http://localhost:8000/index.html', { waitUntil: 'networkidle' });

    console.log("Capturing start screen...");
    await page.screenshot({ path: '/home/jules/verification/start_screen.png' });

    console.log("Clicking Auto-Play Demo...");
    await page.click('#btn-demo');

    console.log("Waiting for gameplay to run for a few seconds...");
    await page.waitForTimeout(10000); // Wait 10 seconds to record the battle

    console.log("Capturing gameplay screenshot...");
    await page.screenshot({ path: '/home/jules/verification/gameplay.png' });

  } catch (e) {
    console.error(e);
  } finally {
    await context.close();
    await browser.close();
  }
})();
