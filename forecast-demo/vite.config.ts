import { defineConfig } from 'vite';

// The forecast comes from the MyRadar SDK gateway, which sends CORS headers, so no proxy is
// needed. Port 5174 so this can run beside web-demo (5173).
export default defineConfig({
  server: { port: 5174, open: false },
  preview: { port: 4174 },
});
