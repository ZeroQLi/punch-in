import { handleAuth } from '@workos-inc/authkit-nextjs';

// After sign-in (or accepting a group invite) go straight to your card.
export const GET = handleAuth({ returnPathname: '/app' });
