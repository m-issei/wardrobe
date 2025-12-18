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

describe("Image Upload API", () => {
  let caller: ReturnType<typeof createCaller>;

  beforeAll(() => {
    caller = createCaller();
  });

  it("should upload an image to S3", async () => {
    // Create a small test image (1x1 red pixel PNG)
    const testImageBase64 =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";

    const result = await caller.uploadImage({
      imageData: testImageBase64,
      mimeType: "image/png",
      fileName: "test-image.png",
    });

    expect(result).toHaveProperty("url");
    expect(typeof result.url).toBe("string");
    expect(result.url).toMatch(/^https?:\/\//);
  });

  it("should handle different image formats", async () => {
    const testImageBase64 =
      "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAX/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCwAA8A/9k=";

    const result = await caller.uploadImage({
      imageData: testImageBase64,
      mimeType: "image/jpeg",
      fileName: "test-image.jpg",
    });

    expect(result).toHaveProperty("url");
    expect(typeof result.url).toBe("string");
  });

  it("should generate unique file keys for different uploads", async () => {
    const testImageBase64 =
      "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==";

    const result1 = await caller.uploadImage({
      imageData: testImageBase64,
      mimeType: "image/png",
      fileName: "test1.png",
    });

    const result2 = await caller.uploadImage({
      imageData: testImageBase64,
      mimeType: "image/png",
      fileName: "test2.png",
    });

    expect(result1.url).not.toBe(result2.url);
  });
});
