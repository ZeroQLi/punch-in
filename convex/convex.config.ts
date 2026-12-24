import { defineApp } from 'convex/server';
import { v } from 'convex/values';
import rateLimiter from '@convex-dev/rate-limiter/convex.config.js';

const app = defineApp({
  env: {
    WORKOS_CLIENT_ID: v.string(),
    // Server-side only: used by convex/workos.ts to manage groups (organizations).
    WORKOS_API_KEY: v.string(),

    // Photon Beta (text commands over iMessage). Optional, so the app runs without them.
    PHOTON_PROJECT_ID: v.optional(v.string()),
    // API key with project:write. Used for assignments and replies.
    PHOTON_API_KEY: v.optional(v.string()),
    // The webhook destination's whsec_ signing secret.
    PHOTON_WEBHOOK_SECRET: v.optional(v.string()),
    // Off switch for outgoing replies: anything but "true" sends nothing.
    PHOTON_SENDING_ENABLED: v.optional(v.string()),

    // Sentry DSN for backend errors (same project as the web app). Optional.
    SENTRY_DSN: v.optional(v.string()),
    // "production" on the live deployment; defaults to "development".
    SENTRY_ENVIRONMENT: v.optional(v.string()),
  },
});

// Per-number and daily caps on texts, to keep Photon spend bounded.
app.use(rateLimiter);

export default app;
