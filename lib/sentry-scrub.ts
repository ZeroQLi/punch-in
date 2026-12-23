import type { ErrorEvent } from '@sentry/nextjs';

// Phone numbers must never reach Sentry. Replace anything that looks like one.
const PHONE = /\+?\d[\d\s().-]{6,}\d/g;

function scrub(text: string | undefined): string | undefined {
  return text?.replace(PHONE, '[phone]');
}

export function scrubEvent(event: ErrorEvent): ErrorEvent {
  event.message = scrub(event.message);
  for (const ex of event.exception?.values ?? []) ex.value = scrub(ex.value);
  for (const crumb of event.breadcrumbs ?? []) crumb.message = scrub(crumb.message);
  if (event.user) event.user = { id: event.user.id };
  return event;
}
