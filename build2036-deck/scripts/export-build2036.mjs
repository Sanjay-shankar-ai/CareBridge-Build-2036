import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PDFDocument } from 'pdf-lib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const previewDir = path.join(root, 'out', 'previews');
const pdfOutDir = path.resolve(root, '..', 'pitch-deck', 'out');
const pdfOutPath = path.join(pdfOutDir, 'carebridge-build2036-deck.pdf');
const existingPitchDeckPath = path.join(pdfOutDir, 'carebridge-pitch-deck.pdf');

const TOTAL_SLIDES = 15;

const BANNED_PATTERNS = [
  /\benglish barrier\b/i,
  /\bgive up\b/i,
  /\babandon\b/i,
  /\bstalled\b/i,
  /\bstruggl(?:e|es|ing)\b/i,
  /\bhelpless\b/i,
  /\bburden\b/i,
  /\blow-literacy\b/i,
  /\bcan't\b/i,
];

const PLACEHOLDER_PATTERNS = [
  /\[TBD/i,
  /\[INSERT/i,
  /\[ADD /i,
  /\[YOUR /i,
  /\bTODO\b/,
  /PLACEHOLDER/i,
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8',
};

function startStaticServer(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanPath = (req.url || '/').split('?')[0];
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

async function waitForAssets(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const imgs = Array.from(document.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise((resolve) => {
          img.addEventListener('load', resolve, { once: true });
          img.addEventListener('error', resolve, { once: true });
        });
      })
    );
  });
  await page.waitForTimeout(180);
}

async function main() {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('dist/ not found. Run `npm run build` first.');
  }

  // Record existing pitch deck stat to guarantee we never modify it
  const existingBefore = fs.existsSync(existingPitchDeckPath)
    ? fs.statSync(existingPitchDeckPath).mtimeMs
    : null;

  fs.mkdirSync(previewDir, { recursive: true });
  fs.mkdirSync(pdfOutDir, { recursive: true });

  const { server, baseUrl } = await startStaticServer(distDir);
  const browser = await launchBrowser();
  const auditIssues = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    });

    // 1. Render all 15 individual stills + DOM QA checks
    const stillPaths = [];
    const slidePage = await context.newPage();

    for (let i = 1; i <= TOTAL_SLIDES; i++) {
      await slidePage.goto(`${baseUrl}/?slide=${i}`, { waitUntil: 'networkidle' });
      await waitForAssets(slidePage);

      const qa = await slidePage.evaluate((slideNum) => {
        const sec = document.querySelector('section[data-slide-number]');
        const body = document.querySelector('[data-slide-body="true"]');
        const text = sec ? sec.innerText : '';
        const issues = [];

        if (!sec) {
          issues.push('Missing section[data-slide-number]');
        } else {
          if (sec.scrollHeight > 1082) issues.push(`Section vertical overflow: ${sec.scrollHeight}px`);
          if (sec.scrollWidth > 1922) issues.push(`Section horizontal overflow: ${sec.scrollWidth}px`);
        }

        if (body) {
          if (body.scrollHeight > body.clientHeight + 4) {
            issues.push(`Body vertical overflow: scrollHeight=${body.scrollHeight} > clientHeight=${body.clientHeight}`);
          }
          if (body.scrollWidth > body.clientWidth + 4) {
            issues.push(`Body horizontal overflow: scrollWidth=${body.scrollWidth} > clientWidth=${body.clientWidth}`);
          }
          const bodyRect = body.getBoundingClientRect();
          if (slideNum >= 2 && slideNum <= 14) {
            if (bodyRect.top < 130) issues.push(`Body intrudes on top header: top=${Math.round(bodyRect.top)}`);
            if (bodyRect.bottom > 1030) issues.push(`Body too close to bottom bar: bottom=${Math.round(bodyRect.bottom)}`);
          }
        }

        const brokenImgs = Array.from(document.querySelectorAll('img')).filter(
          (img) => !img.complete || img.naturalWidth === 0
        ).length;
        if (brokenImgs > 0) issues.push(`${brokenImgs} broken image(s)`);

        return { text, issues };
      }, i);

      for (const pat of BANNED_PATTERNS) {
        if (pat.test(qa.text)) {
          qa.issues.push(`Tone violation matched: ${pat}`);
        }
      }
      for (const pat of PLACEHOLDER_PATTERNS) {
        if (pat.test(qa.text)) {
          qa.issues.push(`Placeholder matched: ${pat}`);
        }
      }

      if (qa.issues.length > 0) {
        auditIssues.push({ slide: i, issues: qa.issues });
      }

      const fileName = `slide-${String(i).padStart(2, '0')}.png`;
      const outStill = path.join(previewDir, fileName);
      await slidePage.screenshot({ path: outStill });
      stillPaths.push(outStill);
      console.log(`[preview] ${fileName}${qa.issues.length ? '  WARNINGS: ' + qa.issues.join('; ') : '  OK'}`);
    }
    await slidePage.close();

    // 2. Build 5x3 Contact Sheet
    const sheetPage = await browser.newPage({ viewport: { width: 1920, height: 1120 } });
    const tilesHtml = stillPaths
      .map((p, idx) => {
        const b64 = fs.readFileSync(p).toString('base64');
        return `<div class="tile"><img src="data:image/png;base64,${b64}" /><div class="lbl">Slide ${String(idx + 1).padStart(2, '0')}</div></div>`;
      })
      .join('');
    await sheetPage.setContent(`
      <!doctype html>
      <html>
        <head>
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body { background: #181715; font-family: system-ui, sans-serif; padding: 20px; width: 1920px; }
            .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
            .tile { position: relative; background: #fff; border-radius: 6px; overflow: hidden; border: 1px solid #3c3a35; }
            .tile img { display: block; width: 100%; height: auto; }
            .lbl { position: absolute; top: 8px; left: 8px; background: rgba(28,27,26,0.85); color: #fff; font-size: 13px; font-weight: 700; padding: 3px 9px; border-radius: 999px; }
          </style>
        </head>
        <body><div class="grid">${tilesHtml}</div></body>
      </html>
    `);
    await sheetPage.waitForTimeout(300);
    const contactPath = path.join(previewDir, 'contact-sheet.png');
    await sheetPage.screenshot({ path: contactPath, fullPage: true });
    await sheetPage.close();
    console.log(`[preview] contact-sheet.png saved`);

    // 3. Export 15-page 16:9 PDF
    const printPage = await context.newPage();
    await printPage.emulateMedia({ media: 'print' });
    await printPage.goto(`${baseUrl}/?mode=print`, { waitUntil: 'networkidle' });
    await waitForAssets(printPage);

    const rawPdf = await printPage.pdf({
      width: '1920px',
      height: '1080px',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      preferCSSPageSize: true,
    });
    await printPage.close();

    // Set PDF metadata cleanly with pdf-lib
    const pdfDoc = await PDFDocument.load(rawPdf);
    pdfDoc.setTitle('CareBridge · BUILD 2036 · Ai_Mavericks');
    pdfDoc.setAuthor('Team Ai_Mavericks — Sanjay S, Hariharan S');
    pdfDoc.setSubject('TiE Global Summit 2026 Indore · BUILD 2036 Prototype Submission Deck');
    pdfDoc.setKeywords(['CareBridge', 'BUILD 2036', 'TiE Global Summit', 'Voice Healthcare', 'Ai_Mavericks', 'Wispr Flow']);
    pdfDoc.setCreator('CareBridge BUILD 2036 Deck Builder');
    const finalBytes = await pdfDoc.save();

    fs.writeFileSync(pdfOutPath, finalBytes);
    const sizeMb = (finalBytes.length / (1024 * 1024)).toFixed(2);
    console.log(`[export] Saved ${pdfOutPath} (${pdfDoc.getPageCount()} pages, ${sizeMb} MB)`);

    // Verify untouched existing pitch deck
    if (existingBefore !== null) {
      const existingAfter = fs.statSync(existingPitchDeckPath).mtimeMs;
      if (existingAfter !== existingBefore) {
        throw new Error('Safety check failed: existing carebridge-pitch-deck.pdf was modified!');
      }
      console.log('[safety] Confirmed carebridge-pitch-deck.pdf is untouched.');
    }

    if (auditIssues.length > 0) {
      console.log('\n[audit] ISSUES FOUND:');
      for (const item of auditIssues) {
        console.log(`  Slide ${item.slide}: ${item.issues.join(' | ')}`);
      }
      process.exitCode = 2;
    } else {
      console.log('[audit] All 15 slides passed overflow, header/footer margin, placeholder, and tone checks!');
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[export] FAILED:', err);
  process.exit(1);
});
