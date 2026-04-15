import react from '@vitejs/plugin-react';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import pkg from './package.json';

const USER_CONFIG_PATH = process.platform === 'win32'
  ? path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData/Roaming'), 'yacd', 'config.jsonc')
  : path.join(os.homedir(), '.config/yacd/config.jsonc');

// Serves ~/.config/yacd/config.jsonc as /config.jsonc in dev, and copies it
// into the build output if present. Falls back silently when absent.
function yacdUserConfigPlugin(): Plugin {
  return {
    name: 'yacd-user-config',
    configureServer(server) {
      server.middlewares.use('/config.jsonc', (_req, res, next) => {
        try {
          if (fs.existsSync(USER_CONFIG_PATH)) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.end(fs.readFileSync(USER_CONFIG_PATH));
            return;
          }
        } catch {
          // ignore
        }
        next();
      });
    },
    closeBundle() {
      try {
        if (fs.existsSync(USER_CONFIG_PATH)) {
          fs.copyFileSync(USER_CONFIG_PATH, path.resolve(__dirname, 'public/config.jsonc'));
        }
      } catch {
        // ignore
      }
    },
  };
}

// Strip `crossorigin` from built HTML so file:// works in Electron
function stripCrossoriginPlugin(): Plugin {
  return {
    name: 'strip-crossorigin',
    enforce: 'post',
    transformIndexHtml(html) {
      return html.replace(/ crossorigin/g, '');
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  define: {
    __VERSION__: JSON.stringify(pkg.version),
    'process.env.NODE_ENV': JSON.stringify(mode),
    'process.env.PUBLIC_URL': JSON.stringify('./'),
  },
  base: './',
  resolve: {
    alias: {
      '~': path.resolve(__dirname, './src'),
    },
  },
  publicDir: 'assets',
  build: {
    // Disable crossorigin attribute on scripts so file:// works in Electron
    modulePreload: { polyfill: false },
    // sourcemap: true,
    // the default value is 'dist'
    // which make more sense
    // but change this may break other people's tools
    outDir: 'public',
  },
  plugins: [
    yacdUserConfigPlugin(),
    stripCrossoriginPlugin(),
    react(),
    VitePWA({
      srcDir: 'src',
      outDir: 'public',
      filename: 'sw.ts',
      strategies: 'injectManifest',
      base: './',
      manifest: {
        icons: [
          {
            src: 'apple-touch-icon-precomposed.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
    }),
  ],
}));
