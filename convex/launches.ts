import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { requireFounder, ensureFounderForMutation } from "./auth";

export const submit = mutation({
  args: {
    name: v.string(),
    tagline: v.string(),
    description: v.string(),
    logoUrl: v.optional(v.string()),
    websiteUrl: v.optional(v.string()),
    pricingModel: v.optional(
      v.union(
        v.literal("free"),
        v.literal("freemium"),
        v.literal("paid"),
        v.literal("open_source")
      )
    ),
    categoryId: v.optional(v.id("categories")),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const founder = await ensureFounderForMutation(ctx);

    const slug =
      args.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") +
      "-" +
      Math.random().toString(36).slice(2, 6);

    const launchId = await ctx.db.insert("launches", {
      founderId: founder._id,
      name: args.name,
      tagline: args.tagline,
      description: args.description,
      logoUrl: args.logoUrl,
      websiteUrl: args.websiteUrl,
      pricingModel: args.pricingModel,
      categoryId: args.categoryId,
      tags: args.tags,
      status: "draft",
      slug,
      upvoteCount: 0,
      createdAt: Date.now(),
    });

    return launchId;
  },
});

export const getBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const launch = await ctx.db
      .query("launches")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .first();

    if (!launch) return null;

    if (launch.status === "live") {
      const founder = await ctx.db.get(launch.founderId);
      return {
        ...launch,
        founder: founder
          ? {
              name: founder.name,
              username: founder.username,
              avatarUrl: founder.avatarUrl,
            }
          : null,
      };
    }

    return { ...launch, founder: null };
  },
});

export const listToday = query({
  args: {},
  handler: async (ctx) => {
    const launches = await ctx.db
      .query("launches")
      .withIndex("by_status", (q) => q.eq("status", "live"))
      .order("desc")
      .take(50);

    // Sort by upvoteCount descending
    const sorted = launches.sort((a, b) => b.upvoteCount - a.upvoteCount);

    const results = await Promise.all(
      sorted.map(async (launch) => {
        const founder = await ctx.db.get(launch.founderId);
        return {
          ...launch,
          founder: founder
            ? {
                name: founder.name,
                avatarUrl: founder.avatarUrl,
              }
            : null,
        };
      })
    );

    return results;
  },
});

export const listByFounder = query({
  args: {},
  handler: async (ctx) => {
    const founder = await requireFounder(ctx);
    const launches = await ctx.db
      .query("launches")
      .withIndex("by_founder", (q) => q.eq("founderId", founder._id))
      .order("desc")
      .collect();

    return launches;
  },
});

export const update = mutation({
  args: {
    launchId: v.id("launches"),
    name: v.optional(v.string()),
    tagline: v.optional(v.string()),
    description: v.optional(v.string()),
    logoUrl: v.optional(v.string()),
    websiteUrl: v.optional(v.string()),
    pricingModel: v.optional(
      v.union(
        v.literal("free"),
        v.literal("freemium"),
        v.literal("paid"),
        v.literal("open_source")
      )
    ),
    pricingDetails: v.optional(v.string()),
    categoryId: v.optional(v.id("categories")),
    tags: v.optional(v.array(v.string())),
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("pending_review"),
        v.literal("approved"),
        v.literal("scheduled"),
        v.literal("live"),
        v.literal("archived")
      )
    ),
    scheduledDate: v.optional(v.string()),
    screenshots: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const founder = await requireFounder(ctx);
    const launch = await ctx.db.get(args.launchId);

    if (!launch) {
      throw new Error("Launch not found");
    }
    if (launch.founderId !== founder._id) {
      throw new Error("Not authorized to update this launch");
    }

    const { launchId, ...fields } = args;
    const updates: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) {
        updates[key] = value;
      }
    }

    updates.updatedAt = Date.now();

    await ctx.db.patch(launchId, updates);
  },
});
