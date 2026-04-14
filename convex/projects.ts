import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { ensureFounderForMutation, requireClerkIdentity, requireFounder } from "./auth";

const revenueKindValidator = v.optional(
    v.union(v.literal("MRR"), v.literal("ARR"), v.literal("Lifetime"))
);

// List projects for the current signed-in founder
export const listCurrent = query({
    args: {},
    handler: async (ctx) => {
        const identity = await requireClerkIdentity(ctx);
        const founder = await ctx.db
            .query("founders")
            .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
            .first();

        if (!founder) {
            // Don't hard-fail the UI; the profile will be created on first mutation or after re-login.
            return [];
        }
        const projects = await ctx.db
            .query("projects")
            .withIndex("by_founder", (q) => q.eq("founderId", founder._id))
            .collect();

        // Get tasks for each project
        const projectsWithTasks = await Promise.all(
            projects.map(async (project) => {
                const tasks = await ctx.db
                    .query("tasks")
                    .withIndex("by_project", (q) => q.eq("projectId", project._id))
                    .collect();

                // Get subtasks for each task
                const tasksWithSubtasks = await Promise.all(
                    tasks.map(async (task) => {
                        const subtasks = await ctx.db
                            .query("subtasks")
                            .withIndex("by_task", (q) => q.eq("taskId", task._id))
                            .collect();
                        return { ...task, subtasks };
                    })
                );

                return { ...project, tasks: tasksWithSubtasks };
            })
        );

        return projectsWithTasks;
    },
});

// Create a project
export const create = mutation({
    args: {
        productId: v.optional(v.id("products")),
        name: v.string(),
        tagline: v.optional(v.string()),
        description: v.string(),
        status: v.string(),
        isPublic: v.optional(v.boolean()),
        logo: v.optional(v.string()),
        revenueKind: revenueKindValidator,
        links: v.optional(v.object({
            website: v.optional(v.string()),
            twitter: v.optional(v.string()),
            github: v.optional(v.string()),
            instagram: v.optional(v.string()),
            tiktok: v.optional(v.string()),
            youtube: v.optional(v.string()),
            facebook: v.optional(v.string()),
        })),
        currentRevenue: v.number(),
        targetRevenue: v.number(),
        stripeSecretKey: v.optional(v.string()),
        setup: v.optional(v.object({
            platform: v.string(),
            buildStyle: v.string(),
            auth: v.string(),
            payments: v.string(),
            dataComplexity: v.string(),
            coreFeatures: v.array(v.string()),
            hostingTarget: v.string(),
            compliance: v.string(),
        })),
    },
    handler: async (ctx, args) => {
        const founder = await ensureFounderForMutation(ctx);
        return await ctx.db.insert("projects", {
            ...args,
            founderId: founder._id,
            revenueKind: args.revenueKind ?? "MRR",
            createdAt: Date.now(),
        });
    },
});

// Update a project
export const update = mutation({
    args: {
        projectId: v.id("projects"),
        name: v.optional(v.string()),
        tagline: v.optional(v.string()),
        description: v.optional(v.string()),
        status: v.optional(v.string()),
        isPublic: v.optional(v.boolean()),
        logo: v.optional(v.string()),
        revenueKind: revenueKindValidator,
        links: v.optional(v.object({
            website: v.optional(v.string()),
            twitter: v.optional(v.string()),
            github: v.optional(v.string()),
            instagram: v.optional(v.string()),
            tiktok: v.optional(v.string()),
            youtube: v.optional(v.string()),
            facebook: v.optional(v.string()),
        })),
        currentRevenue: v.optional(v.number()),
        targetRevenue: v.optional(v.number()),
        stripeSecretKey: v.optional(v.string()),
        mrrHistory: v.optional(v.array(v.object({
            date: v.string(),
            value: v.number(),
        }))),
        lastMrrSync: v.optional(v.string()),
        setup: v.optional(v.object({
            platform: v.string(),
            buildStyle: v.string(),
            auth: v.string(),
            payments: v.string(),
            dataComplexity: v.string(),
            coreFeatures: v.array(v.string()),
            hostingTarget: v.string(),
            compliance: v.string(),
        })),
    },
    handler: async (ctx, args) => {
        const founder = await requireFounder(ctx);
        const project = await ctx.db.get(args.projectId);
        if (!project || project.founderId !== founder._id) {
            throw new Error("Unauthorized");
        }

        const { projectId, ...updates } = args;
        const cleanUpdates = Object.fromEntries(
            Object.entries(updates).filter(([_, v]) => v !== undefined)
        );
        await ctx.db.patch(projectId, cleanUpdates);
    },
});

// Delete a project (cascades to tasks and subtasks)
export const remove = mutation({
    args: { projectId: v.id("projects") },
    handler: async (ctx, args) => {
        const founder = await requireFounder(ctx);
        const project = await ctx.db.get(args.projectId);
        if (!project || project.founderId !== founder._id) {
            throw new Error("Unauthorized");
        }

        // Delete all tasks and their subtasks
        const tasks = await ctx.db
            .query("tasks")
            .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
            .collect();

        for (const task of tasks) {
            const subtasks = await ctx.db
                .query("subtasks")
                .withIndex("by_task", (q) => q.eq("taskId", task._id))
                .collect();

            for (const subtask of subtasks) {
                await ctx.db.delete(subtask._id);
            }
            await ctx.db.delete(task._id);
        }

        await ctx.db.delete(args.projectId);
    },
});

// Public: list projects for a given founder username (for playbook pages)
// Note: We intentionally do not return tasks themselves; only lightweight stats.
export const listPublicByUsername = query({
    args: { username: v.string() },
    handler: async (ctx, args) => {
        const username = args.username.trim().toLowerCase();
        if (!username) return [];

        const founder = await ctx.db
            .query("founders")
            .withIndex("by_username", (q) => q.eq("username", username))
            .first();

        if (!founder) {
            return [];
        }

        const projects = await ctx.db
            .query("projects")
            .withIndex("by_founder", (q) => q.eq("founderId", founder._id))
            .collect();

        const projectsWithStats = await Promise.all(
            projects.map(async (project) => {
                const tasks = await ctx.db
                    .query("tasks")
                    .withIndex("by_project", (q) => q.eq("projectId", project._id))
                    .collect();

                const tasksCompleted = tasks.filter((t) => t.completed).length;
                const needleMoversCompleted = tasks.filter((t) => t.completed && t.isNeedleMover).length;

                return {
                    ...project,
                    tasksTotal: tasks.length,
                    tasksCompleted,
                    needleMoversCompleted,
                };
            })
        );

        // Newest first
        projectsWithStats.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));

        return projectsWithStats;
    },
});

// Public feed: list all public projects for the Startup Zone
export const listPublicFeed = query({
    args: {},
    handler: async (ctx) => {
        // Public projects only (ordered by _creationTime desc).
        const projects = await ctx.db
            .query("projects")
            .withIndex("by_public", (q) => q.eq("isPublic", true))
            .order("desc")
            .take(50);

        const projectsWithContext = await Promise.all(
            projects.map(async (project) => {
                const founder = await ctx.db.get(project.founderId);
                let tasks: any[] = [];
                try {
                    tasks = await ctx.db
                        .query("tasks")
                        .withIndex("by_project", (q) => q.eq("projectId", project._id))
                        .collect();
                } catch (e) {
                    // If indexes aren't ready yet, fail open with empty stats (prevents the feed from crashing).
                    console.error("Failed to load tasks for public project", { projectId: project._id, e });
                    tasks = [];
                }

                const tasksCompleted = tasks.filter((t) => t.completed).length;
                const needleMoversCompleted = tasks.filter((t) => t.completed && t.isNeedleMover).length;

                return {
                    id: project._id,
                    name: project.name,
                    description: project.description,
                    tagline: project.tagline,
                    status: project.status,
                    logo: project.logo,
                    links: project.links,
                    revenueKind: (project as any).revenueKind,
                    currentRevenue: project.currentRevenue,
                    targetRevenue: project.targetRevenue,
                    mrrHistory: project.mrrHistory,
                    createdAt: project.createdAt,
                    tasksTotal: tasks.length,
                    tasksCompleted,
                    needleMoversCompleted,
                    founderName: founder?.name ?? "Anonymous",
                    founderUsername: founder?.username,
                    founderAvatar: founder?.avatarImage ?? founder?.avatarUrl,
                };
            })
        );

        // Sort by revenue (highest first), then by creation date
        projectsWithContext.sort((a, b) => {
            if (b.currentRevenue !== a.currentRevenue) {
                return b.currentRevenue - a.currentRevenue;
            }
            return (b.createdAt ?? 0) - (a.createdAt ?? 0);
        });

        return projectsWithContext;
    },
});
