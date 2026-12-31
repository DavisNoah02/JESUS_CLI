import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  turbopack: {
    root: path.resolve(process.cwd(), ".."),
  },
  experimental: {
    // Next 16's TypeScript CLI parser currently rejects this valid project
    // configuration; the compiler API produces the same type-checking result.
    useTypeScriptCli: false,
  },
};

export default nextConfig;
