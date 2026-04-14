import React from 'react';
import { WinWithContext, WinType } from '../types';
import { TrophyIcon, DollarSignIcon, RocketIcon, MegaphoneIcon, FlagIcon, PencilIcon, TrashIcon, ShareIcon, TrendingUpIcon } from './icons';

const winTypeConfig: Record<WinType, { icon: React.ReactNode; label: string; color: string; bgColor: string; gradient: string }> = {
  revenue: {
    icon: <DollarSignIcon className="h-4 w-4" />,
    label: 'Revenue',
    color: 'text-emerald-600 dark:text-emerald-400',
    bgColor: 'bg-emerald-500/8 border-emerald-500/15',
    gradient: 'from-emerald-500/20 to-emerald-500/5',
  },
  launch: {
    icon: <RocketIcon className="h-4 w-4" />,
    label: 'Launch',
    color: 'text-purple-600 dark:text-purple-400',
    bgColor: 'bg-purple-500/8 border-purple-500/15',
    gradient: 'from-purple-500/20 to-purple-500/5',
  },
  growth: {
    icon: <TrendingUpIcon className="h-4 w-4" />,
    label: 'Growth',
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-500/8 border-blue-500/15',
    gradient: 'from-blue-500/20 to-blue-500/5',
  },
  press: {
    icon: <MegaphoneIcon className="h-4 w-4" />,
    label: 'Press',
    color: 'text-pink-600 dark:text-pink-400',
    bgColor: 'bg-pink-500/8 border-pink-500/15',
    gradient: 'from-pink-500/20 to-pink-500/5',
  },
  milestone: {
    icon: <FlagIcon className="h-4 w-4" />,
    label: 'Milestone',
    color: 'text-orange-600 dark:text-orange-400',
    bgColor: 'bg-orange-500/8 border-orange-500/15',
    gradient: 'from-orange-500/20 to-orange-500/5',
  },
};

interface WinCardProps {
  win: WinWithContext;
  onEdit?: (win: WinWithContext) => void;
  onDelete?: (winId: string) => void;
  onShare?: (win: WinWithContext) => void;
  showActions?: boolean;
  density?: 'default' | 'compact' | 'horizontal' | 'list';
  onClick?: (win: WinWithContext) => void;
  selected?: boolean;
  voteSlot?: React.ReactNode;
}

export const WinCard: React.FC<WinCardProps> = ({
  win,
  onEdit,
  onDelete,
  onShare,
  showActions = true,
  density = 'default',
  onClick,
  selected = false,
  voteSlot,
}) => {
  const config = winTypeConfig[win.type];
  const isClickable = !!onClick;

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatCompactDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const formatMetricValue = (value: number, unit?: string) => {
    if (unit === '$' || unit === 'USD') {
      return `$${value.toLocaleString()}`;
    }
    if (unit === '%') {
      return `${value}%`;
    }
    if (unit) {
      return `${value.toLocaleString()} ${unit}`;
    }
    return value.toLocaleString();
  };

  const calculateGrowthPercentage = () => {
    if (!win.metrics?.value || !win.metrics?.previousValue) return null;
    if (win.metrics.previousValue === 0) return null;
    const growth = ((win.metrics.value - win.metrics.previousValue) / win.metrics.previousValue) * 100;
    return growth;
  };

  const growthPercentage = calculateGrowthPercentage();

  const isCompact = density === 'compact';
  const isHorizontal = density === 'horizontal';
  const isList = density === 'list';
  const outerPadding = isCompact ? 'p-4' : 'p-5';
  const headerGap = isCompact ? 'gap-2.5' : 'gap-3';
  const iconWrap = isCompact ? 'p-2 rounded-lg' : 'p-2.5 rounded-xl';
  const titleClass = isCompact ? 'text-[13px]' : 'text-[15px]';
  const descriptionClass = isCompact ? 'text-[13px] mb-3' : 'text-sm mb-4';
  const metricWrap = isCompact ? 'p-3 mb-3' : 'p-4 mb-4';
  const metricValueClass = isCompact ? 'text-xl' : 'text-2xl';
  const footerPadding = isCompact ? 'pt-3' : 'pt-4';
  const screenshotMax = isCompact ? 'max-h-40' : 'max-h-52';

  if (isHorizontal) {
    const hasMetric = win.metrics?.value !== undefined;
    const hasDelta = growthPercentage !== null;
    const taskCount = Array.isArray(win.linkedTaskIds) ? win.linkedTaskIds.length : 0;

    return (
      <div
        onClick={() => onClick?.(win)}
        className={`group relative bg-card rounded-xl border border-border p-4 transition-all duration-300 hover:border-foreground/10 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(0,0,0,0.2)] ${isClickable ? 'cursor-pointer' : ''}`}
      >
        <div className={`absolute inset-0 rounded-xl bg-gradient-to-br ${config.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />

        <div className="relative flex flex-col sm:flex-row sm:items-center gap-4">
          {/* Left: type icon */}
          <div className={`shrink-0 flex items-center gap-3`}>
            <div className={`p-2.5 rounded-xl ${config.bgColor} ${config.color} border shrink-0`}>
              {config.icon}
            </div>
            <div className="sm:hidden">
              <div className={`text-[11px] font-semibold uppercase tracking-wide ${config.color}`}>{config.label}</div>
              <div className="text-[11px] text-muted-foreground font-mono">{formatCompactDate(win.happenedAt)}</div>
            </div>
          </div>

          {/* Middle: content */}
          <div className="min-w-0 flex-1">
            <div className="hidden sm:flex items-center gap-2 text-[11px] mb-1">
              <span className={`font-semibold uppercase tracking-wide ${config.color}`}>{config.label}</span>
              {win.projectName && (
                <span className="text-muted-foreground truncate">• {win.projectName}</span>
              )}
              <span className="text-muted-foreground/40">•</span>
              <span className="font-mono text-muted-foreground/70">{formatCompactDate(win.happenedAt)}</span>
              {taskCount > 0 && (
                <>
                  <span className="text-muted-foreground/40">•</span>
                  <span className="px-2 py-0.5 rounded-full bg-secondary/50 border border-border/60 text-muted-foreground">
                    from {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
                  </span>
                </>
              )}
              {win.screenshotBase64 && (
                <>
                  <span className="text-muted-foreground/40">•</span>
                  <span className="px-2 py-0.5 rounded-full bg-secondary/50 border border-border/60 text-muted-foreground">
                    screenshot
                  </span>
                </>
              )}
            </div>

            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground leading-snug line-clamp-2">
                  {win.title}
                </h3>
                {(win.metrics?.label || win.description) && (
                  <div className="mt-1 text-[12px] text-muted-foreground line-clamp-2">
                    {win.metrics?.label ? win.metrics.label : win.description}
                  </div>
                )}

                <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
                  {win.founderAvatar ? (
                    <img
                      src={win.founderAvatar}
                      alt={win.founderName}
                      className="w-5 h-5 rounded-full object-cover ring-2 ring-background"
                    />
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-[9px] font-semibold text-white ring-2 ring-background">
                      {win.founderName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="truncate">{win.founderName}</span>
                </div>
              </div>

              {/* Actions */}
              {showActions && (onShare || onEdit || onDelete) && (
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  {onShare && (
                    <button
                      onClick={() => onShare(win)}
                      className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-all"
                      title="Share"
                    >
                      <ShareIcon className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {onEdit && (
                    <button
                      onClick={() => onEdit(win)}
                      className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-all"
                      title="Edit"
                    >
                      <PencilIcon />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={() => onDelete(win.id)}
                      className="p-2 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-all"
                      title="Delete"
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: metric */}
          <div className="shrink-0 sm:text-right flex items-center sm:items-end gap-3 sm:flex-col">
            {voteSlot && (
              <div className="shrink-0">{voteSlot}</div>
            )}
            {hasMetric ? (
              <>
                <div className="text-[15px] font-bold text-foreground tracking-tight font-mono">
                  {formatMetricValue(win.metrics!.value as number, win.metrics?.unit)}
                </div>
                {hasDelta ? (
                  <div
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      (growthPercentage as number) >= 0
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-red-500/10 text-red-600 dark:text-red-400'
                    }`}
                  >
                    {(growthPercentage as number) >= 0 ? '+' : ''}
                    {(growthPercentage as number).toFixed(1)}%
                  </div>
                ) : (
                  <div className="text-[11px] text-muted-foreground">
                    {win.metrics?.previousValue !== undefined ? `from ${formatMetricValue(win.metrics.previousValue, win.metrics?.unit)}` : ' '}
                  </div>
                )}
              </>
            ) : (
              <div className="text-[11px] text-muted-foreground font-mono">{formatCompactDate(win.happenedAt)}</div>
            )}
          </div>

          {/* Optional screenshot thumbnail */}
          {win.screenshotBase64 && (
            <div className="hidden lg:block shrink-0 w-28 h-16 rounded-lg overflow-hidden border border-border/50 bg-secondary/20">
              <img src={win.screenshotBase64} alt="Win screenshot" className="w-full h-full object-cover" />
            </div>
          )}
        </div>
      </div>
    );
  }

  // Ultra-compact list view - single row for feed/list display
  if (isList) {
    const hasMetric = win.metrics?.value !== undefined;

    return (
      <div
        onClick={() => onClick?.(win)}
        className={`group relative flex items-center gap-4 px-4 py-3 border-b border-border/50 transition-all duration-200 ${selected ? 'bg-secondary/40' : 'bg-card'} hover:bg-secondary/30 ${isClickable ? 'cursor-pointer' : ''}`}
      >
        {selected && (
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-orange-500 to-pink-500" />
        )}
        {voteSlot && (
          <div className="shrink-0">
            {voteSlot}
          </div>
        )}
        {/* Type icon */}
        <div className={`p-2 rounded-lg ${config.bgColor} ${config.color} border shrink-0`}>
          {config.icon}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium text-foreground truncate">{win.title}</h3>
            {win.projectName && (
              <span className="hidden sm:inline text-[11px] text-muted-foreground bg-secondary/50 px-1.5 py-0.5 rounded">
                {win.projectName}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5">
              {win.founderAvatar ? (
                <img src={win.founderAvatar} alt={win.founderName} className="w-4 h-4 rounded-full object-cover" />
              ) : (
                <div className="w-4 h-4 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-[8px] font-semibold text-white">
                  {win.founderName.charAt(0).toUpperCase()}
                </div>
              )}
              <span className="truncate max-w-[100px]">{win.founderName}</span>
            </div>
            <span className="text-muted-foreground/40">•</span>
            <span className={`font-medium ${config.color}`}>{config.label}</span>
            <span className="text-muted-foreground/40">•</span>
            <span>{formatCompactDate(win.happenedAt)}</span>
          </div>
        </div>

        {hasMetric && (
          <div className="shrink-0 text-right">
            <div className="text-sm font-bold text-foreground font-mono">
              {formatMetricValue(win.metrics!.value as number, win.metrics?.unit)}
            </div>
            {growthPercentage !== null && (
              <div className={`text-[10px] font-semibold ${growthPercentage >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                {growthPercentage >= 0 ? '+' : ''}{growthPercentage.toFixed(0)}%
              </div>
            )}
          </div>
        )}

        {/* Hover indicator */}
        {isClickable && (
          <div className="shrink-0 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </div>
        )}
      </div>
    );
  }

  if (isCompact) {
    const hasMetric = win.metrics?.value !== undefined;
    const hasDelta = growthPercentage !== null;
    const taskCount = Array.isArray(win.linkedTaskIds) ? win.linkedTaskIds.length : 0;

    return (
      <div
        onClick={() => onClick?.(win)}
        className={`group relative bg-card rounded-xl border border-border p-4 transition-all duration-300 hover:border-foreground/10 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(0,0,0,0.2)] ${isClickable ? 'cursor-pointer' : ''}`}
      >
        <div className={`absolute inset-0 rounded-xl bg-gradient-to-br ${config.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />

        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className={`p-2 rounded-lg ${config.bgColor} ${config.color} border shrink-0`}>
                  {config.icon}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-semibold uppercase tracking-wide ${config.color}`}>
                      {config.label}
                    </span>
                    {win.projectName && (
                      <span className="text-[11px] text-muted-foreground truncate">
                        • {win.projectName}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {showActions && (onShare || onEdit || onDelete) && (
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  {onShare && (
                    <button
                      onClick={() => onShare(win)}
                      className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-all"
                      title="Share"
                    >
                      <ShareIcon className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {onEdit && (
                    <button
                      onClick={() => onEdit(win)}
                      className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-all"
                      title="Edit"
                    >
                      <PencilIcon />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={() => onDelete(win.id)}
                      className="p-2 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-all"
                      title="Delete"
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
              )}
            </div>

            <h3 className="text-[13px] font-semibold text-foreground leading-snug line-clamp-2">
              {win.title}
            </h3>

            <div className="mt-2 flex items-center gap-2 flex-wrap text-[11px] text-muted-foreground">
              <div className="flex items-center gap-2 min-w-0">
                {win.founderAvatar ? (
                  <img
                    src={win.founderAvatar}
                    alt={win.founderName}
                    className="w-5 h-5 rounded-full object-cover ring-2 ring-background"
                  />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-[9px] font-semibold text-white ring-2 ring-background">
                    {win.founderName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="truncate">{win.founderName}</span>
              </div>

              <span className="text-muted-foreground/40">•</span>
              <span className="font-mono text-muted-foreground/70">{formatCompactDate(win.happenedAt)}</span>

              {taskCount > 0 && (
                <>
                  <span className="text-muted-foreground/40">•</span>
                  <span className="px-2 py-0.5 rounded-full bg-secondary/50 border border-border/60">
                    from {taskCount} {taskCount === 1 ? 'task' : 'tasks'}
                  </span>
                </>
              )}

              {win.screenshotBase64 && (
                <>
                  <span className="text-muted-foreground/40">•</span>
                  <span className="px-2 py-0.5 rounded-full bg-secondary/50 border border-border/60">
                    screenshot
                  </span>
                </>
              )}
            </div>

            {(win.metrics?.label || win.description) && (
              <div className="mt-2 text-[11px] text-muted-foreground line-clamp-2">
                {win.metrics?.label ? win.metrics.label : win.description}
              </div>
            )}
          </div>

          <div className="shrink-0 text-right">
            {hasMetric ? (
              <div className="flex flex-col items-end gap-1">
                <div className="text-[15px] font-bold text-foreground tracking-tight font-mono">
                  {formatMetricValue(win.metrics!.value as number, win.metrics?.unit)}
                </div>
                {hasDelta ? (
                  <div
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      (growthPercentage as number) >= 0
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'bg-red-500/10 text-red-600 dark:text-red-400'
                    }`}
                  >
                    {(growthPercentage as number) >= 0 ? '+' : ''}
                    {(growthPercentage as number).toFixed(1)}%
                  </div>
                ) : (
                  <div className="text-[11px] text-muted-foreground">
                    {win.metrics?.previousValue !== undefined ? `from ${formatMetricValue(win.metrics.previousValue, win.metrics?.unit)}` : ' '}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-[11px] text-muted-foreground font-mono">
                {formatCompactDate(win.happenedAt)}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => onClick?.(win)}
      className={`group relative bg-card rounded-2xl border border-border ${outerPadding} transition-all duration-300 hover:border-foreground/10 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(0,0,0,0.2)] ${isClickable ? 'cursor-pointer' : ''}`}
    >
      {/* Subtle gradient overlay on hover */}
      <div className={`absolute inset-0 rounded-2xl bg-gradient-to-br ${config.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />

      <div className="relative">
        {/* Header */}
        <div className={`flex items-start justify-between gap-3 ${isCompact ? 'mb-3' : 'mb-4'}`}>
          <div className={`flex items-start ${headerGap}`}>
            <div className={`${iconWrap} ${config.bgColor} ${config.color} border shrink-0`}>
              {config.icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-0.5">
                <span className={`text-[11px] font-semibold uppercase tracking-wide ${config.color}`}>
                  {config.label}
                </span>
                {/* Wins are always public */}
              </div>
              <h3 className={`font-semibold text-foreground leading-snug ${titleClass}`}>{win.title}</h3>
            </div>
          </div>

          {showActions && (
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              {onShare && (
                <button
                  onClick={() => onShare(win)}
                  className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-all"
                  title="Share"
                >
                  <ShareIcon className="h-3.5 w-3.5" />
                </button>
              )}
              {onEdit && (
                <button
                  onClick={() => onEdit(win)}
                  className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-all"
                  title="Edit"
                >
                  <PencilIcon />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={() => onDelete(win.id)}
                  className="p-2 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-all"
                  title="Delete"
                >
                  <TrashIcon />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Description */}
        {win.description && (
          <p className={`${descriptionClass} text-muted-foreground leading-relaxed`}>{win.description}</p>
        )}

        {/* Metrics */}
        {win.metrics?.value !== undefined && (
          <div className={`bg-secondary/40 rounded-xl ${metricWrap} border border-border/50`}>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className={`${metricValueClass} font-bold text-foreground tracking-tight`}>
                {formatMetricValue(win.metrics.value, win.metrics.unit)}
              </span>
              {growthPercentage !== null && (
                <span className={`text-sm font-semibold px-2 py-0.5 rounded-full ${
                  growthPercentage >= 0
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-red-500/10 text-red-600 dark:text-red-400'
                }`}>
                  {growthPercentage >= 0 ? '+' : ''}{growthPercentage.toFixed(1)}%
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              {win.metrics.label && (
                <span className="text-xs text-muted-foreground">{win.metrics.label}</span>
              )}
              {win.metrics.previousValue !== undefined && (
                <span className="text-xs text-muted-foreground/70">
                  from {formatMetricValue(win.metrics.previousValue, win.metrics.unit)}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Screenshot */}
        {win.screenshotBase64 && (
          <div className="mb-4 rounded-xl overflow-hidden border border-border/50 bg-secondary/20">
            <img
              src={win.screenshotBase64}
              alt="Win screenshot"
              className={`w-full h-auto ${screenshotMax} object-cover`}
            />
          </div>
        )}

        {/* Footer */}
        <div className={`flex items-center justify-between ${footerPadding} border-t border-border/50`}>
          <div className="flex items-center gap-2.5">
            {win.founderAvatar ? (
              <img
                src={win.founderAvatar}
                alt={win.founderName}
                className="w-6 h-6 rounded-full object-cover ring-2 ring-background"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-[10px] font-semibold text-white ring-2 ring-background">
                {win.founderName.charAt(0).toUpperCase()}
              </div>
            )}
            <span className="text-sm font-medium text-foreground/80">{win.founderName}</span>
          </div>

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {win.projectName && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-secondary/50 border border-border/50">
                {win.projectLogo ? (
                  <img src={win.projectLogo} alt={win.projectName} className="w-3.5 h-3.5 rounded" />
                ) : (
                  <div className="w-3.5 h-3.5 rounded bg-secondary flex items-center justify-center text-[8px] font-semibold">
                    {win.projectName.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="font-medium">{win.projectName}</span>
              </div>
            )}
            <span className="text-muted-foreground/70">{formatDate(win.happenedAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export { winTypeConfig };
