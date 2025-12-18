import { describe, it, expect, beforeAll } from "vitest";
import { appRouter } from "../routers";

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

describe("Clothing Item Edit API", () => {
  let caller: ReturnType<typeof createCaller>;
  let createdItemId: number;

  beforeAll(async () => {
    caller = createCaller();

    // Create a test item first
    const createResult = await caller.clothingItems.create({
      name: "Original Name",
      category: "tops",
      color: "#000000",
      imageUrl: "https://via.placeholder.com/300",
      brand: "Original Brand",
    });
    createdItemId = createResult.id;
  });

  it("should update clothing item name", async () => {
    const result = await caller.clothingItems.update({
      id: createdItemId,
      name: "Updated Name",
      category: "tops",
      color: "#000000",
      imageUrl: "https://via.placeholder.com/300",
    });

    expect(result).toHaveProperty("success", true);

    // Verify the update
    const updated = await caller.clothingItems.getById({ id: createdItemId });
    expect(updated?.name).toBe("Updated Name");
  });

  it("should update clothing item category", async () => {
    const result = await caller.clothingItems.update({
      id: createdItemId,
      name: "Updated Name",
      category: "bottoms",
      color: "#000000",
      imageUrl: "https://via.placeholder.com/300",
    });

    expect(result).toHaveProperty("success", true);

    // Verify the update
    const updated = await caller.clothingItems.getById({ id: createdItemId });
    expect(updated?.category).toBe("bottoms");
  });

  it("should update clothing item color", async () => {
    const result = await caller.clothingItems.update({
      id: createdItemId,
      name: "Updated Name",
      category: "bottoms",
      color: "#FF0000",
      imageUrl: "https://via.placeholder.com/300",
    });

    expect(result).toHaveProperty("success", true);

    // Verify the update
    const updated = await caller.clothingItems.getById({ id: createdItemId });
    expect(updated?.color).toBe("#FF0000");
  });

  it("should update clothing item brand", async () => {
    const result = await caller.clothingItems.update({
      id: createdItemId,
      name: "Updated Name",
      category: "bottoms",
      color: "#FF0000",
      imageUrl: "https://via.placeholder.com/300",
      brand: "Updated Brand",
    });

    expect(result).toHaveProperty("success", true);

    // Verify the update
    const updated = await caller.clothingItems.getById({ id: createdItemId });
    expect(updated?.brand).toBe("Updated Brand");
  });

  it("should update image URL", async () => {
    const newImageUrl = "https://via.placeholder.com/400";
    const result = await caller.clothingItems.update({
      id: createdItemId,
      name: "Updated Name",
      category: "bottoms",
      color: "#FF0000",
      imageUrl: newImageUrl,
    });

    expect(result).toHaveProperty("success", true);

    // Verify the update
    const updated = await caller.clothingItems.getById({ id: createdItemId });
    expect(updated?.imageUrl).toBe(newImageUrl);
  });

  it("should update multiple fields at once", async () => {
    const result = await caller.clothingItems.update({
      id: createdItemId,
      name: "Final Name",
      category: "shoes",
      color: "#00FF00",
      imageUrl: "https://via.placeholder.com/500",
      brand: "Final Brand",
    });

    expect(result).toHaveProperty("success", true);

    // Verify all fields are updated
    const updated = await caller.clothingItems.getById({ id: createdItemId });
    expect(updated?.name).toBe("Final Name");
    expect(updated?.category).toBe("shoes");
    expect(updated?.color).toBe("#00FF00");
    expect(updated?.imageUrl).toBe("https://via.placeholder.com/500");
    expect(updated?.brand).toBe("Final Brand");
  });
});
