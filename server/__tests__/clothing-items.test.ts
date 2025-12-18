import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { appRouter } from "../routers";
import * as db from "../db";

// Mock user for testing
const mockUser = {
  id: 1,
  openId: "test-user",
  name: "Test User",
  email: "test@example.com",
  loginMethod: "test",
  role: "user" as const,
  lastSignedIn: new Date(),
  createdAt: new Date(),
  updatedAt: new Date(),
};

// Create a caller with mock context
const createCaller = () => {
  return appRouter.createCaller({
    user: mockUser,
    req: {} as any,
    res: {} as any,
  });
};

describe("Clothing Items API", () => {
  let caller: ReturnType<typeof createCaller>;
  let createdItemId: number;

  beforeAll(() => {
    caller = createCaller();
  });

  it("should create a new clothing item", async () => {
    const result = await caller.clothingItems.create({
      name: "Test Shirt",
      category: "tops",
      color: "#FFFFFF",
      imageUrl: "https://example.com/image.jpg",
      brand: "Test Brand",
    });

    expect(result).toHaveProperty("id");
    expect(typeof result.id).toBe("number");
    createdItemId = result.id;
  });

  it("should list clothing items", async () => {
    const items = await caller.clothingItems.list();

    expect(Array.isArray(items)).toBe(true);
    expect(items.length).toBeGreaterThan(0);
  });

  it("should get a clothing item by ID", async () => {
    const item = await caller.clothingItems.getById({ id: createdItemId });

    expect(item).toBeDefined();
    expect(item?.name).toBe("Test Shirt");
    expect(item?.category).toBe("tops");
    expect(item?.color).toBe("#FFFFFF");
  });

  it("should list clothing items by category", async () => {
    const items = await caller.clothingItems.listByCategory({ category: "tops" });

    expect(Array.isArray(items)).toBe(true);
    expect(items.every((item) => item.category === "tops")).toBe(true);
  });

  it("should update a clothing item", async () => {
    const result = await caller.clothingItems.update({
      id: createdItemId,
      name: "Updated Shirt",
      color: "#000000",
    });

    expect(result.success).toBe(true);

    const updatedItem = await caller.clothingItems.getById({ id: createdItemId });
    expect(updatedItem?.name).toBe("Updated Shirt");
    expect(updatedItem?.color).toBe("#000000");
  });

  it("should increment wear count", async () => {
    const beforeItem = await caller.clothingItems.getById({ id: createdItemId });
    const beforeWearCount = beforeItem?.wearCount || 0;

    const result = await caller.clothingItems.incrementWearCount({ id: createdItemId });
    expect(result.success).toBe(true);

    const afterItem = await caller.clothingItems.getById({ id: createdItemId });
    expect(afterItem?.wearCount).toBe(beforeWearCount + 1);
    expect(afterItem?.lastWornDate).toBeDefined();
  });

  it("should delete a clothing item", async () => {
    const result = await caller.clothingItems.delete({ id: createdItemId });
    expect(result.success).toBe(true);

    const deletedItem = await caller.clothingItems.getById({ id: createdItemId });
    expect(deletedItem).toBeNull();
  });
});

describe("Outfits API", () => {
  let caller: ReturnType<typeof createCaller>;
  let createdOutfitId: number;

  beforeAll(() => {
    caller = createCaller();
  });

  it("should create a new outfit", async () => {
    const result = await caller.outfits.create({
      date: new Date(),
      weather: "晴れ",
      temperature: 20,
      itemIds: [1, 2, 3],
    });

    expect(result).toHaveProperty("id");
    expect(typeof result.id).toBe("number");
    createdOutfitId = result.id;
  });

  it("should list outfits", async () => {
    const outfits = await caller.outfits.list();

    expect(Array.isArray(outfits)).toBe(true);
    expect(outfits.length).toBeGreaterThan(0);
  });

  it("should delete an outfit", async () => {
    const result = await caller.outfits.delete({ id: createdOutfitId });
    expect(result.success).toBe(true);
  });
});
