import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const frontendDist = path.resolve(root, '..', 'frontend', 'dist');
const snapsDir = path.join(root, 'public', 'snapshots');
const benchFile = path.join(root, 'src', 'data', 'benchmarks.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
};

function startFrontendServer(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = (req.url || '/').split('?')[0];
      if (cleanPath.startsWith('/api/')) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ detail: 'Mock mode' }));
        return;
      }
      let target = path.join(dir, cleanPath === '/' ? 'index.html' : cleanPath);
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        target = path.join(dir, 'index.html');
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(target).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function launchBrowser() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const executablePath of candidates) {
    if (fs.existsSync(executablePath)) {
      return chromium.launch({ headless: true, executablePath, args: ['--no-sandbox'] });
    }
  }
  return chromium.launch({ headless: true, args: ['--no-sandbox'] });
}

async function measureNav(page) {
  return page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const fcp = performance.getEntriesByName('first-contentful-paint')[0];
    return {
      domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : null,
      loadEventMs: nav ? Math.round(nav.loadEventEnd) : null,
      fcpMs: fcp ? Math.round(fcp.startTime) : null,
    };
  });
}

async function main() {
  fs.mkdirSync(snapsDir, { recursive: true });
  fs.mkdirSync(path.dirname(benchFile), { recursive: true });

  const { server, baseUrl } = await startFrontendServer(frontendDist);
  const browser = await launchBrowser();

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    // 1. Landing Page
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(900);
    const landingTiming = await measureNav(page);
    await page.screenshot({ path: path.join(snapsDir, 'snap-landing.png') });
    console.log('[capture] snap-landing.png', landingTiming);

    // 2. Sign in as Patient (Lakshmi) -> Patient App
    await page.locator('button').filter({ hasText: /Patient \(Lakshmi\)/i }).first().click();
    await page.waitForTimeout(200);
    await page.locator('button[type="submit"]').first().click();
    await page.waitForURL('**/patient', { timeout: 10000 });
    await page.waitForTimeout(1000);
    const t0 = Date.now();
    // Trigger symptom query so 4 option cards show in conversation panel
    const input = page.locator('textarea, input[type="text"]').last();
    if (await input.count()) {
      await input.fill('Morning dizziness and tired climbing stairs');
      await input.press('Enter');
      await page.waitForTimeout(1400);
    }
    const responseTurnMs = Date.now() - t0 - 1400;
    await page.screenshot({ path: path.join(snapsDir, 'snap-patient.png') });
    console.log('[capture] snap-patient.png');

    // 3. Open Plain-Language Report Dashboard Drawer
    const reportBtn = page
      .locator('button')
      .filter({ hasText: /view report|open report|complete blood count|hemoglobin|explain/i })
      .first();
    if (await reportBtn.count()) {
      await reportBtn.click();
      await page.waitForTimeout(900);
    }
    await page.screenshot({ path: path.join(snapsDir, 'snap-report.png') });
    console.log('[capture] snap-report.png');

    // 4. Sign in as Doctor -> Doctor Clinic Desk
    const docCtx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    const docPage = await docCtx.newPage();
    await docPage.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await docPage.waitForTimeout(600);
    await docPage.locator('button').filter({ hasText: /Doctor \(Dr\. Ananya\)/i }).first().click();
    await docPage.waitForTimeout(200);
    await docPage.locator('button[type="submit"]').first().click();
    await docPage.waitForURL('**/doctor', { timeout: 10000 });
    await docPage.waitForTimeout(1000);
    await docPage.screenshot({ path: path.join(snapsDir, 'snap-doctor.png') });
    console.log('[capture] snap-doctor.png');
    await docCtx.close();

    // Collect real frontend dist asset sizes
    const assetsDir = path.join(frontendDist, 'assets');
    let totalJsKb = 0;
    let totalCssKb = 0;
    for (const f of fs.readdirSync(assetsDir)) {
      const sz = fs.statSync(path.join(assetsDir, f)).size / 1024;
      if (f.endsWith('.js')) totalJsKb += sz;
      if (f.endsWith('.css')) totalCssKb += sz;
    }

    const benchmarks = {
      capturedAt: new Date().toISOString(),
      landingTiming,
      totalJsKb: Math.round(totalJsKb),
      totalCssKb: Math.round(totalCssKb),
    };
    fs.writeFileSync(benchFile, JSON.stringify(benchmarks, null, 2) + '\n', 'utf8');
    console.log('[capture] Benchmarks saved:', benchmarks);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[capture] FAILED:', err);
  process.exit(1);
});
