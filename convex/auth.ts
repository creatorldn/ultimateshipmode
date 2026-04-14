import { QueryCtx, MutationCtx, ActionCtx } from "./_generated/server";

export async function requireClerkIdentity(ctx: QueryCtx | MutationCtx | ActionCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Not authenticated");
  }
  return identity;
}

export async function requireFounder(ctx: QueryCtx | MutationCtx) {
  const identity = await requireClerkIdentity(ctx);
  const founder = await ctx.db
    .query("founders")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .first();
  if (!founder) {
    throw new Error("Founder profile not found");
  }
  return founder;
}

export async function ensureFounderForMutation(ctx: MutationCtx) {
  const identity = await requireClerkIdentity(ctx);
  const existing = await ctx.db
    .query("founders")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
    .first();
  if (existing) {
    return existing;
  }

  const email = identity.email ?? "";
  const username = email
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "_");

  const founderId = await ctx.db.insert("founders", {
    clerkId: identity.subject,
    name: identity.name ?? "Founder",
    email,
    avatarUrl: identity.pictureUrl,
    username,
    createdAt: Date.now(),
  });

  const founder = await ctx.db.get(founderId);
  return founder!;
}
