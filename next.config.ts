import type {NextConfig} from 'next';
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants';

const nextConfig = (phase: string): NextConfig => ({
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
  ...(phase === PHASE_DEVELOPMENT_SERVER ? {} : { output: 'standalone' as const }),
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**', // This allows any path under the hostname
      },
    ],
  },
  productionBrowserSourceMaps: false,
  outputFileTracingExcludes: {
    '**': [
      'node_modules/three/**',
      'node_modules/lucide-react/**',
      'node_modules/motion/**',
      'node_modules/@vis.gl/**',
      'node_modules/firebase/**',
      'node_modules/@types/**',
      'node_modules/typescript/**',
      'node_modules/eslint*/**',
      'node_modules/drizzle-kit/**',
      'node_modules/@firebase/eslint-plugin-security-rules/**',
      'node_modules/tsx/**',
      'node_modules/esbuild/**',
      'node_modules/caniuse-lite/**',
      'node_modules/next/dist/compiled/amphtml-validator/**',
      'node_modules/next/dist/compiled/babel/**',
      'node_modules/next/dist/compiled/babel-packages/**',
      'node_modules/next/dist/compiled/next-devtools/**',
      'node_modules/next/dist/compiled/postcss-preset-env/**',
      'node_modules/next/dist/compiled/cssnano-simple/**',
      'node_modules/next/dist/compiled/schema-utils3/**',
      'node_modules/next/dist/compiled/webpack/**',
      'node_modules/next/dist/compiled/terser/**',
      'node_modules/next/dist/compiled/edge-runtime/**',
      'node_modules/next/dist/compiled/@edge-runtime/**',
      'node_modules/next/dist/compiled/acorn/**',
      'node_modules/next/dist/compiled/comment-json/**',
      'node_modules/next/dist/compiled/conf/**',
      'node_modules/next/dist/compiled/tar/**',
      'node_modules/next/dist/compiled/crypto-browserify/**',
      'node_modules/drizzle-orm/mysql-core/**',
      'node_modules/drizzle-orm/sqlite-core/**',
      'node_modules/drizzle-orm/singlestore-core/**',
      'node_modules/drizzle-orm/gel-core/**',
      'node_modules/firebase-admin/lib/messaging/**',
      'node_modules/firebase-admin/lib/storage/**',
      'node_modules/firebase-admin/lib/database/**',
      'node_modules/firebase-admin/lib/firestore/**',
      'node_modules/firebase-admin/lib/remote-config/**',
      'node_modules/firebase-admin/lib/machine-learning/**',
      'public/images/**',
      'src/assets/**',
      '.next-dev/**',
      '.playwright-cli/**',
    ],
  },
  serverExternalPackages: ['@google/genai', 'firebase-admin', 'pg', 'drizzle-orm', 'ws'],
  onDemandEntries: {
    maxInactiveAge: 15 * 1000,
    pagesBufferLength: 1,
  },
  experimental: {
    webpackBuildWorker: true,
    parallelServerBuildTraces: true,
    webpackMemoryOptimizations: true,
    cpus: 1,
    workerThreads: false,
    optimizePackageImports: ['lucide-react', '@vis.gl/react-google-maps', 'motion'],
  },
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    config.cache = false;
    return config;
  },
});

export default nextConfig;
