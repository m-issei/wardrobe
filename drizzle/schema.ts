import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Clothing items table - stores user's wardrobe items
 */
export const clothingItems = mysqlTable("clothing_items", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  name: varchar("name", { length: 255 }),
  category: mysqlEnum("category", [
    "tops",
    "bottoms",
    "outerwear",
    "shoes",
    "accessories",
  ]).notNull(),
  color: varchar("color", { length: 50 }).notNull(),
  imageUrl: text("imageUrl").notNull(),
  brand: varchar("brand", { length: 255 }),
  purchaseDate: timestamp("purchaseDate"),
  lastWornDate: timestamp("lastWornDate"),
  wearCount: int("wearCount").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

/**
 * Outfits table - stores daily outfit recommendations
 */
export const outfits = mysqlTable("outfits", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  date: timestamp("date").notNull(),
  weather: varchar("weather", { length: 50 }),
  temperature: int("temperature"),
  // Store clothing item IDs as JSON array
  itemIds: text("itemIds").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ClothingItem = typeof clothingItems.$inferSelect;
export type InsertClothingItem = typeof clothingItems.$inferInsert;

export type Outfit = typeof outfits.$inferSelect;
export type InsertOutfit = typeof outfits.$inferInsert;
