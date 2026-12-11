import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')
const ssrOutDir = path.resolve(rootDir, 'dist/ssr')

export async function createPrerenderer() {
  await build({
    root: rootDir,
    logLevel: 'silent',
    build: {
      ssr: 'src/entry-prerender.jsx',
      outDir: 'dist/ssr',
      emptyOutDir: true,
      rollupOptions: {
        output: {
          entryFileNames: 'entry-prerender.mjs',
        },
      },
    },
  })

  const entryPath = path.join(ssrOutDir, 'entry-prerender.mjs')
  const mod = await import(pathToFileURL(entryPath).href)

  return {
    render(routePath) {
      return mod.render(routePath)
    },
    cleanup() {
      fs.rmSync(ssrOutDir, { recursive: true, force: true })
    },
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const renderer = await createPrerenderer()
  try {
    const html = renderer.render('/')
    console.log(`[Prerender] Rendered / (${html ? html.length : 0} bytes)`)
  } finally {
    renderer.cleanup()
  }
}
