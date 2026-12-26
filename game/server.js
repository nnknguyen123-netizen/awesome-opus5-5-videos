import http from 'node:http'
import { randomInt } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { WebSocketServer } from 'ws'
import { Room } from './public/room.js'

const PORT = process.env.PORT || 3000, MAX_ROOMS = 40, KEEP = 5 * 60e3
const FILES = { '/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'], '/style.css': ['style.css', 'text/css'] }
for (const f of ['client', 'art', 'sim', 'room', 'skills', 'gl', 'sound']) FILES[`/${f}.js`] = [f + '.js', 'text/javascript']

const server = http.createServer(async (q, s) => {
  const path = q.url.split('?')[0]
  if (path === '/api/ping') return s.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end('{"game":"giu-lua"}')
  const asset = /^\/(img\/[a-z0-9]+\.(webp|json)|font\/[a-z0-9-]+\.(woff2))$/.exec(path)
  const f = asset ? [asset[1], { webp: 'image/webp', json: 'application/json', woff2: 'font/woff2' }[asset[2] || asset[3]]] : Object.hasOwn(FILES, path) && FILES[path]
  if (!f) return s.writeHead(404).end('Not found')
  try { const b = await readFile(new URL('./public/' + f[0], import.meta.url)); s.writeHead(200, { 'content-type': asset ? f[1] : f[1] + '; charset=utf-8', 'cache-control': asset ? 'public, max-age=604800' : 'no-cache' }).end(b) } catch { s.writeHead(404).end() }
})

const rooms = new Map()
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ'
const newCode = () => { let c; do c = Array.from({ length: 4 }, () => ABC[randomInt(ABC.length)]).join(''); while (rooms.has(c)); return c }

let memo = [] // 5 người nhận cùng một gói thì chỉ đóng gói một lần
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 2048, perMessageDeflate: { threshold: 600, zlibDeflateOptions: { level: 1, memLevel: 7 }, serverNoContextTakeover: true, clientNoContextTakeover: true } })
wss.on('connection', ws => {
  let room = null, token = null, count = 0
  ws.live = true
  ws.on('pong', () => { ws.live = true })
  const rate = setInterval(() => { count = 0 }, 1000)
  // Trả về false khi đường truyền đang nghẽn, phòng sẽ gửi lại toàn bộ trạng thái sau
  const send = o => { if (ws.readyState !== 1) return false; if (o.t === 's' && ws.bufferedAmount > 200e3) return false; if (memo[0] !== o) memo = [o, JSON.stringify(o)]; ws.send(memo[1]); return true }
  const drop = forever => { if (room?.members.get(token)?.send === send) room.leave(token, forever); room = null }
  ws.on('message', raw => {
    if (++count > 150) return
    let d; try { d = JSON.parse(raw) } catch { return }
    if (!d || typeof d !== 'object') return
    if (d.t === 'create' || d.t === 'join') {
      if (typeof d.token !== 'string' || d.token.length < 16 || d.token.length > 64) return
      drop(true)
      let r = rooms.get(String(d.code || '').toUpperCase())
      if (d.t === 'create') {
        if (rooms.size >= MAX_ROOMS) return send({ t: 'err', m: 'Máy chủ đang đầy, thử lại sau' })
        const c = newCode(); r = new Room(c, randomInt(2 ** 31)); rooms.set(c, r)
      }
      if (!r) return send({ t: 'err', gone: 1, m: 'Không tìm thấy phòng này' })
      if (!r.join(d.token, d.name, send)) return send({ t: 'err', gone: 1, m: 'Phòng đã đủ 5 người' })
      room = r; token = d.token; return
    }
    if (d.t === 'leave') return drop(true)
    if (room?.members.get(token)?.send === send) room.onMsg(token, d)
  })
  ws.on('close', () => { clearInterval(rate); drop(false) })
  ws.on('error', () => {})
})

let last = performance.now(), acc = 0
const loop = setInterval(() => {
  const now = performance.now(); acc = Math.min(acc + now - last, 300); last = now
  while (acc >= 1000 / 30) { acc -= 1000 / 30; for (const r of rooms.values()) try { r.tick() } catch (e) { console.error(r.code, e) } }
}, 10)
const sweep = setInterval(() => {
  for (const [c, r] of rooms) { if (r.online.length) r.idleAt = 0; else if (!r.idleAt) r.idleAt = Date.now(); else if (Date.now() - r.idleAt > KEEP) rooms.delete(c) }
  for (const ws of wss.clients) { if (!ws.live) ws.terminate(); else { ws.live = false; ws.ping() } }
}, 15e3)
server.on('close', () => { clearInterval(loop); clearInterval(sweep) })
server.listen(PORT, () => console.log(`Mở http://localhost:${server.address().port}`))
export { server, wss }
