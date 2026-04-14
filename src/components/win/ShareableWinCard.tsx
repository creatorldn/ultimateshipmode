import React, { useRef } from 'react';
import { WinWithContext, WinType } from '../types';
import { TrophyIcon, DollarSignIcon, RocketIcon, MegaphoneIcon, FlagIcon, TrendingUpIcon } from './icons';

const winTypeGradients: Record<WinType, string> = {
  revenue: 'from-emerald-600 via-emerald-500 to-teal-400',
  launch: 'from-purple-600 via-purple-500 to-indigo-400',
  growth: 'from-blue-600 via-blue-500 to-cyan-400',
  press: 'from-pink-600 via-pink-500 to-rose-400',
  milestone: 'from-orange-600 via-orange-500 to-amber-400',
};

const winTypeIcons: Record<WinType, React.ReactNode> = {
  revenue: <DollarSignIcon className="h-8 w-8" />,
  launch: <RocketIcon className="h-8 w-8" />,
  growth: <TrendingUpIcon className="h-8 w-8" />,
  press: <MegaphoneIcon className="h-8 w-8" />,
  milestone: <FlagIcon className="h-8 w-8" />,
};

interface ShareableWinCardProps {
  win: WinWithContext;
  onImageGenerated?: (dataUrl: string) => void;
}

export const ShareableWinCard: React.FC<ShareableWinCardProps> = ({ win }) => {
  const cardRef = useRef<HTMLDivElement>(null);

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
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
  const gradient = winTypeGradients[win.type];

  // Note: For automatic image generation, install html2canvas: npm install html2canvas
  // Then import it and uncomment the useEffect below
  /*
  useEffect(() => {
    const generateImage = async () => {
      if (!cardRef.current) return;
      try {
        const html2canvas = (await import('html2canvas')).default;
        const canvas = await html2canvas(cardRef.current, {
          scale: 2,
          backgroundColor: null,
          useCORS: true,
        });
        const dataUrl = canvas.toDataURL('image/png');
        setImageDataUrl(dataUrl);
        onImageGenerated?.(dataUrl);
      } catch (error) {
        console.error('Failed to generate image:', error);
      }
    };
    const timer = setTimeout(generateImage, 100);
    return () => clearTimeout(timer);
  }, [win, onImageGenerated]);
  */

  return (
    <div className="space-y-4">
      {/* Preview Card - 1200x630 optimized for Twitter/LinkedIn */}
      <div
        ref={cardRef}
        className={`relative w-full aspect-[1200/630] rounded-2xl overflow-hidden bg-gradient-to-br ${gradient} p-8 flex flex-col justify-between`}
        style={{ maxWidth: '600px' }}
      >
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2" />
          <div className="absolute bottom-0 left-0 w-72 h-72 bg-white rounded-full blur-3xl transform -translate-x-1/3 translate-y-1/3" />
        </div>

        {/* Content */}
        <div className="relative z-10">
          {/* Type Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 backdrop-blur-sm text-white mb-4">
            {winTypeIcons[win.type]}
            <span className="font-semibold text-lg capitalize">{win.type}</span>
          </div>

          {/* Title */}
          <h1 className="text-white text-3xl md:text-4xl font-bold leading-tight max-w-[80%]">
            {win.title}
          </h1>

          {/* Metrics */}
          {win.metrics?.value !== undefined && (
            <div className="mt-4 inline-flex items-baseline gap-3 px-5 py-3 rounded-xl bg-white/20 backdrop-blur-sm">
              <span className="text-white text-4xl md:text-5xl font-bold">
                {formatMetricValue(win.metrics.value, win.metrics.unit)}
              </span>
              {growthPercentage !== null && (
                <span className={`text-xl font-semibold ${growthPercentage >= 0 ? 'text-emerald-200' : 'text-red-200'}`}>
                  {growthPercentage >= 0 ? '+' : ''}{growthPercentage.toFixed(0)}%
                </span>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between">
          {/* Founder Info */}
          <div className="flex items-center gap-3">
            {win.founderAvatar ? (
              <img
                src={win.founderAvatar}
                alt={win.founderName}
                className="w-12 h-12 rounded-full border-2 border-white/30 object-cover"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-white text-xl font-bold">
                {win.founderName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <span className="text-white font-semibold text-lg">{win.founderName}</span>
              {win.projectName && (
                <p className="text-white/70 text-sm">{win.projectName}</p>
              )}
            </div>
          </div>

          {/* Date & Branding */}
          <div className="text-right">
            <span className="text-white/70 text-sm">{formatDate(win.happenedAt)}</span>
            <div className="text-white/50 text-xs mt-1 flex items-center gap-1 justify-end">
              <TrophyIcon className="h-3 w-3" />
              FounderOS
            </div>
          </div>
        </div>
      </div>

      {/* Share Actions */}
      <div className="flex gap-3">
        <button
          onClick={() => {
            navigator.clipboard.writeText(window.location.href);
            alert('Link copied to clipboard!');
          }}
          className="flex-1 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium text-center hover:bg-primary/90 transition-colors"
        >
          Copy Link
        </button>
      </div>

      {/* Share Instructions */}
      <div className="p-4 rounded-lg bg-secondary/30 border border-border">
        <p className="text-sm text-muted-foreground">
          <strong>Tip:</strong> Take a screenshot of the card above to share on Twitter/LinkedIn. The card is optimized for social media (1200x630).
        </p>
      </div>
    </div>
  );
};
