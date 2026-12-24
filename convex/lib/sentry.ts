import { env } from '../_generated/server';

// Backend errors to Sentry without the SDK: one POST to the project's
// envelope endpoint. Works in HTTP actions and Node actions. Convex's built-in
// Sentry integration is Pro-only, so this keeps the backend on the free plan.
// Does nothing when SENTRY_DSN is not set.

const PHONE = /\+?\d[\d\s().-]{6,}\d/g;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/g;

function scrub(text: string): string {
  return text.replace(EMAIL, '[email]').replace(PHONE, '[phone]');
}

export async function reportError(error: unknown, context: { where: string; tags?: Record<string, string> }) {
  const dsn = env.SENTRY_DSN;
  if (!dsn) return;
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/^\//, '');
    const endpoint = `${url.protocol}//${url.host}/api/${projectId}/envelope/`;
    const eventId = crypto.randomUUID().replace(/-/g, '');
    const err = error instanceof Error ? error : new Error(String(error));
    const event = {
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: 'javascript',
      level: 'error',
      environment: env.SENTRY_ENVIRONMENT ?? 'development',
      server_name: 'convex',
      tags: { runtime: 'convex', where: context.where, ...context.tags },
      exception: {
        values: [{ type: err.name, value: scrub(err.message), stacktrace: undefined }],
      },
    };
    const envelope = [
      JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString(), dsn }),
      JSON.stringify({ type: 'event' }),
      JSON.stringify(event),
    ].join('\n');
    await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-sentry-envelope' }, body: envelope });
  } catch {
    // Never let error reporting break the request it is reporting on.
  }
}
