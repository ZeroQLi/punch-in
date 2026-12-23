import { ConvexError } from 'convex/values';

/** The plain sentence a Convex mutation threw, or a calm fallback. */
export function errorMessage(error: unknown): string {
  if (error instanceof ConvexError && typeof error.data === 'string') return error.data;
  return 'That did not go through. Check your connection and try again.';
}
