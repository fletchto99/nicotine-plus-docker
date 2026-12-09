const { chromium } = require('playwright');

const HTTP_URL = process.env.HTTP_URL || 'http://localhost:6080/';
const HTTPS_URL = process.env.HTTPS_URL || 'https://localhost:6081/';

async function checkPage(browser, url, label, contextOpts = {}) {
  const errors = [];
  const logs = [];
  const context = await browser.newContext(contextOpts);
  const page = await context.newPage();
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => {
    logs.push(msg.text());
    if (msg.type() === 'error' && msg.text().includes('FATAL')) {
      errors.push(msg.text());
    }
  });
  try {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!response || !response.ok()) {
      throw new Error(`${label}: Selkies web UI returned HTTP ${response?.status()}`);
    }
    // Selkies sizes its canvas before streaming, so require video data as well.
    await page.waitForFunction(() =>
      Number(window.videoChunksReceived) > 0 &&
      [...document.querySelectorAll('canvas')].some(c => c.width >= 640 && c.height > 0),
    null, { timeout: 30000 });
    const hasSecureContextError = logs.some(l => l.includes('Not in a secure context'));
    const hasVideoDecoderError = logs.some(l => l.includes('does not support the VideoDecoder'));
    if (hasSecureContextError || hasVideoDecoderError || errors.length > 0) {
      throw new Error(`${label}: Selkies web UI failed to initialize correctly`);
    }
    console.log(`[${label}] Selkies web UI is receiving video`);
  } catch (err) {
    [...logs.slice(-50), ...errors].forEach(message => console.error(`  [${label}] ${message}`));
    throw err;
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    await checkPage(browser, HTTPS_URL, 'HTTPS', { ignoreHTTPSErrors: true });
    await checkPage(browser, HTTP_URL, 'HTTP (localhost)');
  } catch (err) {
    console.error(`::error::${err.message}`);
    await browser.close();
    process.exit(1);
  }
  await browser.close();
  console.log('All browser checks passed');
})();
