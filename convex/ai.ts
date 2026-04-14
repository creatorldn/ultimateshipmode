import OpenAI from "openai";
import { v } from "convex/values";
import { action } from "./_generated/server";
import { requireClerkIdentity } from "./auth";
import { api } from "./_generated/api";

const MODEL = "gpt-4o-mini";

async function requirePro(ctx: any) {
  // If billing isn't configured, fail closed (AI disabled).
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("AI is disabled until billing is configured (missing STRIPE_SECRET_KEY).");
  }

  const sub = await ctx.runAction(api.stripe.getSubscriptionStatus, {});
  if (!sub || sub.status === "free") {
    throw new Error("Pro subscription required to use AI features.");
  }
}

let cachedClient: OpenAI | null = null;
function getOpenAI() {
  if (cachedClient) return cachedClient;
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error("Missing OPENAI_API_KEY. Set it in your Convex environment.");
  }
  cachedClient = new OpenAI({ apiKey: key });
  return cachedClient;
}

async function chat(prompt: string, systemPrompt?: string): Promise<string> {
  const openai = getOpenAI();
  const messages: OpenAI.ChatCompletionMessageParam[] = [];

  if (systemPrompt) {
    messages.push({ role: "system", content: systemPrompt });
  }
  messages.push({ role: "user", content: prompt });

  try {
    const response = await openai.chat.completions.create({
      model: MODEL,
      messages,
      temperature: 0.7,
    });

    return response.choices[0]?.message?.content ?? "";
  } catch (err: any) {
    console.error("OpenAI request failed", err);
    const message =
      typeof err?.message === "string"
        ? err.message
        : "Unknown error";
    throw new Error(
      `AI request failed. Verify OPENAI_API_KEY and model access. (${message})`,
    );
  }
}

export const generateStrategicBrief = action({
  args: {
    persona: v.object({
      id: v.string(),
      role: v.string(),
      name: v.string(),
      description: v.string(),
      style: v.string(),
      philosophy: v.string(),
    }),
    projects: v.array(
      v.object({
        id: v.string(),
        name: v.string(),
        description: v.string(),
        status: v.string(),
        tasks: v.array(
          v.object({
            id: v.string(),
            content: v.string(),
            completed: v.boolean(),
            impact: v.number(),
            urgency: v.number(),
            effort: v.number(),
          }),
        ),
      }),
    ),
  },
  handler: async (ctx, args) => {
    await requireClerkIdentity(ctx);
    await requirePro(ctx);

    const dayOfWeek = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(
      new Date(),
    );

    const ceoSchedulePrompt =
      args.persona.id === "p7"
        ? `
4.  **Create a Daily Schedule:** After the brief, create a time-blocked schedule for the top 3 tasks between 8 AM and 8 PM. Include realistic durations and at least one break. Output this schedule ONLY inside a single JSON code block. The JSON object must be an array of schedule items. Each item must have: an "id" (use the original task id if it's a task, or a new unique id like "break1" for non-tasks), a "title", a "startTime" in "HH:mm" 24-hour format, and a "duration" in minutes.
    Example:
    \`\`\`json
    [
        { "id": "t1", "title": "Integrate StoreKit for payments", "startTime": "09:00", "duration": 120 },
        { "id": "break1", "title": "Lunch Break", "startTime": "12:00", "duration": 60 },
        { "id": "t2", "title": "Design the new onboarding flow", "startTime": "13:00", "duration": 90 },
        { "id": "t3", "title": "Write App Store description copy", "startTime": "15:00", "duration": 45 }
    ]
    \`\`\`
`
        : "";

    const systemPrompt = `You are an expert executive function coach for a solo founder. Your goal is to create a realistic, prioritized, and motivating daily action plan.

Your current persona is **The ${args.persona.name}** (${args.persona.role}). You must adopt the following persona for your entire response:
- **Style**: ${args.persona.style}
- **Philosophy**: ${args.persona.philosophy}`;

    const prompt = `It is currently ${dayOfWeek}.

Here is the current state of all active projects and their tasks. Each task is rated on a 1-5 scale for Impact (value delivered), Urgency (time-sensitivity), and Effort (difficulty/time to complete).
${args.projects
  .filter((p) => p.status !== "Archived" && p.tasks.filter((t) => !t.completed).length > 0)
  .map(
    (p) => `
---
**Project: ${p.name}** (Status: ${p.status})
**Description:** ${p.description}
**Incomplete Tasks:**
${p.tasks
  .filter((t) => !t.completed)
  .map(
    (t) =>
      `- [ ] ${t.content} (id: ${t.id}, Impact: ${t.impact}, Urgency: ${t.urgency}, Effort: ${t.effort})`,
  )
  .join("\n") || "  - None"}
`,
  )
  .join("\n")}
---

Based on all this information, generate a "Daily Strategic Brief" for today. Your brief must:
1.  **Analyze and Prioritize:** Following your persona's philosophy, identify the top 3 "leverage" tasks for the day. High impact, high urgency, and low effort tasks are generally top priorities. A task for a 'Launch Prep' project is more urgent than a task for an 'Idea' project.
2.  **Write the Brief in Character:** Generate the entire response in the voice of **The ${args.persona.name}**.
3.  **Structure the Brief:**
    - Start with a short, persona-driven opening statement.
    - List the 3 prioritized tasks in a clear, ordered list.
    - For each task, provide a concise justification (1-2 sentences) explaining *why* it's a priority today, according to your persona's logic and the task's ratings.
    - End with a short, motivational, or directive closing statement that aligns with your persona.
${ceoSchedulePrompt}

Format the brief part in clear, scannable markdown. Use headings, bold text, and lists.
`;

    const text = await chat(prompt, systemPrompt);
    let brief = text;
    let schedule: Array<{
      id: string;
      title: string;
      startTime: string;
      duration: number;
    }> | null = null;

    if (args.persona.id === "p7" && text.includes("```json")) {
      const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch && jsonMatch[1]) {
        try {
          const parsedSchedule = JSON.parse(jsonMatch[1]);
          if (
            Array.isArray(parsedSchedule) &&
            parsedSchedule.every(
              (item) =>
                item &&
                typeof item.id === "string" &&
                typeof item.title === "string" &&
                typeof item.startTime === "string" &&
                typeof item.duration === "number",
            )
          ) {
            schedule = parsedSchedule;
          }
          brief = text.replace(/```json\s*([\s\S]*?)\s*```/, "").trim();
        } catch (e) {
          console.error("Failed to parse schedule JSON:", e);
        }
      }
    }

    return { brief, schedule };
  },
});

export const breakDownTask = action({
  args: { taskContent: v.string() },
  handler: async (ctx, args) => {
    await requireClerkIdentity(ctx);
    await requirePro(ctx);

    const prompt = `I have a task: "${args.taskContent}".
Break this task down into 3 to 5 smaller, concrete, actionable steps (subtasks) that I can do to complete it.
Keep them short (under 10 words each).
Return ONLY a JSON array of strings.
Example: ["Research competitors", "Draft initial sketch", "Review with team"]`;

    const text = await chat(prompt);
    const jsonMatch =
      text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];

    try {
      const raw = jsonMatch[1] || jsonMatch[0];
      const steps = JSON.parse(raw);
      if (!Array.isArray(steps)) return [];
      return steps.filter((s) => typeof s === "string").slice(0, 8);
    } catch {
      return [];
    }
  },
});

export const sendChatMessage = action({
  args: {
    history: v.array(
      v.object({
        id: v.string(),
        role: v.union(v.literal("user"), v.literal("model")),
        text: v.string(),
        personaId: v.optional(v.string()),
        timestamp: v.number(),
      }),
    ),
    newMessage: v.string(),
    persona: v.object({
      id: v.string(),
      role: v.string(),
      name: v.string(),
      description: v.string(),
      style: v.string(),
      philosophy: v.string(),
    }),
    projects: v.array(
      v.object({
        id: v.string(),
        name: v.string(),
        description: v.string(),
        status: v.string(),
        tasks: v.array(
          v.object({
            id: v.string(),
            content: v.string(),
            completed: v.boolean(),
            impact: v.number(),
            urgency: v.number(),
            effort: v.number(),
          }),
        ),
      }),
    ),
  },
  handler: async (ctx, args) => {
    await requireClerkIdentity(ctx);
    await requirePro(ctx);

    const projectContext = args.projects
      .map(
        (p) =>
          `- ${p.name} (${p.status}): ${p.description} [Tasks: ${
            p.tasks.filter((t) => !t.completed).length
          } remaining]`,
      )
      .join("\n");

    const systemPrompt = `You are **${args.persona.name}**, the **${args.persona.role}** of this company.
**Description:** ${args.persona.description}
**Style:** ${args.persona.style}
**Philosophy:** ${args.persona.philosophy}

You are advising a solo founder. Be concise, specific, and actionable.

Current projects:
${projectContext}`;

    const openai = getOpenAI();
    const messages: OpenAI.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
    ];

    // Add conversation history (last 12 messages)
    const recentHistory = args.history.slice(-12);
    for (const msg of recentHistory) {
      messages.push({
        role: msg.role === "user" ? "user" : "assistant",
        content: msg.text,
      });
    }

    // Add the new message
    messages.push({ role: "user", content: args.newMessage });

    const response = await openai.chat.completions.create({
      model: MODEL,
      messages,
      temperature: 0.7,
    });

    return response.choices[0]?.message?.content ?? "";
  },
});

export const getProjectOnboardingQuestions = action({
  args: {
    seed: v.string(),
  },
  handler: async (ctx, args) => {
    await requireClerkIdentity(ctx);
    await requirePro(ctx);

    if (!process.env.OPENAI_API_KEY) {
      throw new Error("Missing OPENAI_API_KEY. Set it in your Convex environment.");
    }

    const prompt = `You are a product onboarding assistant for a founder planning a new software project.

Given the founder's initial idea, ask the most relevant questions to generate a tailored starter roadmap.

Initial idea:
${JSON.stringify(args.seed)}

Rules:
- Ask 5 to 7 questions max.
- Keep each question short and beginner-friendly.
- Focus on: platform, build style (frontend/backend/full-stack), auth, payments, data complexity, core feature pack, hosting/release target, compliance.
- Return ONLY a JSON array of strings.`;

    const text = await chat(prompt);
    const jsonMatch =
      text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      throw new Error("AI returned no JSON array of questions.");
    }

    try {
      const raw = jsonMatch[1] || jsonMatch[0];
      const questions = JSON.parse(raw);
      if (!Array.isArray(questions)) {
        throw new Error("AI returned invalid questions format.");
      }
      return questions
        .filter((q) => typeof q === "string")
        .map((q) => q.trim())
        .filter((q) => q.length > 0)
        .slice(0, 7);
    } catch (e) {
      console.error("Failed to parse onboarding questions JSON", { text });
      throw new Error("AI returned invalid JSON for onboarding questions.");
    }
  },
});

type ProjectDraftTask = {
  content: string;
  category: string;
  impact?: number;
  urgency?: number;
  effort?: number;
  isNeedleMover?: boolean;
  startDate?: string;
  endDate?: string;
};

function clamp1to5(value: unknown, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.max(1, Math.min(5, Math.round(value)));
}

function scheduleTasks(tasks: ProjectDraftTask[]): ProjectDraftTask[] {
  const today = new Date();
  const todayDayNumber = Math.floor(
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000,
  );
  const toYmdFromDayNumber = (dayNumber: number) => {
    const utc = new Date(dayNumber * 86400000);
    const y = utc.getUTCFullYear();
    const m = String(utc.getUTCMonth() + 1).padStart(2, "0");
    const d = String(utc.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  let cursorDay = todayDayNumber;
  return tasks.map((t) => {
    if (t.startDate) return t;
    const effort = clamp1to5(t.effort, 3);
    const durationDays = Math.max(1, Math.min(7, Math.round(effort * 1.25)));
    const startDay = cursorDay;
    const endDay = cursorDay + Math.max(0, durationDays - 1);
    cursorDay += Math.max(1, Math.ceil(durationDays * 0.75));
    return { ...t, startDate: toYmdFromDayNumber(startDay), endDate: toYmdFromDayNumber(endDay) };
  });
}

export const generateProjectDraft = action({
  args: {
    seed: v.string(),
    qa: v.array(
      v.object({
        question: v.string(),
        answer: v.string(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    await requireClerkIdentity(ctx);
    await requirePro(ctx);

    if (!process.env.OPENAI_API_KEY) {
      throw new Error("Missing OPENAI_API_KEY. Set it in your Convex environment.");
    }

    const hasQA = args.qa && args.qa.length > 0;
    const qaSection = hasQA
      ? `

Q/A:
${JSON.stringify(args.qa)}`
      : "";

    const systemPrompt = `You are a founder onboarding assistant. You help create structured project setups and starter roadmaps. Always respond with valid JSON only, no markdown or extra text.`;

    const prompt = `Create a structured project setup and a starter roadmap based on the founder's project idea${hasQA ? " and their answers to clarifying questions" : ""}.

Initial idea:
${JSON.stringify(args.seed)}
${qaSection}

Return ONLY valid JSON with this schema:
{
  "name": string,
  "description": string,
  "setup": {
    "platform": "Web" | "iOS" | "Android" | "Both",
    "buildStyle": "Recommend" | "Frontend" | "Backend" | "Full-stack",
    "auth": "None" | "Basic" | "Social",
    "payments": "None" | "Subscriptions" | "One-time" | "IAP",
    "dataComplexity": "Simple" | "Files" | "Realtime" | "Offline",
    "coreFeatures": string[],
    "hostingTarget": "Vercel" | "Netlify" | "Fly.io" | "Render" | "AWS" | "App Store" | "Play Store" | "Other",
    "compliance": "Standard" | "Payments" | "High-sensitivity"
  },
  "tasks": Array<{
    "content": string,
    "category": "Development" | "Marketing" | "Design" | "Strategy" | "Operations" | "General",
    "impact": number, "urgency": number, "effort": number,
    "isNeedleMover": boolean
  }>
}

Constraints:
- Keep tasks between 12 and 24 items.
- Use clear, concrete task titles (not paragraphs).
- Use impact/urgency/effort integers 1..5.
- Do not include any markdown or extra text.`;

    const text = await chat(prompt, systemPrompt);
    const jsonMatch =
      text.match(/```json\s*([\s\S]*?)\s*```/) || text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("AI returned no JSON", { text });
      throw new Error("AI returned no JSON. Try again.");
    }

    const raw = jsonMatch[1] || jsonMatch[0];
    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      console.error("AI returned invalid JSON for project draft", { text });
      throw new Error("AI returned invalid JSON for the project draft. Try again.");
    }

    const name = typeof parsed?.name === "string" ? parsed.name : "New Project";
    const description = typeof parsed?.description === "string" ? parsed.description : args.seed;
    const setup = parsed?.setup && typeof parsed.setup === "object" ? parsed.setup : {};

    const tasksRaw: any[] = Array.isArray(parsed?.tasks) ? parsed.tasks : [];
    const tasks: ProjectDraftTask[] = scheduleTasks(
      tasksRaw
        .filter((t) => t && typeof t === "object")
        .map((t) => ({
          content: typeof t.content === "string" ? t.content : "",
          category: typeof t.category === "string" ? t.category : "General",
          impact: clamp1to5(t.impact, 4),
          urgency: clamp1to5(t.urgency, 3),
          effort: clamp1to5(t.effort, 3),
          isNeedleMover: !!t.isNeedleMover,
        }))
        .filter((t) => t.content.trim().length > 0)
        .slice(0, 24),
    );

    return { name, description, setup, tasks };
  },
});
