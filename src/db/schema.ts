import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  callsign: text('callsign').notNull().default('GHOST-01'),
  selectedOperator: text('selected_operator').notNull().default('kaelen'),
  selectedSkin: text('selected_skin').notNull().default('night_ops'),
  selectedWeapon: text('selected_weapon').notNull().default('m4a1'),
  selectedWeaponSkin: text('selected_weapon_skin').notNull().default('matte_carbon'),
  selectedVehicle: text('selected_vehicle').notNull().default('raptor'),
  selectedVehicleSkin: text('selected_vehicle_skin').notNull().default('obsidian'),
  selectedMap: text('selected_map').notNull().default('tokyo'),
  totalKills: integer('total_kills').notNull().default(0),
  totalHeadshots: integer('total_headshots').notNull().default(0),
  totalWins: integer('total_wins').notNull().default(0),
  matchesPlayed: integer('matches_played').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const matchHistory = pgTable('match_history', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  mode: text('mode').notNull(),
  mapTheme: text('map_theme').notNull(),
  operatorId: text('operator_id').notNull(),
  weaponId: text('weapon_id').notNull(),
  kills: integer('kills').notNull().default(0),
  headshots: integer('headshots').notNull().default(0),
  damageDealt: integer('damage_dealt').notNull().default(0),
  outcome: text('outcome').notNull(),
  durationSec: integer('duration_sec').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  matches: many(matchHistory),
}));

export const matchHistoryRelations = relations(matchHistory, ({ one }) => ({
  player: one(users, {
    fields: [matchHistory.userId],
    references: [users.id],
  }),
}));
