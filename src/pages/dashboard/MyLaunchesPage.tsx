import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';

const isConvexConfigured = !!import.meta.env.VITE_CONVEX_URL;

const statusBadge: Record<string, string> = {
    draft: 'bg-slate-500/10 text-slate-500',
    pending_review: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    approved: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    scheduled: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    live: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    archived: 'bg-slate-500/10 text-slate-400',
};

export default function MyLaunchesPage() {
    const [filter, setFilter] = useState<string>('all');
    const launches = useQuery(api.launches.listByFounder, isConvexConfigured ? {} : 'skip');

    const isLoading = launches === undefined && isConvexConfigured;
    const allLaunches = launches ?? [];

    const filtered = filter === 'all'
        ? allLaunches
        : allLaunches.filter((l: any) => l.status === filter);

    return (
        <div className="p-6 lg:p-8 max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-8 animate-fade-in">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">My Launches</h1>
                    <p className="mt-1 text-muted-foreground">Manage your submitted products</p>
                </div>
                <Link to="/dashboard/launches/new" className="btn-gradient">
                    Submit New Launch
                </Link>
            </div>

            <div className="flex items-center gap-2 mb-6 animate-fade-in stagger-1">
                {[
                    { key: 'all', label: 'All' },
                    { key: 'live', label: 'Live' },
                    { key: 'draft', label: 'Draft' },
                    { key: 'scheduled', label: 'Scheduled' },
                ].map(f => (
                    <button
                        key={f.key}
                        onClick={() => setFilter(f.key)}
                        className={`badge cursor-pointer transition-all ${
                            filter === f.key ? 'badge-primary' : ''
                        }`}
                    >
                        {f.label}
                        {f.key === 'all' && allLaunches.length > 0 && (
                            <span className="ml-1 text-[10px] opacity-60">{allLaunches.length}</span>
                        )}
                    </button>
                ))}
            </div>

            {isLoading ? (
                <div className="space-y-3">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="h-20 skeleton rounded-lg" />
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <div className="card-premium p-16 text-center animate-fade-in stagger-2">
                    <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
                        <span className="text-2xl text-muted-foreground">&#x1F680;</span>
                    </div>
                    <h3 className="text-lg font-medium text-foreground mb-2">
                        {allLaunches.length === 0 ? 'No launches yet' : 'No launches match this filter'}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                        Submit your first product to get discovered by the community.
                    </p>
                    <Link to="/dashboard/launches/new" className="btn-primary">
                        Submit Your First Launch
                    </Link>
                </div>
            ) : (
                <div className="space-y-3 animate-fade-in stagger-2">
                    {filtered.map((launch: any) => (
                        <div key={launch._id} className="card-premium p-4 flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500/10 to-pink-500/10 flex items-center justify-center shrink-0">
                                {launch.logoUrl ? (
                                    <img src={launch.logoUrl} alt="" className="w-8 h-8 rounded" />
                                ) : (
                                    <span className="text-lg font-bold text-foreground/60">
                                        {launch.name?.charAt(0)?.toUpperCase()}
                                    </span>
                                )}
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-medium text-foreground truncate">{launch.name}</h3>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${statusBadge[launch.status] || 'bg-secondary text-muted-foreground'}`}>
                                        {launch.status}
                                    </span>
                                </div>
                                <p className="text-sm text-muted-foreground truncate">{launch.tagline}</p>
                            </div>
                            <div className="text-right shrink-0">
                                <div className="text-lg font-semibold text-foreground">{launch.upvoteCount || 0}</div>
                                <div className="text-xs text-muted-foreground">upvotes</div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
