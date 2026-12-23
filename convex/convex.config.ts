import { defineApp } from 'convex/server';
import { v } from 'convex/values';

const app = defineApp({
  env: {
    WORKOS_CLIENT_ID: v.string(),
    // Server-side only: used by convex/workos.ts to manage groups (organizations).
    WORKOS_API_KEY: v.string(),
  },
});

export default app;
