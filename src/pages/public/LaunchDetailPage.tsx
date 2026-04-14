import { useParams, Link } from 'react-router-dom';

export default function LaunchDetailPage() {
  const { slug } = useParams<{ slug: string }>();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8 animate-fade-in">
          <Link to="/launches" className="hover:text-foreground transition-colors">
            Launches
          </Link>
          <span>/</span>
          <span className="text-foreground">{slug}</span>
        </nav>

        {/* Launch Header */}
        <div className="card-premium p-8 animate-fade-in stagger-1">
          <div className="flex items-start gap-6">
            {/* Product Icon Placeholder */}
            <div className="w-20 h-20 rounded-xl bg-secondary flex items-center justify-center flex-shrink-0">
              <span className="text-3xl text-muted-foreground">&#x2726;</span>
            </div>

            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-foreground">
                Launch: {slug}
              </h1>
              <p className="mt-2 text-muted-foreground">
                Launch details will appear here once connected to the backend.
              </p>

              {/* Meta */}
              <div className="flex items-center gap-4 mt-4">
                <span className="badge">Category</span>
                <span className="text-sm text-muted-foreground">Launched today</span>
              </div>
            </div>

            {/* Upvote Button Placeholder */}
            <button className="btn-secondary flex-col gap-1 px-4 py-3 flex-shrink-0">
              <span className="text-sm">&#x25B2;</span>
              <span className="text-sm font-semibold text-foreground">0</span>
            </button>
          </div>
        </div>

        {/* Content Placeholder */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
          <div className="lg:col-span-2 card-premium p-8 animate-fade-in stagger-2">
            <h2 className="text-lg font-semibold text-foreground mb-4">About</h2>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Product description will be loaded here.
            </p>
          </div>

          <div className="card-premium p-6 animate-fade-in stagger-3">
            <h2 className="text-lg font-semibold text-foreground mb-4">Maker</h2>
            <div className="flex items-center gap-3">
              <div className="avatar avatar-md bg-secondary text-muted-foreground">?</div>
              <div>
                <p className="text-sm font-medium text-foreground">Maker Name</p>
                <p className="text-xs text-muted-foreground">@maker</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
