// Rebuild the original Cortex teaching plates. All inputs are drawing instructions.
// No web server, article, scan or patient data is needed to run this tool.
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const preview = args.includes('--preview');
const print = args.includes('--print');
const dest =
  preview || print
    ? path.resolve(process.env.CPS_PREVIEW || 'output/cps-plates')
    : fileURLToPath(new URL('../../assets/lab/cps-atlas', import.meta.url));
const modules = ['overview', 'lesions', 'contrast', 'lesions', 'lesions', 'astrocytes'];
const figures = args.filter(a => !a.startsWith('--')).map(Number);
if (!figures.length) figures.push(1, 2, 3, 4, 5, 6);
await fs.mkdir(dest, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const n of figures) {
    if (!Number.isInteger(n) || !modules[n - 1]) throw new Error('Expected figure 1–6');
    const code = await fs.readFile(new URL(`./${modules[n - 1]}.mjs`, import.meta.url), 'utf8');
    const result = await page.evaluate(
      async ({ code, n, preview, print }) => {
        const src = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
        const { drawPanel } = await import(src);
        URL.revokeObjectURL(src);
        const height = n === 5 ? 1200 : 1400;
        function surface(w, h) {
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          return canvas.getContext('2d', { willReadFrequently: true });
        }
        const scale = 1.5;
        const full = surface(2000 * scale, height * scale);
        full.scale(scale, scale);
        for (const panel of ['A', 'B']) {
          const g = surface(1000 * scale, height * scale);
          g.scale(scale, scale);
          drawPanel(g, n, panel);
          const x = panel === 'A' ? 0 : 1000;
          full.drawImage(g.canvas, x, 0, 1000, height);
          full.fillStyle = '#0d2134ea';
          full.beginPath();
          full.roundRect(x + 890, height - 109, 78, 78, 16);
          full.fill();
          full.fillStyle = 'white';
          full.textAlign = 'center';
          full.textBaseline = 'middle';
          full.font = 'bold 52px Arial';
          full.fillText(panel, x + 929, height - 67);
        }
        full.fillStyle = '#ffffff';
        full.fillRect(994, 0, 12, height);
        const output = {};
        if (print) {
          output.png = full.canvas.toDataURL();
        } else if (preview) {
          const small = surface(900, height * 0.45);
          small.imageSmoothingQuality = 'high';
          small.drawImage(full.canvas, 0, 0, 900, height * 0.45);
          output.png = small.canvas.toDataURL();
        } else {
          output.webp = full.canvas.toDataURL('image/webp', 0.82);
        }
        return output;
      },
      { code, n, preview, print }
    );
    for (const [ext, data] of Object.entries(result)) {
      const file = path.join(dest, `plate-${n}.${ext}`);
      const bytes = Buffer.from(data.split(',')[1], 'base64');
      await fs.writeFile(file, bytes);
      console.log(file, bytes.length, 'bytes');
    }
  }
} finally {
  await browser.close();
}
