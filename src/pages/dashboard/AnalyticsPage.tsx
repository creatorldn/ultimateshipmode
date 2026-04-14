export default function AnalyticsPage() {
  const stats = [
    { label: 'Total Launches', value: '0', color: 'from-orange-500/10 to-pink-500/10' },
    { label: 'Total Upvotes', value: '0', color: 'from-blue-500/10 to-cyan-500/10' },
    { label: 'Active Streak', value: '0', color: 'from-amber-500/10 to-yellow-500/10' },
    { label: 'Pro Status', value: 'Free', color: 'from-violet-500/10 to-indigo-500/10' },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8 animate-fade-in">
        <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
        <p className="mt-1 text-muted-foreground">
          Track your performance across the platform
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={`card-premium p-6 animate-fade-in stagger-${index + 1}`}
          >
            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${stat.color} flex items-center justify-center mb-3`}>
              <span className="text-sm font-bold text-foreground">
                {stat.label.charAt(0)}
              </span>
            </div>
            <p className="text-2xl font-bold text-foreground">{stat.value}</p>
            <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Chart Placeholder */}
      <div className="card-premium p-8 animate-fade-in stagger-5">
        <h2 className="text-lg font-semibold text-foreground mb-6">Upvotes Over Time</h2>
        <div className="h-48 flex items-center justify-center border border-dashed border-border rounded-lg">
          <p className="text-sm text-muted-foreground">
            Chart data will appear as you collect upvotes
          </p>
        </div>
      </div>

      {/* Activity Placeholder */}
      <div className="card-premium p-8 mt-6 animate-fade-in stagger-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Recent Activity</h2>
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            Detailed analytics will appear as you launch products and engage with the community.
          </p>
        </div>
      </div>
    </div>
  );
}
