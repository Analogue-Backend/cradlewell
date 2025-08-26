module.exports = {
  apps: [
    {
      name: "dev-careCradle",
      script: "server.js",
      instances: 1,
      autorestart: true,
      watch: false,
      env_development: {
        NODE_ENV: "staging",
        PORT: 8002
      }
    }
  ]
};
