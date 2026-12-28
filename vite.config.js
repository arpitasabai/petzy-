import { defineConfig } from 'vite';
import { attachPetzyApi } from './server/petzy-api.js';

function petzyApiPlugin() {
  return {
    name: 'petzy-api-plugin',
    configureServer(server) {
      attachPetzyApi(server.middlewares);
    },
    configurePreviewServer(server) {
      attachPetzyApi(server.middlewares);
    }
  };
}

export default defineConfig({
  plugins: [petzyApiPlugin()],
  server: {
    port: 5173,
    open: false,
    host: true
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  }
});
