// 量測每個頁面首次開啟要下載多少程式，超過上限就失敗。請先執行 pnpm build。
import { readFileSync } from 'node:fs'
import { brotliCompressSync } from 'node:zlib'

/** 上限（KB，brotli 壓縮後）。調高前請先在 docs/decisions.md 說明原因。 */
const LIMITS = { map: 150, login: 150, favorite: 150 }

const compressed = file => brotliCompressSync(readFileSync(file)).length / 1024
let failed = false

for (const [page, limit] of Object.entries(LIMITS)) {
  const html = readFileSync(`.next/server/app/${page}.html`, 'utf8')
  // noModule 的程式只給很舊的瀏覽器，現代瀏覽器不會下載
  const old = new Set(
    [...html.matchAll(/<script[^>]*noModule[^>]*>/gi)].flatMap(tag =>
      [...tag[0].matchAll(/static\/[^"]+/g)].map(m => m[0])
    )
  )
  const files = [
    ...new Set(
      [...html.matchAll(/\/_next\/(static\/[^"\\?]+\.(?:js|css|woff2))/g)].map(
        m => m[1]
      )
    ),
  ].filter(file => !old.has(file))

  const sum = extension =>
    files
      .filter(file => file.endsWith(extension))
      .reduce((total, file) => total + compressed(`.next/${file}`), 0)
  const js = sum('.js')
  const ok = js <= limit
  failed ||= !ok
  console.log(
    `${ok ? '✔' : '✖'} /${page.padEnd(9)} JS ${js.toFixed(1)} KB（上限 ${limit}）  CSS ${sum('.css').toFixed(1)} KB  字型 ${sum('.woff2').toFixed(1)} KB`
  )
}

if (failed) process.exit(1)
