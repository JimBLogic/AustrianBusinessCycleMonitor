import { index, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const macroSnapshots = sqliteTable("macro_snapshots", {
  id: text("id").primaryKey(),
  requestedAt: text("requested_at").notNull(),
  refreshMode: text("refresh_mode").notNull(),
  regime: text("regime").notNull(),
  scoresJson: text("scores_json").notNull(),
  metricsJson: text("metrics_json").notNull(),
  provenanceJson: text("provenance_json").notNull(),
  createdAt: text("created_at").notNull(),
}, (table) => [
  index("macro_snapshots_requested_at_idx").on(table.requestedAt),
]);

// Operational evidence is separate from economic editions: no-change checks
// must not alter observation dates or manufacture a historical snapshot.
export const macroRefreshControl = sqliteTable("macro_refresh_control", {
  id: text("id").primaryKey(),
  owner: text("owner"),
  expiresAt: text("expires_at").notNull(),
  nextAllowedAt: text("next_allowed_at").notNull(),
});
export const macroRefreshAttempts = sqliteTable("macro_refresh_attempts", {
  id: text("id").primaryKey(),
  startedAt: text("started_at").notNull(),
  finishedAt: text("finished_at"),
  outcome: text("outcome").notNull(),
  mode: text("mode").notNull(),
  snapshotAt: text("snapshot_at"),
  providerCheckedAt: text("provider_checked_at"),
  errorCode: text("error_code"),
}, table => [index("macro_refresh_attempts_started_at_idx").on(table.startedAt)]);
