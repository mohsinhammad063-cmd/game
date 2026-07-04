const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:8000');

  // Verify start screen is visible
  const isStartScreenVisible = await page.isVisible('#start-screen');
  console.log('Start screen visible:', isStartScreenVisible);

  // Click play
  await page.click('#btn-play');

  // Verify start screen is hidden
  const isStartScreenHidden = await page.isHidden('#start-screen');
  console.log('Start screen hidden after play:', isStartScreenHidden);

  // Wait a moment for game loop to start
  await page.waitForTimeout(500);

  // Pause game
  await page.click('#btn-pause');

  // Verify pause screen is visible
  const isPauseScreenVisible = await page.isVisible('#pause-screen');
  console.log('Pause screen visible:', isPauseScreenVisible);

  // Resume game
  await page.click('#btn-resume');

  // Verify pause screen is hidden
  const isPauseScreenHidden = await page.isHidden('#pause-screen');
  console.log('Pause screen hidden after resume:', isPauseScreenHidden);

  // Mute audio
  await page.click('#btn-mute');
  const muteText = await page.innerText('#btn-mute');
  console.log('Mute button text:', muteText);

  await page.screenshot({ path: 'test_screenshot.png' });
  await browser.close();
})();
