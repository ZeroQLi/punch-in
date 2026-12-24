/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as groups from "../groups.js";
import type * as habits from "../habits.js";
import type * as heatmap from "../heatmap.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_days from "../lib/days.js";
import type * as lib_groupHabits from "../lib/groupHabits.js";
import type * as lib_timer from "../lib/timer.js";
import type * as timer from "../timer.js";
import type * as users from "../users.js";
import type * as workos from "../workos.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  groups: typeof groups;
  habits: typeof habits;
  heatmap: typeof heatmap;
  "lib/auth": typeof lib_auth;
  "lib/days": typeof lib_days;
  "lib/groupHabits": typeof lib_groupHabits;
  "lib/timer": typeof lib_timer;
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

export declare const components: {};
