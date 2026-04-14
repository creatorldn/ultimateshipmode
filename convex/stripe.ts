import { v } from "convex/values";
import { action } from "./_generated/server";
import { requireClerkIdentity } from "./auth";
import { api } from "./_generated/api";

// Fetch MRR from Stripe using the project's API key
export const fetchProjectMRR = action({
    args: {
        stripeSecretKey: v.string(),
    },
    handler: async (ctx, args) => {
        if (!args.stripeSecretKey) {
            throw new Error("Stripe API key not provided");
        }

        // Validate the key format
        if (!args.stripeSecretKey.startsWith('sk_') && !args.stripeSecretKey.startsWith('rk_')) {
            throw new Error("Invalid Stripe API key format. Must start with sk_ or rk_");
        }

        try {
            // Get active subscriptions
            const response = await fetch(
                `https://api.stripe.com/v1/subscriptions?status=active&limit=100`,
                {
                    headers: {
                        "Authorization": `Bearer ${args.stripeSecretKey}`,
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                }
            );

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error.message || "Failed to fetch from Stripe");
            }

            // Calculate MRR from active subscriptions
            let mrr = 0;
            for (const subscription of data.data || []) {
                for (const item of subscription.items?.data || []) {
                    const price = item.price;
                    if (price && price.recurring) {
                        let amount = price.unit_amount || 0;

                        // Normalize to monthly
                        if (price.recurring.interval === "year") {
                            amount = amount / 12;
                        } else if (price.recurring.interval === "week") {
                            amount = amount * 4.33;
                        } else if (price.recurring.interval === "day") {
                            amount = amount * 30;
                        }

                        mrr += (amount * (item.quantity || 1)) / 100; // Convert from cents
                    }
                }
            }

            return {
                mrr: Math.round(mrr),
                subscriptionCount: data.data?.length || 0,
                syncedAt: new Date().toISOString(),
            };
        } catch (error: any) {
            throw new Error(`Stripe API error: ${error.message}`);
        }
    },
});

// Fetch historical MRR from Stripe (last 12 months) using paid invoices
export const fetchProjectMRRHistory = action({
    args: {
        stripeSecretKey: v.string(),
    },
    handler: async (ctx, args) => {
        if (!args.stripeSecretKey) {
            throw new Error("Stripe API key not provided");
        }

        if (!args.stripeSecretKey.startsWith('sk_') && !args.stripeSecretKey.startsWith('rk_')) {
            throw new Error("Invalid Stripe API key format. Must start with sk_ or rk_");
        }

        try {
            // Calculate timestamp for 12 months ago
            const now = new Date();
            const twelveMonthsAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1);
            const createdGte = Math.floor(twelveMonthsAgo.getTime() / 1000);

            // Fetch paid invoices from the last 12 months
            // We'll paginate to get all invoices
            let allInvoices: any[] = [];
            let hasMore = true;
            let startingAfter: string | null = null;

            while (hasMore) {
                const url = new URL('https://api.stripe.com/v1/invoices');
                url.searchParams.set('status', 'paid');
                url.searchParams.set('limit', '100');
                url.searchParams.set('created[gte]', String(createdGte));
                if (startingAfter) {
                    url.searchParams.set('starting_after', startingAfter);
                }

                const response = await fetch(url.toString(), {
                    headers: {
                        "Authorization": `Bearer ${args.stripeSecretKey}`,
                    },
                });

                const data = await response.json();

                if (data.error) {
                    throw new Error(data.error.message || "Failed to fetch invoices from Stripe");
                }

                const invoices = data.data || [];
                allInvoices = allInvoices.concat(invoices);
                hasMore = data.has_more === true;

                if (hasMore && invoices.length > 0) {
                    startingAfter = invoices[invoices.length - 1].id;
                } else {
                    hasMore = false;
                }

                // Safety limit to prevent infinite loops
                if (allInvoices.length > 1000) break;
            }

            // Group invoices by month and calculate total revenue
            const monthlyRevenue: Record<string, number> = {};

            for (const invoice of allInvoices) {
                // Only count subscription invoices for MRR calculation
                if (!invoice.subscription) continue;

                const paidAt = invoice.status_transitions?.paid_at || invoice.created;
                const date = new Date(paidAt * 1000);
                const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

                // Get the amount paid (in cents), convert to dollars
                const amount = (invoice.amount_paid || 0) / 100;

                // For yearly subscriptions, divide by 12 to get monthly equivalent
                const subscriptionInterval = invoice.lines?.data?.[0]?.price?.recurring?.interval;
                const normalizedAmount = subscriptionInterval === 'year' ? amount / 12 : amount;

                monthlyRevenue[monthKey] = (monthlyRevenue[monthKey] || 0) + normalizedAmount;
            }

            // Convert to sorted array format
            const mrrHistory = Object.entries(monthlyRevenue)
                .map(([date, value]) => ({ date, value: Math.round(value) }))
                .sort((a, b) => a.date.localeCompare(b.date))
                .slice(-12); // Keep last 12 months

            // Also get current MRR from active subscriptions
            const subsResponse = await fetch(
                `https://api.stripe.com/v1/subscriptions?status=active&limit=100`,
                {
                    headers: {
                        "Authorization": `Bearer ${args.stripeSecretKey}`,
                    },
                }
            );

            const subsData = await subsResponse.json();
            let currentMrr = 0;

            if (!subsData.error) {
                for (const subscription of subsData.data || []) {
                    for (const item of subscription.items?.data || []) {
                        const price = item.price;
                        if (price && price.recurring) {
                            let amount = price.unit_amount || 0;
                            if (price.recurring.interval === "year") amount = amount / 12;
                            else if (price.recurring.interval === "week") amount = amount * 4.33;
                            else if (price.recurring.interval === "day") amount = amount * 30;
                            currentMrr += (amount * (item.quantity || 1)) / 100;
                        }
                    }
                }
            }

            // Add/update current month with actual current MRR
            const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            const existingIdx = mrrHistory.findIndex(h => h.date === currentMonth);
            if (existingIdx >= 0) {
                mrrHistory[existingIdx].value = Math.round(currentMrr);
            } else if (currentMrr > 0) {
                mrrHistory.push({ date: currentMonth, value: Math.round(currentMrr) });
            }

            return {
                mrrHistory,
                currentMrr: Math.round(currentMrr),
                invoiceCount: allInvoices.length,
                syncedAt: new Date().toISOString(),
            };
        } catch (error: any) {
            throw new Error(`Stripe API error: ${error.message}`);
        }
    },
});

// Validate a Stripe API key by making a simple API call
export const validateStripeKey = action({
    args: {
        stripeSecretKey: v.string(),
    },
    handler: async (ctx, args) => {
        if (!args.stripeSecretKey) {
            return { valid: false, error: "No API key provided" };
        }

        // Validate format
        if (!args.stripeSecretKey.startsWith('sk_') && !args.stripeSecretKey.startsWith('rk_')) {
            return { valid: false, error: "Invalid key format. Must start with sk_ or rk_" };
        }

        try {
            // Try to fetch account info to validate the key
            const response = await fetch("https://api.stripe.com/v1/balance", {
                headers: {
                    "Authorization": `Bearer ${args.stripeSecretKey}`,
                },
            });

            const data = await response.json();

            if (data.error) {
                return { valid: false, error: data.error.message };
            }

            return { valid: true };
        } catch (error: any) {
            return { valid: false, error: error.message };
        }
    },
});

function requireStripeSecretKey() {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
        throw new Error("Missing STRIPE_SECRET_KEY. Set it in your Convex environment.");
    }
    return key;
}

function requireStripePriceId(kind: "monthly" | "annual") {
    const key =
        kind === "monthly"
            ? process.env.STRIPE_PRICE_MONTHLY_ID
            : process.env.STRIPE_PRICE_ANNUAL_ID;
    if (!key) {
        throw new Error(
            `Missing ${kind === "monthly" ? "STRIPE_PRICE_MONTHLY_ID" : "STRIPE_PRICE_ANNUAL_ID"}. Set it in your Convex environment.`,
        );
    }
    return key;
}

function getReturnUrl(returnPath?: string) {
    const base = process.env.SITE_URL || "http://localhost:3000";
    try {
        const url = new URL(returnPath || "/account", base);
        // Ensure we stay on the same origin as base.
        const baseUrl = new URL(base);
        if (url.origin !== baseUrl.origin) return baseUrl.toString();
        return url.toString();
    } catch {
        return base;
    }
}

async function stripePost(path: string, body: Record<string, string>) {
    const stripeKey = requireStripeSecretKey();
    const response = await fetch(`https://api.stripe.com/v1/${path}`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${stripeKey}`,
            "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams(body).toString(),
    });
    const data = await response.json();
    if (data?.error) {
        throw new Error(data.error.message || "Stripe request failed");
    }
    return data;
}

async function stripeGet(path: string, query: Record<string, string>) {
    const stripeKey = requireStripeSecretKey();
    const url = new URL(`https://api.stripe.com/v1/${path}`);
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
    const response = await fetch(url.toString(), {
        method: "GET",
        headers: {
            Authorization: `Bearer ${stripeKey}`,
        },
    });
    const data = await response.json();
    if (data?.error) {
        throw new Error(data.error.message || "Stripe request failed");
    }
    return data;
}

async function ensureStripeCustomer(ctx: any) {
    const founder = await ctx.runQuery(api.founders.getCurrent, {});
    if (!founder) {
        throw new Error("Founder profile missing. Sign out and sign in again to initialize your account.");
    }

    let stripeCustomerId: string | undefined = (founder as any).stripeCustomerId;
    if (!stripeCustomerId) {
        const email: string | undefined = (founder as any).email;
        if (!email) {
            throw new Error("Founder email missing; cannot create Stripe customer.");
        }

        const customer = await stripePost("customers", {
            email,
            name: (founder as any).name || "Founder",
            "metadata[founderId]": String(founder._id),
            "metadata[clerkId]": String((founder as any).clerkId),
        });

        stripeCustomerId = customer.id;
        await ctx.runMutation(api.founders.setStripeCustomerId, {
            stripeCustomerId: stripeCustomerId!,
        });
    }

    return { founder, stripeCustomerId: stripeCustomerId! };
}

// Create a Stripe Customer Portal session for the current signed-in founder
export const createCustomerPortalSession = action({
    args: { returnPath: v.optional(v.string()) },
    handler: async (ctx, args) => {
        await requireClerkIdentity(ctx);
        const returnUrl = getReturnUrl(args.returnPath);
        const { stripeCustomerId } = await ensureStripeCustomer(ctx);

        const session = await stripePost("billing_portal/sessions", {
            customer: stripeCustomerId!,
            return_url: returnUrl,
        });

        return { url: session.url as string };
    },
});

export const createCheckoutSession = action({
    args: {
        plan: v.union(v.literal("monthly"), v.literal("annual")),
        returnPath: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        await requireClerkIdentity(ctx);
        const { founder, stripeCustomerId } = await ensureStripeCustomer(ctx);

        const priceId = requireStripePriceId(args.plan);
        const returnUrl = getReturnUrl(args.returnPath || "/account?tab=subscription");
        const successUrl = (() => {
            const u = new URL(returnUrl);
            u.searchParams.set("checkout", "success");
            return u.toString();
        })();
        const cancelUrl = returnUrl;

        const session = await stripePost("checkout/sessions", {
            mode: "subscription",
            customer: stripeCustomerId,
            allow_promotion_codes: "true",
            success_url: successUrl,
            cancel_url: cancelUrl,
            "line_items[0][price]": priceId,
            "line_items[0][quantity]": "1",
            "subscription_data[metadata][founderId]": String((founder as any)._id),
            "subscription_data[metadata][clerkId]": String((founder as any).clerkId),
        });

        return { url: session.url as string };
    },
});

export const getSubscriptionStatus = action({
    args: {},
    handler: async (ctx) => {
        await requireClerkIdentity(ctx);
        const { stripeCustomerId } = await ensureStripeCustomer(ctx);

        const monthlyPriceId = process.env.STRIPE_PRICE_MONTHLY_ID || null;
        const annualPriceId = process.env.STRIPE_PRICE_ANNUAL_ID || null;

        const data = await stripeGet("subscriptions", {
            customer: stripeCustomerId,
            status: "all",
            limit: "10",
        });

        const subs: any[] = Array.isArray(data?.data) ? data.data : [];
        const relevant = subs.find((s) =>
            s && typeof s.status === "string" && ["active", "trialing", "past_due", "unpaid"].includes(s.status),
        );
        if (!relevant) {
            return {
                status: "free" as const,
                plan: null as null | "monthly" | "annual" | "other",
                currentPeriodEnd: null as number | null,
                cancelAtPeriodEnd: null as boolean | null,
            };
        }

        const priceId: string | null =
            relevant?.items?.data?.[0]?.price?.id && typeof relevant.items.data[0].price.id === "string"
                ? relevant.items.data[0].price.id
                : null;
        const plan: null | "monthly" | "annual" | "other" =
            priceId && monthlyPriceId && priceId === monthlyPriceId
                ? "monthly"
                : priceId && annualPriceId && priceId === annualPriceId
                    ? "annual"
                    : priceId
                        ? "other"
                        : null;

        return {
            status: String(relevant.status),
            plan,
            currentPeriodEnd: typeof relevant.current_period_end === "number" ? relevant.current_period_end * 1000 : null,
            cancelAtPeriodEnd: typeof relevant.cancel_at_period_end === "boolean" ? relevant.cancel_at_period_end : null,
        };
    },
});
