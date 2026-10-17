/** @type {import('next').NextConfig} */
const nextConfig = {
  // 1. Prevents Turbopack from attempting to bundle the mysql2 binary
  serverExternalPackages: ['mysql2'], 

  // 2. Keeps alignment with your standalone custom server.js architecture
  output: 'standalone', 

  experimental: {
    cpus: 1, // Restricts build workers to a single process thread
  }
};

export default nextConfig;
