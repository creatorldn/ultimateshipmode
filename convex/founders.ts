import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

async function requireClerkSubject(ctx: { auth: { getUserIdentity(): Promise<{ subject: string; email?: string; name?: string; givenName?: string; pictureUrl?: string } | null> } }) {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
        throw new Error("Not authenticated");
    }
    return identity;
}

// Get the current signed-in founder
export const getCurrent = query({
    args: {},
    handler: async (ctx) => {
        const identity = await requireClerkSubject(ctx);
        return await ctx.db
            .query("founders")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
            .first();
    },
});

// Get or create a founder profile when user signs in
export const getOrCreate = mutation({
    args: {
        name: v.optional(v.string()),
        email: v.optional(v.string()),
        avatarUrl: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await requireClerkSubject(ctx);
        const clerkId = identity.subject;

        const existing = await ctx.db
            .query("founders")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
            .first();

        if (existing) {
            return existing._id;
        }

        const email = args.email ?? identity.email;
        if (!email) {
            throw new Error(
                "Email missing from Clerk token. Pass `email` or update your Clerk JWT template to include the `email` claim.",
            );
        }

        const baseUsername = email.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g, '');

        const founderId = await ctx.db.insert("founders", {
            clerkId,
            name: args.name ?? identity.name ?? identity.givenName ?? "Founder",
            username: baseUsername,
            email,
            avatarUrl: args.avatarUrl ?? identity.pictureUrl,
            createdAt: Date.now(),
        });

        return founderId;
    },
});

// Get founder by username (for public profiles)
export const getByUsername = query({
    args: { username: v.string() },
    handler: async (ctx, args) => {
        return await ctx.db
            .query("founders")
            .withIndex("by_username", (q) => q.eq("username", args.username))
            .first();
    },
});

// Update founder profile
export const updateProfile = mutation({
    args: {
        founderId: v.id("founders"),
        name: v.optional(v.string()),
        username: v.optional(v.string()),
        bio: v.optional(v.string()),
        headline: v.optional(v.string()),
        avatarUrl: v.optional(v.string()),
        avatarImage: v.optional(v.string()),
        twitter: v.optional(v.string()),
        github: v.optional(v.string()),
        website: v.optional(v.string()),
        linkedin: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const identity = await requireClerkSubject(ctx);
        const founder = await ctx.db.get(args.founderId);
        if (!founder || founder.clerkId !== identity.subject) {
            throw new Error("Unauthorized");
        }

        const { founderId, ...updates } = args;
        const cleanUpdates = Object.fromEntries(
            Object.entries(updates).filter(([_, v]) => v !== undefined)
        );
        await ctx.db.patch(founderId, cleanUpdates);
    },
});

// Set Stripe customer id for billing portal
export const setStripeCustomerId = mutation({
    args: { stripeCustomerId: v.string() },
    handler: async (ctx, args) => {
        const identity = await requireClerkSubject(ctx);
        const founder = await ctx.db
            .query("founders")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
            .first();
        if (!founder) throw new Error("Founder profile missing");
        await ctx.db.patch(founder._id, { stripeCustomerId: args.stripeCustomerId });
    },
});

async function requireCurrentFounder(ctx: any) {
    const identity = await requireClerkSubject(ctx);
    const founder = await ctx.db
        .query("founders")
        .withIndex("by_clerk_id", (q: any) => q.eq("clerkId", identity.subject))
        .first();
    if (!founder) {
        throw new Error("Founder profile missing");
    }
    return founder;
}

async function deleteProjectCascade(ctx: any, projectId: any) {
    const tasks = await ctx.db
        .query("tasks")
        .withIndex("by_project", (q: any) => q.eq("projectId", projectId))
        .collect();

    for (const task of tasks) {
        const subtasks = await ctx.db
            .query("subtasks")
            .withIndex("by_task", (q: any) => q.eq("taskId", task._id))
            .collect();
        for (const subtask of subtasks) {
            await ctx.db.delete(subtask._id);
        }
        await ctx.db.delete(task._id);
    }

    await ctx.db.delete(projectId);
}

// Danger zone: delete all wins
export const deleteAllWins = mutation({
    args: {},
    handler: async (ctx) => {
        const founder = await requireCurrentFounder(ctx);
        const wins = await ctx.db
            .query("wins")
            .withIndex("by_founder", (q: any) => q.eq("founderId", founder._id))
            .collect();

        for (const win of wins) {
            await ctx.db.delete(win._id);
        }

        return { deleted: wins.length };
    },
});

// Danger zone: delete all projects
export const deleteAllProjects = mutation({
    args: {},
    handler: async (ctx) => {
        const founder = await requireCurrentFounder(ctx);
        const projects = await ctx.db
            .query("projects")
            .withIndex("by_founder", (q: any) => q.eq("founderId", founder._id))
            .collect();

        for (const project of projects) {
            await deleteProjectCascade(ctx, project._id);
        }

        return { deleted: projects.length };
    },
});
