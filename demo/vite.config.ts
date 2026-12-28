import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The styles and font are shared with the Omeka S theme in the folder above.
  server: { fs: { allow: ['..'] } },
});
