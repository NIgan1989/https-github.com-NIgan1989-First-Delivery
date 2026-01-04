import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// https://vitejs.dev/config/
export default defineConfig(function (_a) {
    var mode = _a.mode;
    // Load env file based on `mode` in the current working directory.
    // Using '.' is safer and equivalent to process.cwd() in most contexts.
    var env = loadEnv(mode, '.', '');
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
                    manualChunks: function (id) {
                        if (id.includes('node_modules')) {
                            return 'vendor';
                        }
                    }
                }
            },
            chunkSizeWarningLimit: 1000
        }
    };
});
