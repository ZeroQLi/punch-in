import { cronJobs } from 'convex/server';
import { internal } from './_generated/api';

const crons = cronJobs();

// Clear old webhook dedupe rows, removal markers and expired link codes.
crons.daily('daily cleanup', { hourUTC: 2 }, internal.maintenance.cleanup);

// Sunday-evening recap texts, at 19:00 in each person's own timezone.
crons.hourly('weekly recap', { minuteUTC: 7 }, internal.reminders.weeklyRecaps);

export default crons;
