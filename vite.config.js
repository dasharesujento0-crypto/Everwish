import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Hands the two public Supabase values to the Worker, so no extra Cloudflare settings are needed.
const workerConfig = (mode) => ({
  name: 'everwish-worker-config',
  generateBundle() {
    const env = loadEnv(mode, process.cwd());
    this.emitFile({ type: 'asset', fileName: 'everwish-config.json', source: JSON.stringify({ url: env.VITE_SUPABASE_URL || '', key: env.VITE_SUPABASE_PUBLISHABLE_KEY || '' }) });
  },
});

export default defineConfig(({ mode }) => ({ plugins: [react(), workerConfig(mode)], build: { chunkSizeWarningLimit: 1000 } }));
