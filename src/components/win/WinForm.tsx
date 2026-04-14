import React, { useState, useRef } from 'react';
import { WinType, WinMetrics, WinWithContext, Project } from '../types';
import { TrophyIcon, DollarSignIcon, RocketIcon, MegaphoneIcon, FlagIcon, TrendingUpIcon, PhotoIcon, XMarkIcon } from './icons';

// Premium win type configuration with gradients
const WIN_TYPES: {
  type: WinType;
  icon: React.ReactNode;
  label: string;
  description: string;
  gradient: string;
  bgColor: string;
  color: string;
}[] = [
  {
    type: 'revenue',
    icon: <DollarSignIcon className="h-5 w-5" />,
    label: 'Revenue',
    description: 'Hit a revenue milestone',
    gradient: 'from-emerald-500 to-teal-500',
    bgColor: 'bg-emerald-500/10 border-emerald-500/30',
    color: 'text-emerald-600 dark:text-emerald-400',
  },
  {
    type: 'launch',
    icon: <RocketIcon className="h-5 w-5" />,
    label: 'Launch',
    description: 'Shipped something new',
    gradient: 'from-purple-500 to-indigo-500',
    bgColor: 'bg-purple-500/10 border-purple-500/30',
    color: 'text-purple-600 dark:text-purple-400',
  },
  {
    type: 'growth',
    icon: <TrendingUpIcon className="h-5 w-5" />,
    label: 'Growth',
    description: 'Users, customers, metrics',
    gradient: 'from-blue-500 to-cyan-500',
    bgColor: 'bg-blue-500/10 border-blue-500/30',
    color: 'text-blue-600 dark:text-blue-400',
  },
  {
    type: 'press',
    icon: <MegaphoneIcon className="h-5 w-5" />,
    label: 'Press',
    description: 'Media coverage or mention',
    gradient: 'from-pink-500 to-rose-500',
    bgColor: 'bg-pink-500/10 border-pink-500/30',
    color: 'text-pink-600 dark:text-pink-400',
  },
  {
    type: 'milestone',
    icon: <FlagIcon className="h-5 w-5" />,
    label: 'Milestone',
    description: 'Personal or business goal',
    gradient: 'from-orange-500 to-amber-500',
    bgColor: 'bg-orange-500/10 border-orange-500/30',
    color: 'text-orange-600 dark:text-orange-400',
  },
];

interface WinFormProps {
  win?: WinWithContext | null;
  defaults?: Partial<{
    projectId?: string;
    title: string;
    description?: string;
    type: WinType;
    metrics?: WinMetrics;
    screenshotBase64?: string;
    linkedTaskIds?: string[];
    isPublic: boolean;
    happenedAt: number;
  }>;
  projects: Project[];
  onSave: (data: {
    projectId?: string;
    title: string;
    description?: string;
    type: WinType;
    metrics?: WinMetrics;
    screenshotBase64?: string;
    linkedTaskIds?: string[];
    isPublic: boolean;
    happenedAt: number;
  }) => void;
  onClose: () => void;
}

export const WinForm: React.FC<WinFormProps> = ({ win, defaults, projects, onSave, onClose }) => {
  const source = win ?? defaults;

  const [type, setType] = useState<WinType>(source?.type || 'milestone');
  const [title, setTitle] = useState(source?.title || '');
  const [description, setDescription] = useState(source?.description || '');
  const [projectId, setProjectId] = useState<string | undefined>(source?.projectId);
  const isPublic = true;
  const [happenedAt, setHappenedAt] = useState<string>(
    source?.happenedAt
      ? new Date(source.happenedAt).toISOString().split('T')[0]
      : new Date().toISOString().split('T')[0]
  );

  // Metrics state
  const [showMetrics, setShowMetrics] = useState(() => {
    const m = source?.metrics;
    return !!(m && (m.value !== undefined || m.previousValue !== undefined || m.label));
  });
  const [metricValue, setMetricValue] = useState<string>(source?.metrics?.value?.toString() || '');
  const [metricUnit, setMetricUnit] = useState(source?.metrics?.unit || '$');
  const [metricPreviousValue, setMetricPreviousValue] = useState<string>(
    source?.metrics?.previousValue?.toString() || ''
  );
  const [metricLabel, setMetricLabel] = useState(source?.metrics?.label || '');

  // Screenshot state
  const [screenshotBase64, setScreenshotBase64] = useState<string | undefined>(source?.screenshotBase64);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedType = WIN_TYPES.find(t => t.type === type) || WIN_TYPES[4];

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 500 * 1024) {
      alert('Image must be smaller than 500KB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      setScreenshotBase64(result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const metrics: WinMetrics | undefined = showMetrics && metricValue
      ? {
          value: parseFloat(metricValue),
          unit: metricUnit || undefined,
          previousValue: metricPreviousValue ? parseFloat(metricPreviousValue) : undefined,
          label: metricLabel || undefined,
        }
      : undefined;

    onSave({
      projectId: projectId || undefined,
      title: title.trim(),
      description: description.trim() || undefined,
      type,
      metrics,
      screenshotBase64,
      linkedTaskIds: win?.linkedTaskIds ?? defaults?.linkedTaskIds,
      isPublic,
      happenedAt: new Date(happenedAt).getTime(),
    });
  };

  // Calculate preview growth
  const previewGrowth = metricValue && metricPreviousValue && parseFloat(metricPreviousValue) > 0
    ? ((parseFloat(metricValue) - parseFloat(metricPreviousValue)) / parseFloat(metricPreviousValue)) * 100
    : null;

  const formatMetric = (value: string, unit: string) => {
    if (!value) return '';
    const num = parseFloat(value);
    if (unit === '$') return `$${num.toLocaleString()}`;
    if (unit === '%') return `${num}%`;
    if (unit) return `${num.toLocaleString()} ${unit}`;
    return num.toLocaleString();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Premium Header */}
      <div className="flex items-center gap-4">
        <div className={`p-3 rounded-2xl bg-gradient-to-br ${selectedType.gradient} shadow-lg`}>
          <TrophyIcon className="h-6 w-6 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-foreground">{win ? 'Edit Win' : 'Log a Win'}</h2>
          <p className="text-sm text-muted-foreground">Celebrate your progress with the community</p>
        </div>
      </div>

      {/* Win Type Selector - Premium Cards */}
      <div>
        <label className="block text-sm font-semibold text-foreground mb-3">What kind of win is this?</label>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {WIN_TYPES.map((wt) => (
            <button
              key={wt.type}
              type="button"
              onClick={() => setType(wt.type)}
              className={`relative group flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-300 ${
                type === wt.type
                  ? `${wt.bgColor} ${wt.color} border-current shadow-lg`
                  : 'border-border bg-card hover:border-foreground/20 text-muted-foreground hover:text-foreground'
              }`}
            >
              {/* Glow effect when selected */}
              {type === wt.type && (
                <div className={`absolute -inset-px bg-gradient-to-br ${wt.gradient} opacity-20 blur-xl rounded-xl`} />
              )}
              <div className="relative">
                {wt.icon}
              </div>
              <span className="relative text-xs font-semibold">{wt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Title - Premium Input */}
      <div>
        <label htmlFor="win-title" className="block text-sm font-semibold text-foreground mb-2">
          What did you achieve? <span className="text-red-500">*</span>
        </label>
        <input
          id="win-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Hit $10k MRR!"
          className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all text-base"
          required
        />
      </div>

      {/* Description - Premium Textarea */}
      <div>
        <label htmlFor="win-description" className="block text-sm font-semibold text-foreground mb-2">
          Tell the story
        </label>
        <textarea
          id="win-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Share what led to this win, what you learned, or advice for others..."
          rows={3}
          className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all resize-none"
        />
      </div>

      {/* Metrics Section - Premium Toggle */}
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setShowMetrics(!showMetrics)}
          className={`w-full flex items-center justify-between p-4 rounded-xl border transition-all ${
            showMetrics
              ? `${selectedType.bgColor} border-current`
              : 'border-border bg-card hover:border-foreground/20'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${showMetrics ? selectedType.color : 'text-muted-foreground'}`}>
              <TrendingUpIcon className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className={`text-sm font-semibold ${showMetrics ? selectedType.color : 'text-foreground'}`}>
                Add metrics
              </div>
              <div className="text-xs text-muted-foreground">Show numbers like revenue, users, or growth %</div>
            </div>
          </div>
          <div className={`w-12 h-7 rounded-full transition-all ${showMetrics ? `bg-gradient-to-r ${selectedType.gradient}` : 'bg-secondary'} p-1`}>
            <div className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${showMetrics ? 'translate-x-5' : 'translate-x-0'}`} />
          </div>
        </button>

        {showMetrics && (
          <div className={`p-5 rounded-xl border ${selectedType.bgColor} space-y-4`}>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-2">Value</label>
                <input
                  type="number"
                  value={metricValue}
                  onChange={(e) => setMetricValue(e.target.value)}
                  placeholder="10000"
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-2">Unit</label>
                <select
                  value={metricUnit}
                  onChange={(e) => setMetricUnit(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer"
                >
                  <option value="$">$ (USD)</option>
                  <option value="%">% (Percent)</option>
                  <option value="users">Users</option>
                  <option value="customers">Customers</option>
                  <option value="downloads">Downloads</option>
                  <option value="">None</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-2">
                  Previous value <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <input
                  type="number"
                  value={metricPreviousValue}
                  onChange={(e) => setMetricPreviousValue(e.target.value)}
                  placeholder="5000"
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-2">Label</label>
                <input
                  type="text"
                  value={metricLabel}
                  onChange={(e) => setMetricLabel(e.target.value)}
                  placeholder="Monthly Recurring Revenue"
                  className="w-full px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>
            </div>

            {/* Live Preview */}
            {metricValue && (
              <div className="p-4 rounded-xl bg-background/50 border border-border/50">
                <div className="text-xs font-medium text-muted-foreground mb-2">Preview</div>
                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-bold text-foreground">
                    {formatMetric(metricValue, metricUnit)}
                  </span>
                  {previewGrowth !== null && (
                    <span className={`text-sm font-bold px-2 py-0.5 rounded-lg ${
                      previewGrowth >= 0
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-red-500/15 text-red-600 dark:text-red-400'
                    }`}>
                      {previewGrowth >= 0 ? '+' : ''}{previewGrowth.toFixed(1)}%
                    </span>
                  )}
                </div>
                {metricLabel && (
                  <div className="text-xs text-muted-foreground mt-1">{metricLabel}</div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Screenshot Upload - Premium */}
      <div>
        <label className="block text-sm font-semibold text-foreground mb-3">Add a screenshot</label>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleScreenshotUpload}
          accept="image/*"
          className="hidden"
        />
        {screenshotBase64 ? (
          <div className="relative rounded-2xl border border-border overflow-hidden group">
            <img
              src={screenshotBase64}
              alt="Screenshot preview"
              className="w-full h-auto max-h-48 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <button
              type="button"
              onClick={() => setScreenshotBase64(undefined)}
              className="absolute top-3 right-3 p-2 rounded-xl bg-black/50 backdrop-blur-sm text-white hover:bg-black/70 transition-all"
            >
              <XMarkIcon />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-3 right-3 px-3 py-1.5 rounded-lg bg-black/50 backdrop-blur-sm text-white text-xs font-medium hover:bg-black/70 transition-all opacity-0 group-hover:opacity-100"
            >
              Replace
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full p-8 rounded-2xl border-2 border-dashed border-border hover:border-foreground/30 bg-card hover:bg-secondary/30 transition-all flex flex-col items-center gap-3 text-muted-foreground hover:text-foreground group"
          >
            <div className="p-3 rounded-xl bg-secondary group-hover:bg-secondary/80 transition-colors">
              <PhotoIcon className="h-6 w-6" />
            </div>
            <div className="text-center">
              <div className="text-sm font-medium">Click to upload</div>
              <div className="text-xs text-muted-foreground">PNG, JPG up to 500KB</div>
            </div>
          </button>
        )}
      </div>

      {/* Project & Date Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="win-project" className="block text-sm font-semibold text-foreground mb-2">
            Link to project
          </label>
          <select
            id="win-project"
            value={projectId || ''}
            onChange={(e) => setProjectId(e.target.value || undefined)}
            className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all cursor-pointer"
          >
            <option value="">No project</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="win-date" className="block text-sm font-semibold text-foreground mb-2">
            When did this happen?
          </label>
          <input
            id="win-date"
            type="date"
            value={happenedAt}
            onChange={(e) => setHappenedAt(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
            className="w-full px-4 py-3 rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          />
        </div>
      </div>

      {/* Info Banner */}
      <div className={`p-4 rounded-xl ${selectedType.bgColor} border border-current/20`}>
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-lg ${selectedType.color}`}>
            <TrophyIcon className="w-4 h-4" />
          </div>
          <div>
            <div className={`text-sm font-medium ${selectedType.color}`}>Share your win with the community</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Wins appear in the public feed and on your founder playbook page.
            </div>
          </div>
        </div>
      </div>

      {/* Actions - Premium Buttons */}
      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!title.trim()}
          className={`px-6 py-2.5 rounded-xl text-sm font-semibold text-white shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none hover:-translate-y-0.5 bg-gradient-to-r ${selectedType.gradient} hover:shadow-xl`}
        >
          {win ? 'Save Changes' : 'Share Win'}
        </button>
      </div>
    </form>
  );
};
