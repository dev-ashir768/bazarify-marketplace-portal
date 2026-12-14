/** PM2: portal on port 3008
 *  VPS: pnpm build && pm2 start ecosystem.config.js
 */
module.exports = {
  apps: [
    {
      name: "bazarify-marketplace-portal",
      cwd: __dirname,
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3008",
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_memory_restart: "512M",
      env: {
        NODE_ENV: "production",
        PORT: 3008,
      },
    },
  ],
};
