import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import * as db from "./db";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Image upload route
  uploadImage: protectedProcedure
    .input(
      z.object({
        imageData: z.string(), // Base64 encoded image
        mimeType: z.string(),
        fileName: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { storagePut } = await import("./storage");
      
      // Decode base64 image
      const base64Data = input.imageData.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");
      
      // Generate unique file key
      const timestamp = Date.now();
      const randomSuffix = Math.random().toString(36).substring(2, 8);
      const fileKey = `clothing-items/${ctx.user.id}/${timestamp}-${randomSuffix}-${input.fileName}`;
      
      // Upload to S3
      const { url } = await storagePut(fileKey, buffer, input.mimeType);
      
      return { url };
    }),

  // Clothing Items routes
  clothingItems: router({
    // Get all clothing items for the current user
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserClothingItems(ctx.user.id);
    }),

    // Get clothing items by category
    listByCategory: protectedProcedure
      .input(
        z.object({
          category: z.enum(["tops", "bottoms", "outerwear", "shoes", "accessories"]),
        })
      )
      .query(async ({ ctx, input }) => {
        return db.getClothingItemsByCategory(ctx.user.id, input.category);
      }),

    // Get a single clothing item by ID
    getById: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ ctx, input }) => {
        return db.getClothingItemById(input.id, ctx.user.id);
      }),

    // Create a new clothing item
    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1).max(255),
          category: z.enum(["tops", "bottoms", "outerwear", "shoes", "accessories"]),
          color: z.string().min(1).max(50),
          imageUrl: z.string().url(),
          brand: z.string().max(255).optional(),
          purchaseDate: z.date().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const id = await db.createClothingItem({
          userId: ctx.user.id,
          name: input.name,
          category: input.category,
          color: input.color,
          imageUrl: input.imageUrl,
          brand: input.brand,
          purchaseDate: input.purchaseDate,
        });
        return { id };
      }),

    // Update a clothing item
    update: protectedProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().min(1).max(255).optional(),
          category: z.enum(["tops", "bottoms", "outerwear", "shoes", "accessories"]).optional(),
          color: z.string().min(1).max(50).optional(),
          imageUrl: z.string().url().optional(),
          brand: z.string().max(255).optional(),
          purchaseDate: z.date().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        await db.updateClothingItem(id, ctx.user.id, data);
        return { success: true };
      }),

    // Delete a clothing item
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteClothingItem(input.id, ctx.user.id);
        return { success: true };
      }),

    // Increment wear count
    incrementWearCount: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.incrementWearCount(input.id, ctx.user.id);
        return { success: true };
      }),
  }),

  // Outfits routes
  outfits: router({
    // Get all outfits for the current user
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getUserOutfits(ctx.user.id);
    }),

    // Get outfit for a specific date
    getByDate: protectedProcedure
      .input(z.object({ date: z.date() }))
      .query(async ({ ctx, input }) => {
        return db.getOutfitByDate(ctx.user.id, input.date);
      }),

    // Create a new outfit
    create: protectedProcedure
      .input(
        z.object({
          date: z.date(),
          weather: z.string().max(50).optional(),
          temperature: z.number().optional(),
          itemIds: z.array(z.number()),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const id = await db.createOutfit({
          userId: ctx.user.id,
          date: input.date,
          weather: input.weather,
          temperature: input.temperature,
          itemIds: JSON.stringify(input.itemIds),
        });
        return { id };
      }),

    // Delete an outfit
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteOutfit(input.id, ctx.user.id);
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
