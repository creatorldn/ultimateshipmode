import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireFounder } from "./auth";

async function requireProjectOwned(ctx: any, projectId: any, founderId: any) {
    const project = await ctx.db.get(projectId);
    if (!project || project.founderId !== founderId) {
        throw new Error("Unauthorized");
    }
    return project;
}

async function requireTaskOwned(ctx: any, taskId: any, founderId: any) {
    const task = await ctx.db.get(taskId);
    if (!task) throw new Error("Task not found");
    await requireProjectOwned(ctx, task.projectId, founderId);
    return task;
}

async function countFocusedNeedleMovers(ctx: any, founderId: any) {
    const projects = await ctx.db
        .query("projects")
        .withIndex("by_founder", (q: any) => q.eq("founderId", founderId))
        .collect();

    let count = 0;
    for (const project of projects) {
        const tasks = await ctx.db
            .query("tasks")
            .withIndex("by_project", (q: any) => q.eq("projectId", project._id))
            .collect();
        for (const task of tasks) {
            if (task.completed) continue;
            if (!task.isNeedleMover) continue;
            if (task.isFocus) count += 1;
            if (count >= 3) return count;
        }
    }
    return count;
}

// Create a task
export const create = mutation({
    args: {
        projectId: v.id("projects"),
        content: v.string(),
        impact: v.number(),
        urgency: v.number(),
        effort: v.number(),
        category: v.string(),
        isNeedleMover: v.optional(v.boolean()),
        isFocus: v.optional(v.boolean()),
        needleMover: v.optional(v.object({
            outcome: v.string(),
            metricLabel: v.optional(v.string()),
            baseline: v.optional(v.number()),
            target: v.optional(v.number()),
            timeHorizonDays: v.optional(v.number()),
            hypothesis: v.optional(v.string()),
        })),

        // Public Roadmap & Social
        isPublic: v.optional(v.boolean()),

        startDate: v.optional(v.string()),
        endDate: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const founder = await requireFounder(ctx);
        await requireProjectOwned(ctx, args.projectId, founder._id);
        if (args.isFocus) {
            const focused = await countFocusedNeedleMovers(ctx, founder._id);
            if (focused >= 3) {
                throw new Error("You can only pin up to 3 active Needle Movers in Focus.");
            }
        }
        return await ctx.db.insert("tasks", {
            ...args,
            votes: 0,
            voterIds: [],
            completed: false,
            completedAt: undefined,
            createdAt: Date.now(),
        });
    },
});

// Update a task
export const update = mutation({
    args: {
        taskId: v.id("tasks"),
        content: v.optional(v.string()),
        completed: v.optional(v.boolean()),
        completedAt: v.optional(v.number()),
        impact: v.optional(v.number()),
        urgency: v.optional(v.number()),
        effort: v.optional(v.number()),
        category: v.optional(v.string()),
        isNeedleMover: v.optional(v.boolean()),
        isFocus: v.optional(v.boolean()),
        needleMover: v.optional(v.object({
            outcome: v.string(),
            metricLabel: v.optional(v.string()),
            baseline: v.optional(v.number()),
            target: v.optional(v.number()),
            timeHorizonDays: v.optional(v.number()),
            hypothesis: v.optional(v.string()),
        })),

        // Public Roadmap & Social
        isPublic: v.optional(v.boolean()),

        startDate: v.optional(v.string()),
        endDate: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        const founder = await requireFounder(ctx);
        const task = await requireTaskOwned(ctx, args.taskId, founder._id);
        if (args.isFocus === true) {
            const isNeedleMover = args.isNeedleMover ?? task.isNeedleMover;
            const isCompleted = args.completed ?? task.completed;
            if (!isNeedleMover || isCompleted) {
                throw new Error("Only active Needle Movers can be pinned to Focus.");
            }
            const focused = await countFocusedNeedleMovers(ctx, founder._id);
            const alreadyFocused = !!task.isFocus;
            if (!alreadyFocused && focused >= 3) {
                throw new Error("You can only pin up to 3 active Needle Movers in Focus.");
            }
        }
        const { taskId, ...updates } = args;
        const cleanUpdates = Object.fromEntries(
            Object.entries(updates).filter(([_, v]) => v !== undefined)
        );
        await ctx.db.patch(taskId, cleanUpdates);
    },
});

// Toggle task completion
export const toggle = mutation({
    args: { taskId: v.id("tasks") },
    handler: async (ctx, args) => {
        const founder = await requireFounder(ctx);
        const task = await requireTaskOwned(ctx, args.taskId, founder._id);
        if (task) {
            const nextCompleted = !task.completed;
            await ctx.db.patch(args.taskId, {
                completed: nextCompleted,
                completedAt: nextCompleted ? (task.completedAt ?? Date.now()) : undefined,
            });
        }
    },
});

// Delete a task (cascades to subtasks)
export const remove = mutation({
    args: { taskId: v.id("tasks") },
    handler: async (ctx, args) => {
        const founder = await requireFounder(ctx);
        await requireTaskOwned(ctx, args.taskId, founder._id);
        const subtasks = await ctx.db
            .query("subtasks")
            .withIndex("by_task", (q) => q.eq("taskId", args.taskId))
            .collect();

        for (const subtask of subtasks) {
            await ctx.db.delete(subtask._id);
        }

        await ctx.db.delete(args.taskId);
    },
});

// Create a subtask
export const createSubtask = mutation({
    args: {
        taskId: v.id("tasks"),
        content: v.string(),
    },
    handler: async (ctx, args) => {
        const founder = await requireFounder(ctx);
        await requireTaskOwned(ctx, args.taskId, founder._id);
        return await ctx.db.insert("subtasks", {
            taskId: args.taskId,
            content: args.content,
            completed: false,
            createdAt: Date.now(),
        });
    },
});

// Toggle subtask completion
export const toggleSubtask = mutation({
    args: { subtaskId: v.id("subtasks") },
    handler: async (ctx, args) => {
        const founder = await requireFounder(ctx);
        const subtask = await ctx.db.get(args.subtaskId);
        if (subtask) {
            await requireTaskOwned(ctx, subtask.taskId, founder._id);
            await ctx.db.patch(args.subtaskId, { completed: !subtask.completed });
        }
    },
});

// Bulk create subtasks (for AI breakdown)
export const createSubtasksBulk = mutation({
    args: {
        taskId: v.id("tasks"),
        subtasks: v.array(v.string()),
    },
    handler: async (ctx, args) => {
        const founder = await requireFounder(ctx);
        await requireTaskOwned(ctx, args.taskId, founder._id);
        const ids = [];
        for (const content of args.subtasks) {
            const id = await ctx.db.insert("subtasks", {
                taskId: args.taskId,
                content,
                completed: false,
                createdAt: Date.now(),
            });
            ids.push(id);
        }
        return ids;
    },
});

// List public needle movers for the landing page
export const listPublicNeedleMovers = query({
    args: {},
    handler: async (ctx) => {
        const tasks = await ctx.db
            .query("tasks")
            .withIndex("by_public_status", (q) => q.eq("isPublic", true))
            .order("desc")
            .take(20);

        // Fetch founder details for each task
        const tasksWithFounders = await Promise.all(
            tasks.map(async (task) => {
                const project = await ctx.db.get(task.projectId);
                if (!project) return null;
                const founder = await ctx.db.get(project.founderId);
                return {
                    ...task,
                    project,
                    founder,
                };
            })
        );

        return tasksWithFounders.filter((t) => t !== null);
    },
});

// Vote on a task (simple unique voter ID check)
export const voteOnTask = mutation({
    args: {
        taskId: v.id("tasks"),
        voterId: v.string(), // Fingerprint or User ID
    },
    handler: async (ctx, args) => {
        const task = await ctx.db.get(args.taskId);
        if (!task || !task.isPublic) {
            throw new Error("Task not found or not public");
        }

        const voterIds = task.voterIds || [];
        if (voterIds.includes(args.voterId)) {
            // Already voted - toggle off (remove vote)
            await ctx.db.patch(args.taskId, {
                votes: Math.max(0, (task.votes || 0) - 1),
                voterIds: voterIds.filter((id) => id !== args.voterId),
            });
            return { voted: false };
        } else {
            // Add vote
            await ctx.db.patch(args.taskId, {
                votes: (task.votes || 0) + 1,
                voterIds: [...voterIds, args.voterId],
            });
            return { voted: true };
        }
    },
});
