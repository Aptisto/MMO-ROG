import { build } from 'esbuild'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'

async function bundle() {
  const worker = await build({
    entryPoints: ['src/engine/preload.ts'],
    bundle: true,
    minify: true,
    write: false,
    target: 'es2022',
  })
  const script = await build({
    define: { __LANDSCAPE__: JSON.stringify(worker.outputFiles[0].text) },
    entryPoints: ['src/main.ts'],
    bundle: true,
    minify: true,
    write: false,
    target: 'es2022',
    charset: 'utf8',
  })
  const css = await readFile('src/ui/style.css', 'utf8')
  return `<!doctype html>
<html lang="ru"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#142833">
<link rel="icon" href="data:,">
<title>MEDIEVAL MMO · Велиград</title>
<style>${css}</style></head>
<body><script>${script.outputFiles[0].text}</script></body></html>`
}
if (process.argv.includes('--serve')) {
  createServer(async (_, res) => {
    try {
      const html = await bundle()
      res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(html)
    } catch (e) {
      console.error(e)
      res.writeHead(500).end()
    }
  }).listen(4173, '127.0.0.1', () => console.log('http://127.0.0.1:4173'))
} else {
  const html = await bundle()
  await mkdir('dist', { recursive: true })
  await writeFile('dist/index.html', html)
  console.log('dist/index.html', Buffer.byteLength(html), 'bytes')
}
