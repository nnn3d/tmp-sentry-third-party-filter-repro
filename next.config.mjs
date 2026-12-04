import { withSentryConfig } from '@sentry/nextjs/config';

/** @type {import('next').NextConfig} */
const nextConfig = {};

export default withSentryConfig(nextConfig, {
  // Marks every first-party bundle for thirdPartyErrorFilterIntegration
  applicationKey: 'repro-app',
  sourcemaps: { disable: true },
  release: { create: false, finalize: false },
  telemetry: false,
  silent: true,
});
