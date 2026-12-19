import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { visualizer } from 'rollup-plugin-visualizer'
import { readFileSync, writeFileSync, existsSync } from 'fs'

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8'))

function themeRegistryPlugin(siteUrl) {
  const getMinifiedRegistry = () => {
    const registryRaw = readFileSync('./src/theme/theme-registry.json', 'utf-8')
    return JSON.stringify(JSON.parse(registryRaw))
  }
  return {
    name: 'theme-registry-plugin',
    configureServer(server) {
      server.middlewares.use('/boot.js', (_req, res, next) => {
        if (!existsSync('./public/boot.js')) return next()
        const raw = readFileSync('./public/boot.js', 'utf-8')
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8')
        res.end(raw.replace('__THEME_REGISTRY__', () => getMinifiedRegistry()))
      })
    },
    transformIndexHtml(html) {
      let res = html.replace('__THEME_REGISTRY__', () => getMinifiedRegistry())
      if (siteUrl) {
        res = res.replaceAll('%VITE_SITE_URL%', siteUrl)
      }
      return res
    },
    writeBundle() {
      const bootOut = './dist/boot.js'
      if (existsSync(bootOut)) {
        const raw = readFileSync(bootOut, 'utf-8')
        writeFileSync(bootOut, raw.replace('__THEME_REGISTRY__', () => getMinifiedRegistry()), 'utf-8')
      }
    }
  }
}

export default defineConfig(({ mode, isSsrBuild }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, process.cwd(), '')

  const siteUrl = (env.SITE_URL || env.VITE_SITE_URL || process.env.SITE_URL || process.env.VITE_SITE_URL || 'https://swiftsharegg.vercel.app').replace(/\/+$/, '')
  process.env.VITE_SITE_URL = siteUrl
  process.env.SITE_URL = siteUrl

  const backendTarget = (env.VITE_API_URL || 'http://localhost:3001').replace(/\/+$/, '')
  const isAnalyze = process.env.ANALYZE === 'true'

  if (!isSsrBuild) {
    console.log('[Vite] Backend target:', backendTarget)
    console.log('[Vite] Site URL:', siteUrl)
    console.log('[Vite] Mode:', mode)
    if (isAnalyze) console.log('[Vite] Bundle analysis enabled')
  }

  return {
    plugins: [
      react(),
      themeRegistryPlugin(siteUrl),
      // The SSR build (scripts/prerender.mjs) only renders HTML: no service worker.
      !isSsrBuild && VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        manifest: {
          id: "/",
          name: "SwiftShare",
          short_name: "SwiftShare",
          description: "Send files and text to any device with a 6-digit code. No account, no app. Files delete themselves.",
          start_url: "/",
          display: "standalone",
          background_color: "#09090B",
          theme_color: "#09090B",
          orientation: "portrait-primary",
          icons: [
            {
              src: "/icon.svg",
              sizes: "any",
              type: "image/svg+xml",
              purpose: "any"
            },
            {
              src: "/icon-192.png",
              sizes: "192x192",
              type: "image/png",
              purpose: "any"
            },
            {
              src: "/icon-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "any"
            },
            {
              src: "/maskable-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable"
            }
          ],
          categories: ["productivity", "utilities"],
          screenshots: [
            {
              src: "/screenshot-desktop.webp",
              sizes: "1280x720",
              type: "image/webp",
              form_factor: "wide"
            },
            {
              src: "/screenshot-mobile.webp",
              sizes: "720x1280",
              type: "image/webp"
            }
          ]
        },
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          // App shell (no prerendered page content). Admin is excluded so it
          // always loads fresh from the network.
          navigateFallback: '/app',
          // Only app routes fall back to the shell. Home, FAQ and other content
          // pages go to the network and get their prerendered HTML.
          navigateFallbackAllowlist: [/^\/(sender|g|s)\//, /^\/expired/],
          // /app (dist/app.html) is written by scripts/generate-seo.mjs after this
          // manifest is built, so list it here or the fallback isn't precached.
          additionalManifestEntries: [{ url: '/app', revision: String(Date.now()) }],
          navigateFallbackDenylist: [/^\/admin/, /^\/api/, /^\/socket\.io/, /^\/upload/, /^\/download/, /^\/sitemap\.xml/, /^\/robots\.txt/],
          // Store screenshots and social images are never needed offline.
          globIgnores: ['**/node_modules/**/*', '**/api/**/*', '**/socket.io/**/*', '**/upload/**/*', '**/download/**/*', '**/screenshot-*', '**/og/**', '**/og-image.*', '**/stats.html']
        }
      }),
      // Only run visualizer when ANALYZE=true is set (e.g., ANALYZE=true npm run build)
      isAnalyze && !isSsrBuild && visualizer({
        open: false, // Don't auto-open in browser (we'll review the file)
        filename: 'dist/stats.html',
        gzipSize: true,
        brotliSize: true,
        template: 'treemap', // Treemap visualization for chunk sizes
      }),
    ].filter(Boolean),
    define: {
      'import.meta.env.PACKAGE_VERSION': JSON.stringify(pkg.version),
      __APP_VERSION__: JSON.stringify(pkg.version),
    },
    server: {
      port: 5173,
      host: true,
      // Proxy configuration for local development
      // Routes /api and /socket.io to backend server
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
          ws: false,
          timeout: 600000,
          configure: (proxy) => {
            proxy.on('error', (err) => console.log('[Vite] Proxy error for /api:', err.message))
          },
        },
        '/socket.io': {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
          ws: true,
          timeout: 600000,
          configure: (proxy) => {
            proxy.on('error', (err) => console.log('[Vite] Proxy error for /socket.io:', err.message))
          },
        },
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      target: 'es2020',
      // No manualChunks: Rolldown splits per lazy route on its own. The old
      // function grouped shared modules into one "admin" chunk that every page
      // preloaded.
      // Larger chunk warning threshold — react-pdf legitimately ships 700KB+ and
      // we don't want CI noise.
      chunkSizeWarningLimit: 1500,
    },
    // Optimize dependency pre-bundling
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-router-dom',
        'framer-motion',
        'socket.io-client',
        'react-hot-toast',
      ],
    },
  }
})
