import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const VIRTUAL_PWA_ID = 'virtual:pwa-register';
const RESOLVED_VIRTUAL_PWA_ID = '\0' + VIRTUAL_PWA_ID;

const devPwaStubPlugin = (): Plugin => ({
  name: 'dev-pwa-register-stub',
  resolveId(id) {
    if (id === VIRTUAL_PWA_ID) return RESOLVED_VIRTUAL_PWA_ID;
  },
  load(id) {
    if (id === RESOLVED_VIRTUAL_PWA_ID) {
      return 'export function registerSW() { return async () => {}; }';
    }
  },
});

const createPwaPlugin = async () => {
  const { VitePWA } = await import('vite-plugin-pwa');
  return VitePWA({
    registerType: 'autoUpdate',
    includeAssets: [
      'assets/etgarim-logo.png',
      'apple-touch-icon.png',
      'pwa-192x192.png',
      'pwa-512x512.png',
      'pwa-maskable-512x512.png',
    ],
    manifest: {
      id: '/',
      name: 'אתגרים: שיבוץ חכם',
      short_name: 'אתגרים',
      description: 'מערכת הניהול והשיבוץ למועדוני הספורט של אתגרים',
      theme_color: '#0284c7',
      background_color: '#FAFCFF',
      display: 'standalone',
      dir: 'rtl',
      lang: 'he',
      start_url: '/',
      scope: '/',
      icons: [
        { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: {
      maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      cleanupOutdatedCaches: true,
      clientsClaim: true,
      skipWaiting: true,
      globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
      globIgnores: ['assets/aistudio/**/*'],
      navigateFallbackDenylist: [/^\/api\//, /^\/assets\//, /\.[a-zA-Z0-9]+$/],
      runtimeCaching: [
        {
          urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'google-fonts-cache',
            expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            cacheableResponse: { statuses: [0, 200] },
          },
        },
        {
          urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'gstatic-fonts-cache',
            expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            cacheableResponse: { statuses: [0, 200] },
          },
        },
      ],
    },
    devOptions: {
      enabled: false,
      type: 'module',
    },
  });
};

export default defineConfig(({ command }) => ({
  plugins: [react(), command === 'build' ? createPwaPlugin() : devPwaStubPlugin()],
  css: {
    devSourcemap: false,
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    allowedHosts: true,
    preTransformRequests: false,
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: {
      ignored: [
        '**/node_modules/**',
        '**/dist/**',
        '**/.aistudio/**',
        '**/.git/**',
        '**/.vite/**',
        '**/app/**',
        '**/public/**',
      ],
    },
  },
  optimizeDeps: {
    noDiscovery: true,
    holdUntilCrawlEnd: false,
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'react-router-dom',
      'zustand',
      'zustand/middleware',
      'zustand/react/shallow',
      'firebase/app',
      'firebase/auth',
      'firebase/firestore',
      'lucide-react',
      '@hello-pangea/dnd',
      'leaflet',
      'html-to-image',
    ],
    esbuildOptions: {
      sourcemap: false,
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  resolve: {
    alias: {
      '@': '/',
    },
  },
}));