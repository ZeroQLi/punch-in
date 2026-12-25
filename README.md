# punchcard

**A time clock for your habits.** Hit "Punch in" when you start practising, "Punch out" when you stop, and every day's time gets punched into that month's card.

![The punchcard landing page: a big "Punch in." headline above twelve monthly punch cards filled with made-up practice time](docs/landing.png)

<sub>The cards in the screenshot are demo data. Nobody real practised that piano.</sub>

**Live:** https://punchin.zeroql.dev

**Try it without signing in:** https://punchin.zeroql.dev/demo

---

## The short version

- **Punch in, punch out.** You don't type in times afterwards and guess. The clock records them.
- **A card for every month.** One slot per day with the date on it. The more time you put in, the darker the slot. Tap any month to open it.
- **Forgot to stop?** The clock stops itself after 12 hours, so one bad night doesn't wreck your card.
- **Text it in.** Link your phone once in Settings, then WhatsApp or iMessage "start piano", "stop", "week" (this week's total) or "create guitar" (a new habit). No app needed.
- **It texts you back.** While you're punched in, a check-in every 30 minutes ("1 h on Piano so far. Maya is on the clock too."), and a recap of your week on Sunday evening. Text "mute" to pause them.
- **Bring your friends.** Make a group, invite people by email, and see who's on the clock *right now*. When a friend punches in, their card jumps to "Punched in" on your screen with no refresh.
- **Fix a punch.** Forgot to punch out? Trim the punch back to when you actually stopped, or delete it.
- **Group goals.** Give your group a weekly target and watch the strip fill as everyone logs time.
- **Piano, reading, gym, coding, whatever.** Up to 24 habits, each with its own card.

![Text commands: start, stop, status, week and create, next to a real iMessage thread with punchcard (the shared number is hidden)](docs/text-commands.png)

## Built for Build Break

punchcard is my entry for **[Build Break](https://buildbreak.sh)**, a weekly build challenge where you ship a new app in a week using its partner tools. This is week 2 (Dec 21 to 27, 2026).

Here's what each partner actually does in the app:

| Partner | Its job in punchcard | Where to look |
| --- | --- | --- |
| **Convex** | The whole backend: database, punch in/out, the 12-hour auto-stop, and the live group board that updates without refreshing | [`convex/timer.ts`](convex/timer.ts), [`convex/groups.ts`](convex/groups.ts), [`convex/schema.ts`](convex/schema.ts) |
| **WorkOS** | Sign-in, and every friend group is a WorkOS Organization: invites go out as WorkOS emails and owner/member roles come from WorkOS | [`convex/workos.ts`](convex/workos.ts), [`convex/auth.config.ts`](convex/auth.config.ts) |
| **Photon** | Punch in by WhatsApp or iMessage: text "start piano", "stop", "week" or "create guitar" to your own punchcard number, and your card (and your group's board) updates live. punchcard texts back too: 30-minute check-ins while you're punched in and a Sunday recap | [`convex/http.ts`](convex/http.ts), [`convex/messages.ts`](convex/messages.ts), [`convex/reminders.ts`](convex/reminders.ts), [`convex/photonApi.ts`](convex/photonApi.ts) |
| **Sentry** | Catches errors in the browser and on the server, with session replays that hide all text, and phone numbers scrubbed before anything is sent | [`instrumentation-client.ts`](instrumentation-client.ts), [`lib/sentry-scrub.ts`](lib/sentry-scrub.ts) |

The day-by-day build log is in [`hackathon.md`](hackathon.md).

## How it works

1. **Add a habit.** Give it a name like "Piano".
2. **Punch in.** A live timer starts, and an `IN 18:05` stamp shows when you started.
3. **Punch out.** Your time is saved, split by day if you went past midnight, and today's slot on this month's card fills in.
4. **Check the rack.** In a group, everyone's card sits in "Punched in" or "Off the clock", with their month so far underneath.

![The demo: a Reading punch clock and December's card on the left, a made-up reading club's weekly goal and who's punched in on the right](docs/demo.png)

## Run it yourself

You need [Node.js](https://nodejs.org) and [pnpm](https://pnpm.io). Everything below runs on your own computer, on free tiers.

```bash
pnpm install
cp .env.local.example .env.local
```

1. **WorkOS** (free): create an account, then copy your Client ID and API key into `.env.local`. Make up a cookie password of at least 32 characters. In the WorkOS dashboard, add `http://localhost:3000/callback` as a redirect URI, and add `{ "aud": "<your client id>" }` to the JWT template (Authentication → Features).
2. **Start it:**
   ```bash
   pnpm dev
   ```
   This starts Convex on your machine (you don't need a Convex account for this) and the app at http://localhost:3000.
3. **Give Convex your WorkOS keys** (once, in a second terminal):
   ```bash
   pnpm exec convex env set WORKOS_CLIENT_ID <your client id>
   pnpm exec convex env set WORKOS_API_KEY <your api key>
   ```
4. **Sentry** (optional, free): put your DSN in `NEXT_PUBLIC_SENTRY_DSN`. Leave it empty and Sentry stays off.
5. **Photon** (optional, free plan): add `PHOTON_PROJECT_ID` and `PHOTON_API_KEY`, set them on Convex too, register a webhook to `https://<your-deployment>.convex.site/photon/webhook`, and set its `whsec_` secret as `PHOTON_WEBHOOK_SECRET`. Replies, check-ins and recaps only go out when `PHOTON_SENDING_ENABLED` is `true`.

Other commands: `pnpm test`, `pnpm lint`, `pnpm typecheck`.

## What it can't do yet

- **One timer at a time.** Punching in to a new habit punches you out of the old one.
- **Groups max out at 50 people**, and only the owner can invite or remove people.

## Privacy

- Your groupmates see your first name, your habit names, and your time. They never see your email address.
- Error reports hide every bit of text on screen and scrub anything that looks like a phone number.
- If you link a phone, the number is stored so texts can find your account. The text of your messages is never stored.
- The demo on the landing page is made up. Please don't put real students' or other people's details into the app while testing.

## Made with

Next.js, React, Tailwind, [shadcn/ui](https://ui.shadcn.com) (restyled to my own design system), Convex, WorkOS and Sentry. MIT licensed, see [`LICENSE`](LICENSE).
