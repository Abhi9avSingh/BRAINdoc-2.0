import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import react from '@vitejs/plugin-react'

const root = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
    resolve: { alias: { '@core': resolve(root, 'packages/core/src') } },
    build: {
      rollupOptions: {
        input: { index: resolve(root, 'apps/desktop/electron/main.ts') },
        output: { entryFileNames: 'index.js' }
      }
    }
  },
  preload: {
    plugins: [externalizeDepsPlugin()],
    resolve: { alias: { '@core': resolve(root, 'packages/core/src') } },
    build: {
      rollupOptions: {
        input: { index: resolve(root, 'apps/desktop/electron/preload.ts') },
        output: { format: 'cjs', entryFileNames: 'index.cjs' }
      }
    }
  },
  renderer: {
    root: resolve(root, 'apps/desktop/renderer'),
    plugins: [react()],
    resolve: { alias: { '@core': resolve(root, 'packages/core/src') } },
    build: {
      outDir: resolve(root, 'out/renderer'),
      emptyOutDir: true,
      rollupOptions: { input: resolve(root, 'apps/desktop/renderer/index.html') }
    }
  }
})
