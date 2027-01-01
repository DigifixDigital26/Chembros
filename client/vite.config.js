import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  if (Object.keys(env).some((key) => /SECRET|PASSWORD|TOKEN|PRIVATE|SERVICE_ROLE/i.test(key))) {
    throw new Error('Remove sensitive VITE_ settings. Browser configuration is public.');
  }
  const production = mode === 'production';
  const api = env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '') || '/api';
  let site = env.VITE_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '') || 'http://localhost:5173';
  if (production) {
    if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(site)) site = 'https://www.chembrospharma.com';
    for (const [label, value] of [['VITE_API_BASE_URL', api], ['VITE_PUBLIC_SITE_URL', site]]) {
      const url = URL.canParse(value) && new URL(value);
      if (!url || url.protocol !== 'https:' || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/i.test(url.hostname) ||
          url.username || url.password || url.search || url.hash ||
          !(url.pathname === '/' || (label === 'VITE_API_BASE_URL' && url.pathname === '/api'))) {
        throw new Error('Set ' + label + ' to a public HTTPS URL for production.');
      }
    }
  }
  return {
    define: {
      'import.meta.env.VITE_PUBLIC_SITE_URL': JSON.stringify(site),
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(api)
    },
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'i18n-vendor': ['i18next', 'react-i18next'],
            'http-vendor': ['axios']
          }
        }
      }
    },
    server: {
      port: 5173,
      proxy: {
        '/sitemap.xml': { target: 'http://localhost:5000', changeOrigin: true },
        '/api': {
          target: 'http://localhost:5000',
          changeOrigin: true
        },
        '/uploads': {
          target: 'http://localhost:5000',
          changeOrigin: true
        }
      }
    }
  };
});
