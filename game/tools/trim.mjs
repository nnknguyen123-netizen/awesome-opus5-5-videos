// Chia mỗi khung hình thành 3 dải ngang rồi đo mép trái phải của từng dải, để lúc vẽ khỏi tô phần trong suốt
// Ghi thêm vào mỗi khung trong sprites.json: [lề trái, bề rộng] của 3 dải. render.mjs tự gọi sau khi render
import { createRequire } from 'node:module'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
const out = new URL('../public/img/', import.meta.url)
export async function trim() {
  const { chromium } = createRequire(import.meta.url)('playwright'), meta = JSON.parse(await readFile(new URL('sprites.json', out))), b = await chromium.launch(), p = await b.newPage()
  for (const k in meta) {
    const src = 'data:image/webp;base64,' + (await readFile(new URL(k + '.webp', out))).toString('base64'), list = Array.isArray(meta[k].fr) ? meta[k].fr : Object.values(meta[k].fr)
    const bands = await p.evaluate(async ([src, fr]) => {
      const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data
      return fr.map(([x, y, w, h]) => [0, 1, 2].flatMap(n => {
        let a = w, z = -1; const y0 = Math.max(0, Math.floor(h * n / 3) - 2), y1 = Math.min(h, Math.ceil(h * (n + 1) / 3) + 2)
        for (let j = y0; j < y1; j++) { const o = (y + j) * c.width + x; for (let i = 0; i < a; i++) if (d[(o + i) * 4 + 3] > 5) a = i; for (let i = w - 1; i > z; i--) if (d[(o + i) * 4 + 3] > 5) z = i }
        if (z < 0) return [0, 0]; a = Math.max(0, a - 2); return [a, Math.min(w, z + 3) - a]
      }))
    }, [src, list.map(f => f.slice(0, 4))])
    list.forEach((f, i) => f.splice(6, 6, ...bands[i]))
  }
  await b.close(); await writeFile(new URL('sprites.json', out), JSON.stringify(meta))
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await trim()
