import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  // Using '.' is safer and equivalent to process.cwd() in most contexts.
  const env = loadEnv(mode, '.', '');

  return {
    plugins: [react()],
    define: {
      // This allows using process.env.API_KEY in the code
      'process.env': env
    },
    build: {
      target: 'esnext',
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom'],
            'vendor-supabase': ['@supabase/supabase-js'],
            'vendor-ui': ['lucide-react', 'date-fns']
          }
        }
      },
      chunkSizeWarningLimit: 1000
    }
  };
});