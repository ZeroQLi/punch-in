import { httpRouter } from 'convex/server';
import { internal } from './_generated/api';
import { env, httpAction } from './_generated/server';
import { verifyWebhook } from './lib/photonSignature';
import { reportError } from './lib/sentry';

const http = httpRouter();

/**
 * Photon (Beta) delivers each incoming text here as a Standard Webhooks
 * event. Check the signature on the exact raw body first; then hand the
 * command to a mutation, which dedupes, rate-limits and queues at most one
 * reply. Message text is never logged or stored.
 */
http.route({
  path: '/photon/webhook',
  method: 'POST',
  handler: httpAction(async (ctx, request) => {
    const secret = env.PHOTON_WEBHOOK_SECRET;
    // 503 makes Photon retry later rather than drop the message.
    if (!secret) return new Response('Not configured', { status: 503 });

    const rawBody = await request.text();
    let check: Awaited<ReturnType<typeof verifyWebhook>>;
    try {
      check = await verifyWebhook({
        secret,
        id: request.headers.get('webhook-id'),
        timestamp: request.headers.get('webhook-timestamp'),
        signature: request.headers.get('webhook-signature'),
        rawBody,
        nowSeconds: Math.floor(Date.now() / 1000),
      });
    } catch (error) {
      // A malformed signing secret: report it, and let Photon retry once it's fixed.
      await reportError(error, { where: 'http.photonWebhook.secret' });
      return new Response('Misconfigured', { status: 503 });
    }
    // Photon's docs: answer a failed verification with 400 and do nothing.
    if (check !== 'ok') return new Response('Invalid webhook', { status: 400 });

    try {
      const event = JSON.parse(rawBody);
      if (event?.type !== 'message.received') return new Response(null, { status: 204 });
      const m = event.data?.object ?? {};

      // Only a person texting our agent in a one-to-one chat.
      if (m.sentBy?.kind !== 'human' || m.receivedBy?.kind !== 'agent') return new Response(null, { status: 204 });
      if (m.space?.kind && m.space.kind !== 'direct') return new Response(null, { status: 204 });
      if (m.content?.type !== 'text' || typeof m.content.text !== 'string') return new Response(null, { status: 204 });

      const fields = { id: m.id, sender: m.sentBy?.handle, spaceId: m.space?.id, agentId: m.receivedBy?.id };
      if (Object.values(fields).some((f) => typeof f !== 'string')) return new Response(null, { status: 204 });

      await ctx.runMutation(internal.messages.handleInbound, {
        photonMessageId: fields.id,
        sender: fields.sender,
        spaceId: fields.spaceId,
        agentId: fields.agentId,
        text: m.content.text.slice(0, 200),
      });
      return new Response(null, { status: 204 });
    } catch (error) {
      await reportError(error, { where: 'http.photonWebhook' });
      // 503 asks Photon to retry; the message-id dedupe keeps that safe.
      return new Response('Error', { status: 503 });
    }
  }),
});

export default http;
