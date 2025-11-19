import type { Context } from "telegraf";

import type { SessionData } from "./session";

export interface AppContext extends Context {
  session: SessionData;
}

