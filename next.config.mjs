/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Los tests de navegador compilan en otra carpeta para no pisar la de `next dev`.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};
export default nextConfig;
