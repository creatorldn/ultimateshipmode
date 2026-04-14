import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { ensureFounderForMutation, requireClerkIdentity, requireFounder } from "./auth";

const winTypeValidator = v.union(
  v.literal("revenue"),
  v.literal("launch"),
  v.literal("growth"),
  v.literal("press"),
  v.literal("milestone")
);

const metricsValidator = v.optional(v.object({
  value: v.optional(v.number()),
  unit: v.optional(v.string()),
  previousValue: v.optional(v.number()),
  label: v.optional(v.string()),
}));

// Create a new win
export const create = mutation({
  args: {
    projectId: v.optional(v.id("projects")),
    title: v.string(),
    description: v.optional(v.string()),
    type: winTypeValidator,
    metrics: metricsValidator,
    screenshotBase64: v.optional(v.string()),
    linkedTaskIds: v.optional(v.array(v.id("tasks"))),
    isPublic: v.boolean(),
    happenedAt: v.number(),
  },
  handler: async (ctx, args) => {
    const founder = await ensureFounderForMutation(ctx);

    // Validate project ownership if projectId is provided
    if (args.projectId) {
      const project = await ctx.db.get(args.projectId);
      if (!project || project.founderId !== founder._id) {
        throw new Error("Project not found or unauthorized");
      }
    }

    const { isPublic: _ignoredIsPublic, ...rest } = args;
    return await ctx.db.insert("wins", {
      ...rest,
      // Wins are always public.
      isPublic: true,
      votes: 0,
      voterIds: [],
      founderId: founder._id,
      createdAt: Date.now(),
    });
  },
});

// Update an existing win
export const update = mutation({
  args: {
    winId: v.id("wins"),
    projectId: v.optional(v.id("projects")),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    type: v.optional(winTypeValidator),
    metrics: metricsValidator,
    screenshotBase64: v.optional(v.string()),
    linkedTaskIds: v.optional(v.array(v.id("tasks"))),
    isPublic: v.optional(v.boolean()),
    happenedAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const founder = await requireFounder(ctx);
    const win = await ctx.db.get(args.winId);

    if (!win || win.founderId !== founder._id) {
      throw new Error("Win not found or unauthorized");
    }

    // Validate project ownership if projectId is being updated
    if (args.projectId) {
      const project = await ctx.db.get(args.projectId);
      if (!project || project.founderId !== founder._id) {
        throw new Error("Project not found or unauthorized");
      }
    }

    const { winId, ...updates } = args;
    const cleanUpdates = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    );

    await ctx.db.patch(winId, {
      ...cleanUpdates,
      // Wins are always public.
      isPublic: true,
    });
  },
});

// Delete a win
export const remove = mutation({
  args: { winId: v.id("wins") },
  handler: async (ctx, args) => {
    const founder = await requireFounder(ctx);
    const win = await ctx.db.get(args.winId);

    if (!win || win.founderId !== founder._id) {
      throw new Error("Win not found or unauthorized");
    }

    await ctx.db.delete(args.winId);
  },
});

// List wins for the authenticated founder
export const listCurrent = query({
  args: {},
  handler: async (ctx) => {
    const identity = await requireClerkIdentity(ctx);
    const founder = await ctx.db
      .query("founders")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!founder) {
      return [];
    }

    const wins = await ctx.db
      .query("wins")
      .withIndex("by_founder", (q) => q.eq("founderId", founder._id))
      .collect();

    // Sort by happenedAt descending (most recent first)
    wins.sort((a, b) => b.happenedAt - a.happenedAt);

    // Enrich with project info
    const enrichedWins = await Promise.all(
      wins.map(async (win) => {
        let projectName: string | undefined;
        let projectLogo: string | undefined;

        if (win.projectId) {
          const project = await ctx.db.get(win.projectId);
          if (project) {
            projectName = project.name;
            projectLogo = project.logo;
          }
        }

        return {
          ...win,
          founderName: founder.name,
          founderAvatar: founder.avatarImage || founder.avatarUrl,
          projectName,
          projectLogo,
        };
      })
    );

    return enrichedWins;
  },
});

// List wins by project ID
export const listByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const identity = await requireClerkIdentity(ctx);
    const founder = await ctx.db
      .query("founders")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (!founder) {
      return [];
    }

    // Verify project ownership
    const project = await ctx.db.get(args.projectId);
    if (!project || project.founderId !== founder._id) {
      return [];
    }

    const wins = await ctx.db
      .query("wins")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();

    wins.sort((a, b) => b.happenedAt - a.happenedAt);

    return wins.map((win) => ({
      ...win,
      founderName: founder.name,
      founderAvatar: founder.avatarImage || founder.avatarUrl,
      projectName: project.name,
      projectLogo: project.logo,
    }));
  },
});

// List public wins for a username (for sharing/public profiles)
export const listPublicByUsername = query({
  args: { username: v.string() },
  handler: async (ctx, args) => {
    const founder = await ctx.db
      .query("founders")
      .withIndex("by_username", (q) => q.eq("username", args.username))
      .first();

    if (!founder) {
      return [];
    }

    const wins = await ctx.db
      .query("wins")
      .withIndex("by_founder", (q) => q.eq("founderId", founder._id))
      .collect();

    // Wins are always public.
    wins.sort((a, b) => b.happenedAt - a.happenedAt);

    // Enrich with project info
    const enrichedWins = await Promise.all(
      wins.map(async (win) => {
        let projectName: string | undefined;
        let projectLogo: string | undefined;

        if (win.projectId) {
          const project = await ctx.db.get(win.projectId);
          if (project) {
            projectName = project.name;
            projectLogo = project.logo;
          }
        }

        return {
          ...win,
          isPublic: true,
          founderName: founder.name,
          founderAvatar: founder.avatarImage || founder.avatarUrl,
          projectName,
          projectLogo,
        };
      })
    );

    return enrichedWins;
  },
});

// List public wins for the global community feed (most recent first)
export const listPublicFeed = query({
  args: {},
  handler: async (ctx) => {
    const wins = await ctx.db.query("wins").order("desc").take(100);

    // Sort by happenedAt descending (most recent first)
    wins.sort((a, b) => {
      const av = typeof (a as any).votes === "number" ? (a as any).votes : 0;
      const bv = typeof (b as any).votes === "number" ? (b as any).votes : 0;
      if (bv !== av) return bv - av;
      return b.happenedAt - a.happenedAt;
    });

    const enrichedWins = await Promise.all(
      wins.slice(0, 50).map(async (win) => {
        const founder = await ctx.db.get(win.founderId);
        let projectName: string | undefined;
        let projectLogo: string | undefined;

        if (win.projectId) {
          const project = await ctx.db.get(win.projectId);
          if (project) {
            projectName = project.name;
            projectLogo = project.logo;
          }
        }

        return {
          ...win,
          isPublic: true,
          founderName: founder?.name ?? "Founder",
          founderAvatar: founder ? (founder.avatarImage || founder.avatarUrl) : undefined,
          projectName,
          projectLogo,
        };
      })
    );

    return enrichedWins;
  },
});

// Public: allow signed-in users to vote on wins (toggle)
export const toggleVote = mutation({
  args: { winId: v.id("wins") },
  handler: async (ctx, args) => {
    const identity = await requireClerkIdentity(ctx);
    const voterId = identity.subject;
    const win = await ctx.db.get(args.winId);
    if (!win) {
      throw new Error("Win not found");
    }

    const prevVoterIds: string[] = Array.isArray((win as any).voterIds) ? (win as any).voterIds : [];
    const prevVotes: number =
      typeof (win as any).votes === "number"
        ? (win as any).votes
        : prevVoterIds.length;

    const hasVoted = prevVoterIds.includes(voterId);
    const nextVoterIds = hasVoted
      ? prevVoterIds.filter((id) => id !== voterId)
      : [...prevVoterIds, voterId];
    const nextVotes = Math.max(0, prevVotes + (hasVoted ? -1 : 1));

    await ctx.db.patch(args.winId, {
      voterIds: nextVoterIds,
      votes: nextVotes,
      // Wins are always public.
      isPublic: true,
    });

    return { votes: nextVotes, hasVoted: !hasVoted };
  },
});

// Get a single public win by ID (for share pages)
export const getPublicById = query({
  args: { winId: v.id("wins") },
  handler: async (ctx, args) => {
    const win = await ctx.db.get(args.winId);

    if (!win) {
      return null;
    }

    const founder = await ctx.db.get(win.founderId);
    if (!founder) {
      return null;
    }

    let projectName: string | undefined;
    let projectLogo: string | undefined;

    if (win.projectId) {
      const project = await ctx.db.get(win.projectId);
      if (project) {
        projectName = project.name;
        projectLogo = project.logo;
      }
    }

    return {
      ...win,
      isPublic: true,
      founderName: founder.name,
      founderAvatar: founder.avatarImage || founder.avatarUrl,
      projectName,
      projectLogo,
    };
  },
});
