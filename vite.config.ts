import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'CHANGELOG.md'],
      manifest: {
        name: 'Iron Oracle - Ironsworn & Starforged',
        short_name: 'Iron Oracle',
        lang: 'pt-BR',
        description: 'Oráculos de Ironsworn, Delve e Starforged em português e inglês',
        theme_color: '#131a1c',
        background_color: '#131a1c',
        display: 'standalone',
        scope: '/iron-oracle/',
        start_url: '/iron-oracle/',
        icons: [
          {
            src: '/iron-oracle/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          },
          {
            src: '/iron-oracle/favicon.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          },
          {
            src: '/iron-oracle/favicon.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,woff,ttf}'],
        // O motor dos dados 3D (uns 4 MB) baixa depois da página e
        // fica guardado. Sem ele, offline, a rolagem sai sem animação.
        globIgnores: ['dice/**', '**/dice-box.es-*.js', '**/world.*-*.js', '**/Dice-*.js'],
        runtimeCaching: [
          {
            urlPattern: /\/iron-oracle\/(?:dice\/.+|assets\/(?:dice-box\.es|world\.\w+|Dice)-[\w-]+\.js)(?:\?.*)?$/,
            handler: 'CacheFirst',
            options: { cacheName: 'dice-3d', expiration: { maxEntries: 40 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ]
      },
      devOptions: {
        enabled: false // Desabilitar em desenvolvimento para evitar problemas
      }
    }),
    // Plugin para redirecionar URLs sem barra final
    {
      name: 'redirect-no-trailing-slash',
      configureServer(server) {
        // Usar um middleware que roda ANTES do Vite processar
        return () => {
          server.middlewares.use((req, res, next) => {
            const url = req.url || '';
            const base = '/iron-oracle';
            
            // Ignorar tudo que não é relacionado ao base path
            if (!url.startsWith(base)) {
              next();
              return;
            }
            
            // Ignorar arquivos estáticos (com extensão)
            if (url.match(/\.[a-z]+$/i)) {
              next();
              return;
            }
            
            // Ignorar query strings e assets
            if (url.includes('?') || url.startsWith('/assets/')) {
              next();
              return;
            }
            
            // Se a URL é exatamente o base sem barra, redirecionar
            if (url === base) {
              res.writeHead(301, { Location: base + '/' });
              res.end();
              return;
            }
            
            // Se a URL começa com base mas não termina com barra, redirecionar
            if (url.startsWith(base) && !url.endsWith('/')) {
              res.writeHead(301, { Location: url + '/' });
              res.end();
              return;
            }
            
            next();
          });
        };
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          const url = req.url || '';
          const base = '/iron-oracle';
          
          // Ignorar tudo que não é relacionado ao base path
          if (!url.startsWith(base)) {
            next();
            return;
          }
          
          // Ignorar arquivos estáticos (com extensão)
          if (url.match(/\.[a-z]+$/i)) {
            next();
            return;
          }
          
          // Ignorar query strings e assets
          if (url.includes('?') || url.startsWith('/assets/')) {
            next();
            return;
          }
          
          // Se a URL é exatamente o base sem barra, redirecionar
          if (url === base) {
            res.writeHead(301, { Location: base + '/' });
            res.end();
            return;
          }
          
          // Se a URL começa com base mas não termina com barra, redirecionar
          if (url.startsWith(base) && !url.endsWith('/')) {
            res.writeHead(301, { Location: url + '/' });
            res.end();
            return;
          }
          
          next();
        });
      },
    },
  ],
  // Base path for GitHub Pages deployment
  // Uncomment and update if deploying to a subdirectory:
  // base: '/iron-oracle/',
  // For root deployment, use:
  base: '/iron-oracle/',
  preview: {
    // Configure preview server
    port: 4173,
    strictPort: false,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Separate Datasworn data into its own chunk
          'datasworn-starforged': ['@datasworn/starforged/json/starforged.json'],
          'datasworn-ironsworn': ['@datasworn/ironsworn-classic/json/classic.json'],
          'datasworn-delve': ['@datasworn/ironsworn-classic-delve/json/delve.json'],
          // Separate react-icons into its own chunk
          'react-icons': ['react-icons/fa', 'react-icons/gi'],
          // Separate React and ReactDOM
          'react-vendor': ['react', 'react-dom'],
        },
      },
    },
    // Increase chunk size warning limit (the JSON files are large by nature)
    chunkSizeWarningLimit: 1000,
  },
})
