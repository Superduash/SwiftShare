import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distDir = path.resolve(__dirname, '..', 'dist')
const assetsDir = path.join(distDir, 'assets')
const MAX_ENTRY_GZ_KB = 135

const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8')
const entryMatch = indexHtml.match(/src="\/assets\/(index-[^"]+\.js)"/)
if (!entryMatch) {
  console.error('❌ Could not find entry JS bundle in dist/index.html')
  process.exit(1)
}

const entryFile = entryMatch[1]
const buf = fs.readFileSync(path.join(assetsDir, entryFile))
const gzSizeKB = zlib.gzipSync(buf).length / 1024

console.log(`Entry bundle: ${entryFile} — ${gzSizeKB.toFixed(2)} KB gzip (budget: ${MAX_ENTRY_GZ_KB} KB)`)
if (gzSizeKB > MAX_ENTRY_GZ_KB) {
  console.error(`❌ Entry JS bundle exceeds ${MAX_ENTRY_GZ_KB} KB gzip budget!`)
  process.exit(1)
}
console.log('✓ Bundle budget passed')
