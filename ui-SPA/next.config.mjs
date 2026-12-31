import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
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
