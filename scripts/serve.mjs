import { createServer } from 'node:http'
import { watch } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { bundlePage } from './build.mjs'

const dev = process.argv.includes('--watch')
const port = Number(process.env.PORT || 4173)
let content = dev ? await bundlePage() : await readFile(new URL('../dist/index.html', import.meta.url))
if (dev) {
  let timer,
    version = 0
  watch(new URL('../src', import.meta.url), { recursive: true }, () => {
    clearTimeout(timer)
    const n = ++version
    timer = setTimeout(async () => {
      try {
        const next = await bundlePage()
        if (n === version) {
          content = next
          console.log('Rebuilt. Reload the page to view changes.')
        }
      } catch (e) {
        console.error(e.message)
      }
    }, 120)
  })
}
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://127.0.0.1').pathname
  if (!['/', '/index.html', '/desk-layout/', '/desk-layout/index.html'].includes(path)) {
    res.writeHead(path === '/favicon.ico' ? 204 : 404)
    res.end()
    return
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(req.method === 'HEAD' ? undefined : content)
})
server.listen(port, '127.0.0.1', () =>
  console.log('桌面布局规划 · http://127.0.0.1:' + server.address().port + '/'),
)
