import { Link } from 'react-router-dom';
import { useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';

const isConvexConfigured = !!import.meta.env.VITE_CONVEX_URL;

export default function LaunchesPage() {
    const launches = useQuery(api.launches.listToday, isConvexConfigured ? {} : 'skip');
    const isLoading = launches === undefined && isConvexConfigured;
    const allLaunches = launches ?? [];

    return (
        <div className="min-h-screen bg-background">
            <div className="max-w-6xl mx-auto px-6 py-12">
                <div className="flex items-center justify-between mb-8 animate-fade-in">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Today's Launches</h1>
                        <p className="mt-2 text-muted-foreground">
                            Discover the newest products launched by makers
                        </p>
                    </div>
                    <Link to="/sign-up" className="btn-gradient">
                        Submit a Launch
                    </Link>
                </div>

                {isLoading ? (
                    <div className="space-y-4">
                        {[1, 2, 3, 4, 5].map(i => (
                            <div key={i} className="h-24 skeleton rounded-xl" />
                        ))}
                    </div>
                ) : allLaunches.length === 0 ? (
                    <div className="card-premium p-16 text-center animate-fade-in stagger-2">
                        <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
                            <span className="text-2xl text-muted-foreground">&#x1F680;</span>
                        </div>
                        <h3 className="text-lg font-medium text-foreground mb-2">No launches yet today</h3>
                        <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                            Be the first to launch your product and get discovered by the community.
                        </p>
                        <Link to="/sign-up" className="btn-primary">
                            Submit Your Product
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {allLaunches.map((launch: any, i: number) => (
                            <Link
                                key={launch._id}
                                to={`/launches/${launch.slug}`}
                                className="card-interactive p-5 flex items-center gap-5 animate-fade-in"
                                style={{ animationDelay: `${i * 0.05}s` }}
                            >
                                <div className="text-lg font-bold text-muted-foreground w-8 text-center">
                                    {i + 1}
                                </div>
                                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-orange-500/10 to-pink-500/10 flex items-center justify-center shrink-0">
                                    {launch.logoUrl ? (
                                        <img src={launch.logoUrl} alt="" className="w-10 h-10 rounded-lg" />
                                    ) : (
                                        <span className="text-xl font-bold text-foreground/60">
                                            {launch.name?.charAt(0)?.toUpperCase()}
                                        </span>
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h3 className="font-semibold text-foreground">{launch.name}</h3>
                                    <p className="text-sm text-muted-foreground truncate">{launch.tagline}</p>
                                    {launch.founderName && (
                                        <p className="text-xs text-muted-foreground mt-1">by {launch.founderName}</p>
                                    )}
                                </div>
                                <div className="flex flex-col items-center shrink-0 min-w-[60px]">
                                    <button className="w-12 h-12 rounded-xl border border-border hover:border-orange-500/50 flex flex-col items-center justify-center transition-all hover:bg-orange-500/5">
                                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-orange-500">
                                            <path d="M18 15l-6-6-6 6" />
                                        </svg>
                                        <span className="text-xs font-bold text-foreground mt-0.5">{launch.upvoteCount || 0}</span>
                                    </button>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
