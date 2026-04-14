
export interface StrategistPersona {
  id: string;
  role: string; // e.g., "CEO", "CMO"
  name: string;
  description: string;
  style: string;
  philosophy: string;
  icon?: string; // For UI mapping
}

export interface Subtask {
  id: string;
  content: string;
  completed: boolean;
}

export type TaskCategory = 'Development' | 'Marketing' | 'Design' | 'Strategy' | 'Operations' | 'General';

export type NeedleMoverOutcome =
  | 'Revenue'
  | 'Active users'
  | 'Retention'
  | 'Conversions'
  | 'Distribution'
  | 'Product-market fit';

export interface NeedleMoverDetails {
  outcome: NeedleMoverOutcome;
  metricLabel?: string;
  baseline?: number;
  target?: number;
  timeHorizonDays?: number;
  hypothesis?: string;
}

export interface Task {
  id: string;
  content: string;
  completed: boolean;
  createdAt?: number;   // epoch ms
  completedAt?: number; // epoch ms
  impact: number; // 1-5
  urgency: number; // 1-5
  effort: number; // 1-5
  category: TaskCategory;
  isNeedleMover?: boolean; // High-impact task that moves the needle forward
  isFocus?: boolean; // Pinned into the Focus area (max 3 active)
  needleMover?: NeedleMoverDetails;

  // Public Roadmap & Social
  isPublic?: boolean;      // Visible on public landing page
  votes?: number;          // Community upvotes/hype
  voterIds?: string[];     // IDs of users who voted (to prevent duplicates)

  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
  subtasks?: Subtask[];
}

export type ProjectStatus = 'Idea' | 'Planning' | 'In Progress' | 'Launch Prep' | 'Live' | 'Archived';

export type ProjectPlatform = 'Web' | 'iOS' | 'Android' | 'Both';
export type ProjectBuildStyle = 'Frontend' | 'Backend' | 'Full-stack' | 'Recommend';
export type ProjectAuth = 'None' | 'Basic' | 'Social';
export type ProjectPayments = 'None' | 'Subscriptions' | 'One-time' | 'IAP';
export type ProjectDataComplexity = 'Simple' | 'Files' | 'Realtime' | 'Offline';
export type ProjectCompliance = 'Standard' | 'Payments' | 'High-sensitivity';

export type RevenueKind = 'MRR' | 'ARR' | 'Lifetime';

export type ProjectCoreFeature =
  | 'Analytics'
  | 'Notifications'
  | 'Search'
  | 'Collaboration'
  | 'AI'
  | 'Integrations'
  | 'Admin'
  | 'Public Profile';

export type ProjectHostingTarget =
  | 'Vercel'
  | 'Netlify'
  | 'Fly.io'
  | 'Render'
  | 'AWS'
  | 'App Store'
  | 'Play Store'
  | 'Other';

export interface ProjectSetup {
  platform: ProjectPlatform;
  buildStyle: ProjectBuildStyle;
  auth: ProjectAuth;
  payments: ProjectPayments;
  dataComplexity: ProjectDataComplexity;
  coreFeatures: ProjectCoreFeature[];
  hostingTarget: ProjectHostingTarget;
  compliance: ProjectCompliance;
}

export interface MRRDataPoint {
  date: string;  // YYYY-MM format
  value: number; // MRR in dollars
}

export interface Project {
  id: string;
  name: string;
  tagline?: string;
  description: string;
  status: ProjectStatus;
  createdAt?: number;  // epoch ms
  shippedAt?: number;  // epoch ms (when status first became Live)
  logo?: string; // base64 image
  isPublic?: boolean; // shows in Startup Zone

  // Optional project links (for quick access / sharing)
  links?: {
    website?: string;
    twitter?: string;
    github?: string;
    instagram?: string;
    tiktok?: string;
    youtube?: string;
    facebook?: string;
  };

  // Stripe Integration (per project) - User pastes their restricted API key
  stripeSecretKey?: string;  // rk_live_xxx or sk_test_xxx
  stripeAccountId?: string;
  stripeAccountStatus?: 'unconnected' | 'connected' | 'restricted' | 'pending';

  // Revenue Data
  revenueKind?: RevenueKind; // Display label when not synced from Stripe
  currentRevenue: number;
  targetRevenue: number;
  mrrHistory?: MRRDataPoint[];
  lastMrrSync?: string; // ISO timestamp

  // Optional setup metadata used for template roadmaps
  setup?: ProjectSetup;

  tasks: Task[];
}

export interface ScheduleItem {
  id: string;
  title: string;
  startTime: string; // e.g., "09:00"
  duration: number; // in minutes
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  personaId?: string;
  timestamp: number;
}

// Win types for logging and sharing founder achievements
export type WinType = 'revenue' | 'launch' | 'growth' | 'press' | 'milestone';

export interface WinMetrics {
  value?: number;
  unit?: string;
  previousValue?: number;
  label?: string;
}

export interface Win {
  id: string;
  founderId: string;
  projectId?: string;
  title: string;
  description?: string;
  type: WinType;
  metrics?: WinMetrics;
  screenshotBase64?: string;
  linkedTaskIds?: string[];
  isPublic: boolean;
  votes?: number;
  voterIds?: string[];
  happenedAt: number;
  createdAt: number;
}

export interface WinWithContext extends Win {
  founderName: string;
  founderAvatar?: string;
  projectName?: string;
  projectLogo?: string;
}
