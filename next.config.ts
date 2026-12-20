import type {NextConfig} from 'next';
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants';

const nextConfig = (phase: string): NextConfig => ({
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next',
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
      'node_modules/@firebase/eslint-plugin-security-rules/**',
      'node_modules/tsx/**',
      'node_modules/esbuild/**',
      'node_modules/.cache/**',
      'public/images/**',
      '.next-dev/**',
      '.git/**',
    ],
  },
  serverExternalPackages: ['@google/genai', 'ws'],
  onDemandEntries: {
    maxInactiveAge: 15 * 1000,
    pagesBufferLength: 1,
  },
  experimental: {
    webpackBuildWorker: true,
    parallelServerBuildTraces: true,
    webpackMemoryOptimizations: true,
    cpus: 2,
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

