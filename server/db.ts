import { eq, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  clothingItems,
  outfits,
  ClothingItem,
  InsertClothingItem,
  Outfit,
  InsertOutfit,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// ==================== Clothing Items ====================

/**
 * Get all clothing items for a user
 */
export async function getUserClothingItems(userId: number): Promise<ClothingItem[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(clothingItems).where(eq(clothingItems.userId, userId)).orderBy(desc(clothingItems.createdAt));
}

/**
 * Get a single clothing item by ID
 */
export async function getClothingItemById(id: number, userId: number): Promise<ClothingItem | null> {
  const db = await getDb();
  if (!db) return null;

  const results = await db
    .select()
    .from(clothingItems)
    .where(and(eq(clothingItems.id, id), eq(clothingItems.userId, userId)))
    .limit(1);

  return results[0] || null;
}

/**
 * Get clothing items by category
 */
export async function getClothingItemsByCategory(
  userId: number,
  category: "tops" | "bottoms" | "outerwear" | "shoes" | "accessories"
): Promise<ClothingItem[]> {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(clothingItems)
    .where(and(eq(clothingItems.userId, userId), eq(clothingItems.category, category)))
    .orderBy(desc(clothingItems.createdAt));
}

/**
 * Create a new clothing item
 */
export async function createClothingItem(data: InsertClothingItem): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(clothingItems).values(data);
  return result[0].insertId;
}

/**
 * Update a clothing item
 */
export async function updateClothingItem(
  id: number,
  userId: number,
  data: Partial<Omit<InsertClothingItem, 'userId'>>
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(clothingItems)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(clothingItems.id, id), eq(clothingItems.userId, userId)));
}

/**
 * Delete a clothing item
 */
export async function deleteClothingItem(id: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(clothingItems).where(and(eq(clothingItems.id, id), eq(clothingItems.userId, userId)));
}

/**
 * Increment wear count for a clothing item
 */
export async function incrementWearCount(id: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const item = await getClothingItemById(id, userId);
  if (!item) return;

  await db
    .update(clothingItems)
    .set({
      wearCount: item.wearCount + 1,
      lastWornDate: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(clothingItems.id, id), eq(clothingItems.userId, userId)));
}

// ==================== Outfits ====================

/**
 * Get all outfits for a user
 */
export async function getUserOutfits(userId: number): Promise<Outfit[]> {
  const db = await getDb();
  if (!db) return [];

  return db.select().from(outfits).where(eq(outfits.userId, userId)).orderBy(desc(outfits.date));
}

/**
 * Get outfit for a specific date
 */
export async function getOutfitByDate(userId: number, date: Date): Promise<Outfit | null> {
  const db = await getDb();
  if (!db) return null;

  const results = await db
    .select()
    .from(outfits)
    .where(and(eq(outfits.userId, userId), eq(outfits.date, date)))
    .limit(1);

  return results[0] || null;
}

/**
 * Create a new outfit
 */
export async function createOutfit(data: InsertOutfit): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(outfits).values(data);
  return result[0].insertId;
}

/**
 * Delete an outfit
 */
export async function deleteOutfit(id: number, userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.delete(outfits).where(and(eq(outfits.id, id), eq(outfits.userId, userId)));
}
