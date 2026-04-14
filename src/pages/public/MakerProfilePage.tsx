import { useParams, Link } from 'react-router-dom';

export default function MakerProfilePage() {
  const { username } = useParams<{ username: string }>();

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Profile Header */}
        <div className="card-premium p-8 animate-fade-in">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            {/* Avatar */}
            <div className="avatar avatar-xl bg-secondary text-muted-foreground">
              {username?.charAt(0).toUpperCase() ?? '?'}
            </div>

            <div className="flex-1 text-center sm:text-left">
              <h1 className="text-2xl font-bold text-foreground">
                Maker: {username}
              </h1>
              <p className="mt-1 text-muted-foreground">@{username}</p>

              {/* Stats */}
              <div className="flex items-center justify-center sm:justify-start gap-6 mt-4">
                <div>
                  <p className="text-lg font-semibold text-foreground">0</p>
                  <p className="text-xs text-muted-foreground">Launches</p>
                </div>
                <div className="w-px h-8 bg-border" />
                <div>
                  <p className="text-lg font-semibold text-foreground">0</p>
                  <p className="text-xs text-muted-foreground">Upvotes</p>
                </div>
                <div className="w-px h-8 bg-border" />
                <div>
                  <p className="text-lg font-semibold text-foreground">0</p>
                  <p className="text-xs text-muted-foreground">Streak</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Launches Section */}
        <div className="mt-8 animate-fade-in stagger-1">
          <h2 className="text-xl font-semibold text-foreground mb-4">Launches</h2>
          <div className="card-premium p-12 text-center">
            <p className="text-sm text-muted-foreground">
              No launches from this maker yet.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
