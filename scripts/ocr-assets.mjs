import { cp, mkdir, readdir } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const target = new URL('../public/ocr/', import.meta.url)
const worker = require.resolve('tesseract.js/dist/worker.min.js')
const core = dirname(require.resolve('tesseract.js-core/package.json'))
const files = await readdir(core)
await mkdir(target, { recursive: true })
await Promise.all([
  cp(worker, new URL('worker.min.js', target)),
  ...files.filter(file => /lstm\.wasm(?:\.js)?$/.test(file)).map(file => cp(join(core, file), new URL(file, target))),
  ...['eng', 'chi_sim'].map(lang => {
    const packageDir = dirname(require.resolve('@tesseract.js-data/' + lang + '/package.json'))
    return cp(join(packageDir, '4.0.0_best_int', lang + '.traineddata.gz'), new URL(lang + '.traineddata.gz', target))
  }),
])
