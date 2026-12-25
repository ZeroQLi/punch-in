# Hackathon log

- **Project:** punchcard
- **Event:** Build Break
- **What it does:** A time clock for habits: punch in and out on the web, by WhatsApp or by iMessage, each month fills its own punch card, and friend groups see who is punched in live.
- **Live app:** https://punchin.zeroql.dev
- **Repo:** https://github.com/ZeroQLi/punch-in
- **Frontend:** Vercel
- **Convex deployment:** https://benevolent-robin-534.convex.cloud
- **Components:** @convex-dev/rate-limiter
- **Partner stack:** convex, workos, photon, sentry
- **Convex features:** schema, tables, indexes, queries, mutations, actions, HTTP actions, scheduled functions, crons, realtime queries
- **Auth:** WorkOS
- **AI models:** none
- **Started:** 2026-12-22T14:43:41Z
- **Last updated:** 2026-12-25T13:34:16Z

## Partner evidence

- **Convex:** schema, punch in/out mutations, a scheduled 12-hour auto-stop, and the live group board query (`convex/schema.ts`, `convex/timer.ts`, `convex/lib/timer.ts`, `convex/groups.ts`)
- **WorkOS:** AuthKit sign-in verified by Convex; groups are WorkOS Organizations with email invitations and owner/member roles through the Node SDK (`convex/auth.config.ts`, `convex/workos.ts`, `proxy.ts`)
- **Photon:** WhatsApp and iMessage text commands: a signed webhook runs punch in/out, and replies go back through the Photon API; each person gets a shared number assigned to their phone. punchcard also texts first: 30-minute check-ins while punched in and a Sunday recap (`convex/http.ts`, `convex/messages.ts`, `convex/reminders.ts`, `convex/photonApi.ts`)
- **Sentry:** browser and server error capture, tracing, and masked session replay, plus backend errors from Convex actions and the webhook, with phone numbers scrubbed; on in production (`instrumentation-client.ts`, `sentry.server.config.ts`, `lib/sentry-scrub.ts`, `convex/lib/sentry.ts`)

## Log

### 2026-12-22
Started the app from the Convex Next.js + WorkOS AuthKit template with pnpm.
Sign-in, sign-up, and callback routes run through AuthKit, and Convex checks
WorkOS tokens. A starter `numbers` table has a realtime query, mutation, and
action (`convex/schema.ts`, `convex/myFunctions.ts`, `convex/auth.config.ts`,
`app/`). No Git repo yet, so this date comes from file modification times.

### 2026-12-23 - a69c024
Replaced the template with punchcard. Habits get a punch in/out clock; one timer
runs per user and a scheduled job stops it after 12 hours. Each stop splits time
by local day, and every month gets its own punch card, newest first
(`convex/timer.ts`, `convex/lib/days.ts`, `components/MonthCard.tsx`). Friend groups
are WorkOS Organizations: owners invite by email, roles come from WorkOS, and the
card-rack board updates live as people punch in (`convex/workos.ts`,
`convex/groups.ts`, `app/groups/`). Added Sentry, a shadcn/ui interface styled to the
Quiet Manuals design system, and a new README. Runs on a local Convex backend only.

### 2026-12-24 - c3d269c
Every group member now gets a habit named after the group as soon as they create
or join it, so they can punch in straight away. The board only counts time on that
habit: you show as punched in only while it runs, and your card on the board shows
only its time. Members can punch in and out from their own card on the board
(`convex/lib/groupHabits.ts`, `convex/groups.ts`, `app/groups/[id]/page.tsx`). Softened
the empty-state hatch and moved its text onto a solid panel.

### 2026-12-24 - 2704ca5
punchcard is now an installable web app: a manifest that opens straight onto your
card, a home-screen icon set built from the wordmark's monogram, theme colours for
light and dark, and full-screen mode on iPhone (`app/manifest.ts`, `app/layout.tsx`,
`public/icons/`). On phones the top links become a bottom tab bar within thumb
reach, with room left for the iPhone notch and home bar (`components/AppHeader.tsx`).

### 2026-12-24 - e435815
Punch in by text. Settings gives each person a Photon iMessage number for their own
phone and a one-time LINK code to text from it. Then "start piano", "stop" and
"status" run the same punch logic as the app, so group boards update live. The
Convex webhook checks Photon's Standard Webhooks signature, ignores repeats, and caps
texts per number and replies per day with the rate-limiter component; replies go out
through Photon's REST API (`convex/http.ts`, `convex/messages.ts`, `convex/photonApi.ts`,
`app/settings/page.tsx`). Message text is never stored. Backend errors now reach
Sentry too (`convex/lib/sentry.ts`). Moved the backend to a Convex cloud dev deployment.

### 2026-12-24 - b4bef9b
Live at https://punch-in-theta.vercel.app. Vercel builds the site and runs
`npx convex deploy`, which pushes the backend to the Convex production deployment and
sets the WorkOS redirect, CORS origin and homepage for the live address. The Photon
webhook now points at production. Dev and production share one WorkOS environment,
so dev no longer overwrites the homepage URL (`convex.json`).

### 2026-12-24 - 75ccd3c
Review and polish pass. A WorkOS membership sync that was already running can no
longer undo a removal or wipe a new group's owner, and syncs run at most every two
minutes (`convex/groups.ts`, `convex/workos.ts`, `convex/users.ts`). Strangers texting the
Photon number can't block linking for others, unused shared numbers are freed, and a
daily cron clears old webhook rows and expired codes (`convex/messages.ts`,
`convex/photonApi.ts`, `convex/crons.ts`). On screen: today rolls over at midnight, no
empty-state flashes while an account loads, busy states and confirms on group owner
tools, and better keyboard, screen-reader and dark-mode contrast support.

### 2026-12-24 - df387b5
Three features. A public demo at `/demo` needs no sign-in: punch in to Reading in the
browser and a made-up reading club board updates around you (`components/DemoApp.tsx`).
Finished punches can be trimmed or deleted, and the daily totals follow
(`convex/timer.ts`, `components/PunchRow.tsx`). Groups get a shared weekly goal, shown
as a strip of punch slots on the board (`convex/groups.ts`, `components/WeeklyGoal.tsx`).

### 2026-12-24 - 6b81a1c
Moved to its own address, https://punchin.zeroql.dev (a CNAME to Vercel; the old
vercel.app address still works). The WorkOS sign-in redirect follows the new domain.
The landing page now puts "Start your card" and "Try the demo" in the top bar, with a
note pointing at the no-sign-in demo (`app/page.tsx`).

### 2026-12-24 - 42b25af
Text commands now work over WhatsApp as well as iMessage. Photon's shared iMessage
numbers only answer blue-bubble iMessages, which tripped up a first test from outside
the US, so Settings now offers WhatsApp first: you get a shared WhatsApp number and a
link that opens WhatsApp with the code typed in. Both channels go through the same
signed webhook and reply API, and unlinking frees the right shared number
(`convex/photonApi.ts`, `convex/messages.ts`, `app/settings/page.tsx`). Numbers typed
with a leading 00 are accepted too.

### 2026-12-24 - cac4f2e
Two new text commands: "create guitar" adds a habit without opening the app (an
archived habit of the same name comes back with its history), and "week" replies with
this week's total, split by habit (`convex/lib/commands.ts`, `convex/messages.ts`,
`convex/lib/habitList.ts`). While a timer runs, the tab title shows the elapsed time
and the installed app's icon shows a minutes badge (`lib/use-live-title.ts`). Month
cards hatch the days before you joined, so older months read as "Before you joined"
instead of zero (`components/MonthCard.tsx`).

### 2026-12-24 - 8e17d62
Turned on Sentry in production: the browser and the Convex backend now report to the
same project. The landing page gained a "Use the app, or just text" section listing the
text commands beside an example iMessage thread, using the app's real replies
(`app/page.tsx`). Fresh README screenshots of the landing page, the demo and the text
section (`docs/`).

### 2026-12-24 - 72db48a
The landing page now shows every main feature without signing in: a "Bring your
friends" section with a made-up group board (live list, weekly goal strip, shared
habit, email invites), a closing "Start your card" strip, and a footer
(`app/page.tsx`).

### 2026-12-24 - 3828b72
The text section on the landing page now shows a real iMessage thread with punchcard
(start, status and week, with the replies the app sent) instead of a drawn example.
The shared number in the screenshot is covered (`public/text-thread.webp`).

### 2026-12-24 - 5588d70
Tightened the top of the landing page so the headline, a feature summary and the
month cards fit in one screen. Four short lines under the headline name what the app
does: work on your own, work with friends, work by text, and the 12-hour auto-stop
(`app/page.tsx`).

### 2026-12-24
Added a header image in the site's dark colours and made it the link preview, so
sharing the app on WhatsApp, iMessage or X shows the punch card and a "start piano"
text (`app/opengraph-image.png`, `app/twitter-image.png`, `app/layout.tsx`). The
LICENSE now names the author.

### 2026-12-25
punchcard now texts you, not just back. While you are punched in, a check-in arrives
every 30 minutes with your time so far, today's total and which groupmates are on the
clock too. On Sunday at 19:00 in your own timezone, a recap lists your week and each
group's total, goal and leader. Each check-in schedules the next; punching out cancels
it, and an hourly cron finds whose Sunday evening it is. "mute" and a Settings switch
turn both off, with their own daily caps (`convex/reminders.ts`, `convex/lib/timer.ts`,
`convex/crons.ts`, `app/settings/page.tsx`). Tested end to end with convex-test
(`tests/reminders.test.ts`).
