/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as crons from "../crons.js";
import type * as groups from "../groups.js";
import type * as habits from "../habits.js";
import type * as heatmap from "../heatmap.js";
import type * as http from "../http.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_channel from "../lib/channel.js";
import type * as lib_commands from "../lib/commands.js";
import type * as lib_days from "../lib/days.js";
import type * as lib_groupHabits from "../lib/groupHabits.js";
import type * as lib_habitList from "../lib/habitList.js";
import type * as lib_limits from "../lib/limits.js";
import type * as lib_photonSignature from "../lib/photonSignature.js";
import type * as lib_sentry from "../lib/sentry.js";
import type * as lib_summaries from "../lib/summaries.js";
import type * as lib_timer from "../lib/timer.js";
import type * as maintenance from "../maintenance.js";
import type * as messages from "../messages.js";
import type * as photonApi from "../photonApi.js";
import type * as reminders from "../reminders.js";
import type * as timer from "../timer.js";
import type * as users from "../users.js";
import type * as workos from "../workos.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  crons: typeof crons;
  groups: typeof groups;
  habits: typeof habits;
  heatmap: typeof heatmap;
  http: typeof http;
  "lib/auth": typeof lib_auth;
  "lib/channel": typeof lib_channel;
  "lib/commands": typeof lib_commands;
  "lib/days": typeof lib_days;
  "lib/groupHabits": typeof lib_groupHabits;
  "lib/habitList": typeof lib_habitList;
  "lib/limits": typeof lib_limits;
  "lib/photonSignature": typeof lib_photonSignature;
  "lib/sentry": typeof lib_sentry;
  "lib/summaries": typeof lib_summaries;
  "lib/timer": typeof lib_timer;
  maintenance: typeof maintenance;
  messages: typeof messages;
  photonApi: typeof photonApi;
  reminders: typeof reminders;
  timer: typeof timer;
  users: typeof users;
  workos: typeof workos;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
