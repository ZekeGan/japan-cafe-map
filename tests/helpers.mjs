import { existsSync, readFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'

// 直接執行真正的 TypeScript 原始碼，不需要先建置網站，也不需要任何密鑰。

export const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
)
const isFile = file => existsSync(file) && path.extname(file) !== ''
const mocks = new Map()

/** 以假的模組取代真的，例如資料庫或 cookie */
export function mock(name, exports) {
  const key = `mock-${mocks.size}`
  globalThis.__mocks ??= {}
  globalThis.__mocks[key] = exports
  const names = Object.keys(exports)
  mocks.set(
    name,
    `data:text/javascript,${encodeURIComponent(
      `const m=globalThis.__mocks['${key}'];` +
        names.map(n => `export const ${n}=(...a)=>m['${n}'](...a);`).join('')
    )}`
  )
}

registerHooks({
  resolve(specifier, context, next) {
    if (mocks.has(specifier)) {
      return { url: mocks.get(specifier), shortCircuit: true }
    }
    if (specifier.startsWith('@/')) {
      const base = path.join(root, 'src', specifier.slice(2))
      const found = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`]
      const file = found.find(isFile)
      return { url: pathToFileURL(file).href, shortCircuit: true }
    }
    if (specifier.startsWith('.') && context.parentURL?.includes('/src/')) {
      return next(specifier, { ...context, importAttributes: {} })
    }
    // Next.js 的子模組沒有列在 exports，需補上副檔名
    if (/^next\/(server|headers)$/.test(specifier)) {
      return next(`${specifier}.js`, context)
    }
    return next(specifier, context)
  },
  load(url, context, next) {
    if (url.includes('/src/') && url.endsWith('.json')) {
      const text = readFileSync(fileURLToPath(url), 'utf8')
      return {
        format: 'module',
        source: `export default ${text}`,
        shortCircuit: true,
      }
    }
    if (url.includes('/src/') && /\.tsx?$/.test(url)) {
      const { outputText } = ts.transpileModule(
        readFileSync(fileURLToPath(url), 'utf8'),
        {
          compilerOptions: {
            module: ts.ModuleKind.ESNext,
            target: ts.ScriptTarget.ES2022,
            jsx: ts.JsxEmit.ReactJSX,
          },
        }
      )
      return { format: 'module', source: outputText, shortCircuit: true }
    }
    return next(url, context)
  },
})

export const load = file => import(pathToFileURL(path.join(root, file)).href)
export const require = createRequire(import.meta.url)

export const USER = '000000000000000000000001'
export const PLACE = 'ChIJtest_place-01'
export const PASSWORD = 'Abcdefg1'

/** 目前的登入憑證；測試可直接修改 */
export const session = { token: undefined }
mock('next/headers', {
  cookies: async () => ({
    get: () => (session.token ? { value: session.token } : undefined),
  }),
})
process.env.JWT_SECRET = 'tests-only-not-a-real-secret'

export const post = body =>
  new Request('http://localhost/api', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
export const params = value => ({ params: Promise.resolve(value) })

export const blankReport = {
  placeId: PLACE,
  hasWifi: null,
  outletCoverage: null,
  seatCapacity: null,
  noiseLevel: null,
  smokingAreaType: null,
  allowCigaretteType: [],
  minConsumption: null,
  timeLimit: null,
  isBookingRequired: null,
}
