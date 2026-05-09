// PM2 ecosystem - DREAM GATE
// 起動: pm2 start deploy/ec2/ecosystem.config.js
module.exports = {
  apps: [
    {
      name: 'dreamgate-web',
      cwd: __dirname + '/../..',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3000',
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      max_memory_restart: '512M',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: 'logs/web.err.log',
      out_file: 'logs/web.out.log',
      merge_logs: true,
      autorestart: true,
      watch: false,
    },
  ],
};
