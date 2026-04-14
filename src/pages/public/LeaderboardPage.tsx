import { useState } from 'react';

const tabs = ['Daily', 'Weekly', 'Monthly', 'All-Time'] as const;
type Tab = typeof tabs[number];

export default function LeaderboardPage() {
  const [activeTab, setActiveTab] = useState<Tab>('Daily');

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-10 animate-fade-in">
          <h1 className="text-3xl font-bold text-foreground">Leaderboard</h1>
          <p className="mt-2 text-muted-foreground">
            Top makers and products ranked by community votes
          </p>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-center gap-1 mb-8 p-1 bg-secondary rounded-lg w-fit mx-auto animate-fade-in stagger-1">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 text-sm font-medium rounded-md transition-all ${
                activeTab === tab
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Leaderboard Table Placeholder */}
        <div className="card-premium overflow-hidden animate-fade-in stagger-2">
          {/* Table Header */}
          <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-secondary/50 text-xs font-medium text-muted-foreground uppercase tracking-wider">
            <div className="col-span-1">#</div>
            <div className="col-span-5">Product</div>
            <div className="col-span-2 text-center">Maker</div>
            <div className="col-span-2 text-center">Category</div>
            <div className="col-span-2 text-right">Votes</div>
          </div>

          {/* Empty State */}
          <div className="px-6 py-16 text-center">
            <p className="text-sm text-muted-foreground">
              No {activeTab.toLowerCase()} rankings available yet.
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Launch a product to appear on the leaderboard.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
