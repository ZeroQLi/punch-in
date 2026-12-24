import { v } from 'convex/values';

/** Photon channels punchcard links phones on. */
export const channel = v.union(v.literal('imessage'), v.literal('whatsapp'));
export type Channel = 'imessage' | 'whatsapp';
