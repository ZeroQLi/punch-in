import * as Sentry from '@sentry/nextjs';
import { scrubEvent } from './lib/sentry-scrub';

const isProduction = process.env.NODE_ENV === 'production';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: isProduction ? 0.1 : 1.0,
  integrations: [Sentry.consoleLoggingIntegration({ levels: ['warn', 'error'] })],
  beforeSend: scrubEvent,
});
