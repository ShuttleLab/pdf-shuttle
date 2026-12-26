// Remove legacy flat <route>.html files emitted next to the trailing-slash
// <route>/index.html outputs (see next.config.ts trailingSlash: true). Keeping
// both would let hosts serve /en and /en/ as two separate 200 pages, which
// splits canonical signals. After cleanup only directory paths remain, so the
// slashless variant gets redirected (308) to the canonical slash URL.
import { readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = fileURLToPath(new URL('../out/', import.meta.url));
const KEEP_BASENAMES = new Set(['index.html', '404.html']);
// Directories copied verbatim from public/ that legitimately contain flat
// .html files referenced by iframes (PDF.js viewers).
const SKIP_DIRS = new Set(['_next', 'pdfjs-viewer', 'pdfjs-annotation-viewer']);
// Root layout must render one static <html lang="en"> for the whole export;
// patch the per-locale HTML after export so localized pages expose the right
// document language (and RTL direction) to crawlers and assistive tech.
const LOCALES = new Set(['en', 'ja', 'ko', 'es', 'fr', 'de', 'zh', 'zh-TW', 'pt', 'ar', 'it', 'id']);

async function patchLocaleHtml(full) {
  const rel = relative(outDir, full);
  const locale = rel.split(sep)[0];
  if (!LOCALES.has(locale) || locale === 'en') return;
  const html = await readFile(full, 'utf8');
  const dirAttr = locale === 'ar' ? ' dir="rtl"' : '';
  const next = html.replace(/<html lang="en">/, `<html lang="${locale}"${dirAttr}>`);
  if (next !== html) {
    await writeFile(full, next, 'utf8');
  }
}

async function walk(dir) {
  let entries;
  try {
    entries = await readdir(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (SKIP_DIRS.has(name)) continue;
    const full = join(dir, name);
    let isFile;
    try {
      isFile = (await stat(full)).isFile();
    } catch {
      continue;
    }
    if (!isFile) {
      await walk(full);
      continue;
    }
    if (name === 'index.html') {
      await patchLocaleHtml(full);
    }
    if (name.endsWith('.html') && !KEEP_BASENAMES.has(name)) {
      await rm(full);
      console.log('removed', full.replace(outDir, ''));
    }
  }
}

await walk(outDir);