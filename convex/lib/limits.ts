import { HOUR, RateLimiter } from '@convex-dev/rate-limiter';
import { components } from '../_generated/api';

// Every rate limit in one place. They keep Photon use (free, but with 25
// shared numbers and our own reply budget) and WorkOS calls bounded.

const DAY = 24 * HOUR;
export const DAILY_REPLY_CAP = 50;

export const rateLimiter = new RateLimiter(components.rateLimiter, {
  // Each linked number: 10 texts an hour, then silence.
  perSender: { kind: 'token bucket', rate: 10, period: HOUR, capacity: 10 },
  // Unlinked numbers: a few tries each per day, and one shared daily ceiling.
  unknownPerSender: { kind: 'fixed window', rate: 5, period: DAY },
  unknownSenders: { kind: 'fixed window', rate: 100, period: DAY },
  // An unlinked number is told how to link at most once a day.
  unknownExplain: { kind: 'fixed window', rate: 1, period: DAY },
  // Every outgoing reply, across everyone.
  repliesPerDay: { kind: 'fixed window', rate: DAILY_REPLY_CAP, period: DAY },
  // Check-in and recap texts: per person (a 12-hour punch is 24 check-ins),
  // and across everyone, separate from replies so they never starve them.
  checkInsPerUser: { kind: 'fixed window', rate: 30, period: DAY },
  checkInsPerDay: { kind: 'fixed window', rate: 500, period: DAY },
  // Asking Photon for a number: each one can use a shared assignment.
  linkRequests: { kind: 'token bucket', rate: 5, period: HOUR, capacity: 5 },
});
