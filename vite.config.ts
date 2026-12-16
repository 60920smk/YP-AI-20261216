import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      {
        name: 'copy-standalone-static-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) return;

          for (const filename of ['styles.css', 'data.js', 'app.js']) {
            const srcFile = path.resolve(__dirname, filename);
            if (fs.existsSync(srcFile)) {
              fs.copyFileSync(srcFile, path.resolve(distDir, filename));
            }
          }

          for (const dirName of ['images', 'assets', 'src/assets']) {
            const srcSub = path.resolve(__dirname, dirName);
            if (fs.existsSync(srcSub)) {
              fs.cpSync(srcSub, path.resolve(distDir, dirName), {
                recursive: true,
                force: true,
              });
            }
          }
        },
      },
    ],
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
