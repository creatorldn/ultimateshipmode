import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  founders: defineTable({
    clerkId: v.string(),
    name: v.string(),
    username: v.optional(v.string()),
    email: v.string(),
    avatarUrl: v.optional(v.string()),
    avatarImage: v.optional(v.string()),
    bio: v.optional(v.string()),
    headline: v.optional(v.string()),
    twitter: v.optional(v.string()),
    github: v.optional(v.string()),
    website: v.optional(v.string()),
    linkedin: v.optional(v.string()),
    stripeCustomerId: v.optional(v.string()),
    subscriptionTier: v.optional(
      v.union(v.literal("free"), v.literal("pro"), v.literal("enterprise"))
    ),
    subscriptionStatus: v.optional(v.string()),
    subscriptionExpiresAt: v.optional(v.number()),
    currentStreak: v.optional(v.number()),
    longestStreak: v.optional(v.number()),
    lastVotedAt: v.optional(v.number()),
    totalVotesCast: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_username", ["username"])
    .index("by_streak", ["currentStreak"])
    .index("by_created", ["createdAt"]),

  projects: defineTable({
    founderId: v.id("founders"),
    name: v.string(),
    tagline: v.optional(v.string()),
    description: v.string(),
    status: v.string(),
    isPublic: v.optional(v.boolean()),
    logo: v.optional(v.string()),
    links: v.optional(
      v.object({
        website: v.optional(v.string()),
        twitter: v.optional(v.string()),
        github: v.optional(v.string()),
        instagram: v.optional(v.string()),
        tiktok: v.optional(v.string()),
        youtube: v.optional(v.string()),
        facebook: v.optional(v.string()),
      })
    ),
    stripeSecretKey: v.optional(v.string()),
    setup: v.optional(
      v.object({
        platform: v.string(),
        buildStyle: v.string(),
        auth: v.string(),
        payments: v.string(),
        dataComplexity: v.string(),
        coreFeatures: v.array(v.string()),
        hostingTarget: v.string(),
        compliance: v.string(),
      })
    ),
    revenueKind: v.optional(
      v.union(v.literal("MRR"), v.literal("ARR"), v.literal("Lifetime"))
    ),
    currentRevenue: v.number(),
    targetRevenue: v.number(),
    mrrHistory: v.optional(
      v.array(
        v.object({
          date: v.string(),
          value: v.number(),
        })
      )
    ),
    lastMrrSync: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_founder", ["founderId"])
    .index("by_public", ["isPublic"]),

  tasks: defineTable({
    projectId: v.id("projects"),
    content: v.string(),
    completed: v.boolean(),
    completedAt: v.optional(v.number()),
    impact: v.number(),
    urgency: v.number(),
    effort: v.number(),
    category: v.string(),
    isNeedleMover: v.optional(v.boolean()),
    isFocus: v.optional(v.boolean()),
    needleMover: v.optional(
      v.object({
        outcome: v.string(),
        metricLabel: v.optional(v.string()),
        hypothesis: v.optional(v.string()),
        baseline: v.optional(v.number()),
        target: v.optional(v.number()),
        timeHorizonDays: v.optional(v.number()),
      })
    ),
    isPublic: v.optional(v.boolean()),
    votes: v.optional(v.number()),
    voterIds: v.optional(v.array(v.string())),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_project", ["projectId"])
    .index("by_public_status", ["isPublic"]),

  subtasks: defineTable({
    taskId: v.id("tasks"),
    content: v.string(),
    completed: v.boolean(),
    createdAt: v.number(),
  }).index("by_task", ["taskId"]),

  scheduleItems: defineTable({
    founderId: v.id("founders"),
    title: v.string(),
    startTime: v.string(),
    duration: v.number(),
    date: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_founder", ["founderId"]),

  chatMessages: defineTable({
    founderId: v.id("founders"),
    role: v.union(v.literal("user"), v.literal("model")),
    text: v.string(),
    personaId: v.optional(v.string()),
    timestamp: v.number(),
  }).index("by_founder", ["founderId"]),

  wins: defineTable({
    founderId: v.id("founders"),
    projectId: v.optional(v.id("projects")),
    title: v.string(),
    description: v.optional(v.string()),
    type: v.union(
      v.literal("revenue"),
      v.literal("launch"),
      v.literal("growth"),
      v.literal("press"),
      v.literal("milestone")
    ),
    metrics: v.optional(
      v.object({
        value: v.optional(v.number()),
        previousValue: v.optional(v.number()),
        unit: v.optional(v.string()),
        label: v.optional(v.string()),
      })
    ),
    screenshotBase64: v.optional(v.string()),
    linkedTaskIds: v.optional(v.array(v.id("tasks"))),
    isPublic: v.boolean(),
    votes: v.optional(v.number()),
    voterIds: v.optional(v.array(v.string())),
    happenedAt: v.number(),
    createdAt: v.number(),
  })
    .index("by_founder", ["founderId"])
    .index("by_project", ["projectId"])
    .index("by_public", ["isPublic"]),

  launches: defineTable({
    founderId: v.id("founders"),
    projectId: v.optional(v.id("projects")),
    name: v.string(),
    tagline: v.string(),
    description: v.string(),
    logoUrl: v.optional(v.string()),
    screenshots: v.optional(v.array(v.string())),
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
    status: v.union(
      v.literal("draft"),
      v.literal("pending_review"),
      v.literal("approved"),
      v.literal("scheduled"),
      v.literal("live"),
      v.literal("archived")
    ),
    scheduledDate: v.optional(v.string()),
    launchedAt: v.optional(v.number()),
    upvoteCount: v.number(),
    isSkipTheLine: v.optional(v.boolean()),
    isRelaunch: v.optional(v.boolean()),
    relaunchOf: v.optional(v.id("launches")),
    stripePaymentId: v.optional(v.string()),
    dailyRank: v.optional(v.number()),
    weeklyRank: v.optional(v.number()),
    monthlyRank: v.optional(v.number()),
    allTimeRank: v.optional(v.number()),
    slug: v.string(),
    createdAt: v.number(),
    updatedAt: v.optional(v.number()),
  })
    .index("by_founder", ["founderId"])
    .index("by_slug", ["slug"])
    .index("by_status", ["status"])
    .index("by_scheduled_date", ["scheduledDate"])
    .index("by_launched_at", ["launchedAt"])
    .index("by_upvote_count", ["upvoteCount"])
    .index("by_category", ["categoryId"]),

  launchVotes: defineTable({
    launchId: v.id("launches"),
    voterId: v.id("founders"),
    multiplier: v.number(),
    effectiveVotes: v.number(),
    votedAt: v.number(),
  })
    .index("by_launch", ["launchId"])
    .index("by_voter", ["voterId"])
    .index("by_launch_voter", ["launchId", "voterId"])
    .index("by_voted_at", ["votedAt"]),

  votingDays: defineTable({
    founderId: v.id("founders"),
    date: v.string(),
    votesCount: v.number(),
  })
    .index("by_founder", ["founderId"])
    .index("by_founder_date", ["founderId", "date"]),

  categories: defineTable({
    name: v.string(),
    slug: v.string(),
    description: v.optional(v.string()),
    icon: v.optional(v.string()),
    parentId: v.optional(v.id("categories")),
    sortOrder: v.number(),
    productCount: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_parent", ["parentId"])
    .index("by_sort", ["sortOrder"]),

  leaderboardSnapshots: defineTable({
    windowType: v.union(
      v.literal("daily"),
      v.literal("weekly"),
      v.literal("monthly"),
      v.literal("alltime")
    ),
    windowDate: v.string(),
    rankings: v.array(
      v.object({
        launchId: v.id("launches"),
        rank: v.number(),
        upvoteCount: v.number(),
        badge: v.optional(
          v.union(v.literal("gold"), v.literal("silver"), v.literal("bronze"))
        ),
      })
    ),
    computedAt: v.number(),
  }).index("by_window", ["windowType", "windowDate"]),
});
