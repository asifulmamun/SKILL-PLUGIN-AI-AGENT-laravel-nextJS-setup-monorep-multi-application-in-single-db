import os from 'node:os';
import { defineConfig, loadEnv } from 'vite';
import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';

/** First LAN IPv4 of this PC; used so http://<PC-IP>:8001 can load dev assets. */
function lanIp() {
    for (const list of Object.values(os.networkInterfaces())) {
        for (const a of list ?? []) {
            if (a.family === 'IPv4' && !a.internal) return a.address;
        }
    }
    return 'localhost';
}

// localhost + private network origins (10/8, 172.16/12, 192.168/16) on any port.
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');

    return {
        plugins: [
            laravel({
                input: ['resources/css/app.css', 'resources/js/app.js'],
                refresh: true,
            }),
            tailwindcss(),
        ],
        server: {
            host: '0.0.0.0',
            port: Number(env.VITE_PORT || 5173), // set centrally in the root package.json > devServers
            strictPort: true,
            // Address written to public/hot and used by the browser for assets + HMR.
            hmr: { host: env.VITE_DEV_HOST || lanIp() },
            cors: { origin: LOCAL_ORIGIN },
        },
    };
});
