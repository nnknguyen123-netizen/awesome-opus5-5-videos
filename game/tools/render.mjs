// Render mọi hình của game vào public/img. Chạy: node render.mjs [tên...]
// Cần Playwright (có sẵn trong môi trường này, hoặc npm i playwright)
import { createRequire } from 'node:module'
import http from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const { chromium } = createRequire(import.meta.url)('playwright'), here = new URL('./', import.meta.url), out = new URL('../public/img/', here)
await mkdir(out, { recursive: true })
const srv = http.createServer(async (q, s) => { try { const p = new URL('.' + q.url.split('?')[0], here); s.setHeader('content-type', p.pathname.endsWith('.html') ? 'text/html' : 'text/javascript'); s.end(await readFile(p)) } catch { s.writeHead(404).end() } }).listen(0)
await new Promise(r => srv.once('listening', r))
const all = ['hero0', 'hero1', 'hero2', 'hero3', 'hero4', 'hero5', ...[0, 1, 2, 3, 4, 5].flatMap(i => ['hero' + i + 'b', 'hero' + i + 'c']), ...Array.from({ length: 12 }, (_, i) => 'wing' + i), 'wings', 'mon3', 'mon0', 'mon1', 'mon2', 'mon4', 'props', 'cover', 'ground0', 'ground1', 'portraits'], jobs = process.argv.length > 2 ? process.argv.slice(2) : all
const save = (n, d) => writeFile(new URL(n + '.webp', out), Buffer.from(d.split(',')[1], 'base64'))
let meta = {}; try { meta = JSON.parse(await readFile(new URL('sprites.json', out))) } catch {}
const work = async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.setDefaultTimeout(0); p.on('pageerror', e => { console.error(e.stack); process.exit(1) })
  await p.goto(`http://localhost:${srv.address().port}/studio.html`); await p.waitForFunction('window.ready2')
  for (let j; (j = jobs.shift());) { const t = Date.now()
    if (/^(hero|mon)/.test(j)) { const [d, m] = await p.evaluate(n => sheet(n), j); await save(j, d); meta[j] = m } else if (j === 'wings') await save(j, await p.evaluate(() => icons())); else if (/^wing/.test(j)) { const [d, m] = await p.evaluate(n => wings(+n.slice(4)), j); await save(j, d); meta[j] = m } else if (j === 'props') { const [d, m] = await p.evaluate(() => props()); await save(j, d); meta[j] = m } else if (j === 'cover') await save(j, await p.evaluate(() => cover())); else if (j.startsWith('ground')) await save(j, await p.evaluate(k => ground(k, k ? 768 : 1024), +j[6])); else for (let i = 0; i < 6; i++) await save('portrait' + i, await p.evaluate(i => portrait(i), i))
    console.log(j, ((Date.now() - t) / 1000).toFixed(1) + 's') }
  await b.close()
}
await Promise.all([work(), work(), work(), work()]); await writeFile(new URL('sprites.json', out), JSON.stringify(meta)); srv.close(); await (await import('./trim.mjs')).trim()
