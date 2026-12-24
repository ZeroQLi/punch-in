import { cronJobs } from 'convex/server';
import { internal } from './_generated/api';

const crons = cronJobs();

// Clear old webhook dedupe rows, removal markers and expired link codes.
crons.daily('daily cleanup', { hourUTC: 2 }, internal.maintenance.cleanup);

export default crons;
