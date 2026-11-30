import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { PDFDocument } from 'pdf-lib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const distDir = path.join(root, 'dist');
const outDir = path.join(root, 'out');
const previewsDir = path.join(outDir, 'previews');
const pdfPath = path.join(outDir, 'carebridge-pitch-deck.pdf');

const STILLS_ONLY = process.argv.includes('--stills-only');

const SLIDE_NAMES = [
  '01 · Title',
  '02 · Summary of Key Points',
  '03 · 1. The Problem',
  '04 · 1. The Solution',
  '05 · 2. Our Users',
  '06 · 2. Market Size',
  '07 · 3. Tools & Services',
  '08 · 3. Cost & Outage Plan',
  '09 · 4. First Users',
  '10 · 4. How We Grow',
  '11 · Closing',
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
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
      return chromium.launch({
        headless: true,
        executablePath,
        args: ['--no-sandbox', '--font-render-hinting=none'],
      });
    }
  }
  return chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--font-render-hinting=none'],
  });
}

async function waitForFonts(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const checks = [
      '400 72px "Fraunces"',
      '500 116px "Fraunces"',
      '400 italic 28px "Fraunces"',
      '600 32px "Fraunces"',
      '400 28px "DM Sans"',
      '600 24px "DM Sans"',
      '700 28px "DM Sans"',
      '400 28px "Noto Sans Tamil"',
      '400 28px "Noto Sans Devanagari"',
      '400 28px "Noto Sans Telugu"',
    ];
    await Promise.allSettled(checks.map((spec) => document.fonts.load(spec)));
    await document.fonts.ready;
  });
}

async function auditSlideDom(page, slideNum) {
  return page.evaluate((num) => {
    const slideEl = document.querySelector(`[data-slide="${num}"]`);
    const safeEl = slideEl?.querySelector('[data-safe-area="true"]');
    const mainEl = slideEl?.querySelector('main');
    const issues = [];

    // Strict zero-images / zero-icons check
    const imgCount = slideEl.querySelectorAll('img, picture, canvas, video').length;
    const svgCount = slideEl.querySelectorAll('svg').length;
    if (imgCount > 0) issues.push(`Found ${imgCount} image/media element(s)`);
    if (svgCount > 0) issues.push(`Found ${svgCount} SVG element(s)`);

    let minContentFont = Infinity;
    let smallestContentSample = '';
    let minChromeFont = Infinity;

    const walker = document.createTreeWalker(slideEl, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const txt = node.textContent.trim();
      if (!txt) continue;
      const el = node.parentElement;
      if (!el) continue;
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
        continue;
      }

      const fsPx = Number.parseFloat(style.fontSize);
      const isChrome = Boolean(el.closest('[data-chrome="eyebrow"], [data-chrome="footer"]'));

      if (isChrome) {
        if (fsPx < minChromeFont) minChromeFont = fsPx;
      } else {
        if (fsPx < minContentFont) {
          minContentFont = fsPx;
          smallestContentSample = txt.slice(0, 42);
        }
        if (fsPx < 24) {
          issues.push(`Content text under 24px (${fsPx}px): "${txt.slice(0, 48)}"`);
        }
      }

      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        if (rect.left < 118) {
          issues.push(`Left margin < 120px (${Math.round(rect.left)}px): "${txt.slice(0, 36)}"`);
        }
        if (rect.right > 1802) {
          issues.push(`Right margin < 120px (${Math.round(rect.right)}px > 1800px): "${txt.slice(0, 36)}"`);
        }
        if (rect.bottom > 1076) {
          issues.push(`Bottom clipping (${Math.round(rect.bottom)}px > 1080px): "${txt.slice(0, 36)}"`);
        }
      }
    }

    if (safeEl && safeEl.scrollHeight > safeEl.clientHeight + 2) {
      issues.push(
        `Vertical overflow: scrollHeight=${safeEl.scrollHeight} > clientHeight=${safeEl.clientHeight}`
      );
    }

    const footer = slideEl?.querySelector('footer');
    if (footer && mainEl) {
      const footerRect = footer.getBoundingClientRect();
      const bodyChildren = Array.from(mainEl.querySelectorAll('*'));
      let maxBottom = 0;
      for (const child of bodyChildren) {
        const r = child.getBoundingClientRect();
        if (r.height > 0 && r.width > 0 && r.bottom > maxBottom) {
          maxBottom = r.bottom;
        }
      }
      if (maxBottom > footerRect.top - 16) {
        issues.push(
          `Content too close to footer: contentBottom=${Math.round(maxBottom)}px vs footerTop=${Math.round(footerRect.top)}px`
        );
      }
    }

    const words = (mainEl?.innerText || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;

    return {
      slide: num,
      imgCount,
      svgCount,
      words,
      minContentFont: Number.isFinite(minContentFont) ? minContentFont : 0,
      minChromeFont: Number.isFinite(minChromeFont) ? minChromeFont : 0,
      smallestContentSample,
      issues,
    };
  }, slideNum);
}

async function main() {
  fs.rmSync(previewsDir, { recursive: true, force: true });
  fs.mkdirSync(previewsDir, { recursive: true });

  console.log('[export-deck] Building production Vite bundle...');
  execSync('npx vite build', { cwd: root, stdio: 'inherit' });

  const { server, baseUrl } = await startStaticServer(distDir);
  const browser = await launchBrowser();

  try {
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    const allIssues = [];
    const slideImageDataUris = [];

    console.log('[export-deck] Rendering 11 stills & running strict text-only DOM QA...');
    for (let i = 1; i <= SLIDE_NAMES.length; i += 1) {
      await page.goto(`${baseUrl}/?slide=${i}`, { waitUntil: 'networkidle' });
      await waitForFonts(page);

      const report = await auditSlideDom(page, i);
      const outPng = path.join(previewsDir, `slide-${String(i).padStart(2, '0')}.png`);
      await page.screenshot({ path: outPng, type: 'png' });

      const b64 = fs.readFileSync(outPng).toString('base64');
      slideImageDataUris.push({ label: SLIDE_NAMES[i - 1], uri: `data:image/png;base64,${b64}` });

      console.log(
        `  Slide ${String(i).padStart(2, '0')}: words=${String(report.words).padStart(3)} imgs=${report.imgCount} svgs=${report.svgCount} minContent=${report.minContentFont}px chrome=${report.minChromeFont}px | issues=${report.issues.length}`
      );
      if (report.issues.length) {
        for (const iss of report.issues) {
          console.warn(`    ! ${iss}`);
          allIssues.push(`Slide ${i}: ${iss}`);
        }
      }

      // 100% native-resolution crops of the 3 busiest slides (4, 7, 8)
      if (i === 4) {
        await page.screenshot({
          path: path.join(previewsDir, 'crop-slide-04.png'),
          clip: { x: 100, y: 240, width: 1180, height: 740 },
        });
      }
      if (i === 7) {
        await page.screenshot({
          path: path.join(previewsDir, 'crop-slide-07.png'),
          clip: { x: 100, y: 240, width: 1200, height: 740 },
        });
      }
      if (i === 8) {
        await page.screenshot({
          path: path.join(previewsDir, 'crop-slide-08.png'),
          clip: { x: 100, y: 240, width: 1200, height: 740 },
        });
      }
    }

    // 4x3 Contact Sheet for 11 slides
    console.log('[export-deck] Generating 11-slide contact sheet...');
    const sheetPage = await browser.newPage({
      viewport: { width: 2560, height: 1260 },
      deviceScaleFactor: 1,
    });
    const sheetHtml = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 2560px;
    height: 1260px;
    background: #23221E;
    color: #F6F1E4;
    font-family: system-ui, -apple-system, sans-serif;
    padding: 36px 44px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  header {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    border-bottom: 1px solid #3D3B35;
    padding-bottom: 12px;
  }
  h1 { font-size: 28px; font-weight: 600; letter-spacing: 0.02em; }
  span { font-size: 18px; color: #C1CEAA; }
  .grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 22px;
    flex: 1;
  }
  .cell { display: flex; flex-direction: column; gap: 6px; }
  .cell img {
    width: 100%;
    aspect-ratio: 16 / 9;
    display: block;
    border-radius: 6px;
    border: 1px solid #4A4841;
  }
  .cap { font-size: 16px; color: #E2D9C4; letter-spacing: 0.03em; }
</style>
</head>
<body>
  <header>
    <h1>CareBridge Text-Only Pitch Deck — 11-Slide Contact Sheet</h1>
    <span>1920 × 1080 (16:9) · Zero Images · Selectable Text · 4 Required Sections</span>
  </header>
  <div class="grid">
    ${slideImageDataUris
      .map(
        (s) =>
          `<div class="cell"><img src="${s.uri}" /><div class="cap">${s.label}</div></div>`
      )
      .join('')}
  </div>
</body>
</html>`;
    await sheetPage.setContent(sheetHtml, { waitUntil: 'load' });
    await sheetPage.screenshot({
      path: path.join(previewsDir, 'contact-sheet.png'),
      type: 'png',
    });
    await sheetPage.close();

    if (!STILLS_ONLY) {
      console.log('[export-deck] Exporting 11-slide 16:9 PDF via Playwright...');
      await page.goto(`${baseUrl}/?mode=print`, { waitUntil: 'networkidle' });
      await waitForFonts(page);
      await page.emulateMedia({ media: 'print' });
      await page.pdf({
        path: pdfPath,
        width: '1920px',
        height: '1080px',
        printBackground: true,
        preferCSSPageSize: true,
        margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
      });

      // Set exact PDF Title & Author metadata ("CareBridge · Ai_Mavericks")
      const rawBytes = fs.readFileSync(pdfPath);
      const pdfDoc = await PDFDocument.load(rawBytes);
      pdfDoc.setTitle('CareBridge · Ai_Mavericks');
      pdfDoc.setAuthor('CareBridge · Ai_Mavericks');
      pdfDoc.setSubject('CareBridge — A Voice-First Healthcare Journey (Pitch Deck)');
      const savedBytes = await pdfDoc.save();
      fs.writeFileSync(pdfPath, savedBytes);

      const pageCount = pdfDoc.getPageCount();
      const sizeMb = (savedBytes.length / (1024 * 1024)).toFixed(2);
      console.log(
        `[export-deck] PDF exported: ${pdfPath}\n  Pages: ${pageCount} | Size: ${sizeMb} MB | Title/Author: "CareBridge · Ai_Mavericks"`
      );
      if (pageCount !== SLIDE_NAMES.length) {
        throw new Error(`Expected ${SLIDE_NAMES.length} pages, got ${pageCount}`);
      }
      if (savedBytes.length > 5 * 1024 * 1024) {
        throw new Error(`PDF exceeds 5 MB limit (${sizeMb} MB)`);
      }
    }

    if (allIssues.length > 0) {
      console.log(`\n[export-deck] QA found ${allIssues.length} issue(s) to fix.`);
      process.exitCode = 1;
    } else {
      console.log('\n[export-deck] STRICT 11-SLIDE TEXT-ONLY QA PASSED with 0 issues!');
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[export-deck] FAILED:', err);
  process.exit(1);
});
