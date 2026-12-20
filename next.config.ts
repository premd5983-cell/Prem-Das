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
      '**/node_modules/**',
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
    webpackBuildWorker: false,
    parallelServerCompiles: false,
    parallelServerBuildTraces: false,
    webpackMemoryOptimizations: true,
    preloadEntriesOnStart: false,
    serverComponentsHmrCache: false,
    staticGenerationMaxConcurrency: 4,
    devtoolSegmentExplorer: false,
    cpus: 4,
    workerThreads: false,
    optimizePackageImports: ['lucide-react', '@vis.gl/react-google-maps', 'motion'],
  },
  turbopack: {},
  ...(phase === PHASE_DEVELOPMENT_SERVER
    ? {
        webpack: (config: { watchOptions?: { ignored?: RegExp }; cache?: boolean }, {dev}: {dev: boolean}) => {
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
      }
    : {}),
});

export default nextConfig;

