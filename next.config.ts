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
    '*': [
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
    webpackMemoryOptimizations: true,
    cpus: 1,
    workerThreads: false,
    optimizePackageImports: ['lucide-react', '@vis.gl/react-google-maps'],
  },
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    if (!dev) {
      config.cache = false;
    } else {
      // Avoid accumulating large webpack pack caches on tmpfs during single-shot dev previews.
      config.cache = false;
    }
    return config;
  },
});

export default nextConfig;
