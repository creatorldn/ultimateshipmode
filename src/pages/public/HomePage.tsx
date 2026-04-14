import { Link } from 'react-router-dom';

const categories = [
  { name: 'Development', icon: '{ }', description: 'Developer tools, APIs & frameworks' },
  { name: 'Marketing', icon: '\u2709', description: 'Growth, SEO & analytics tools' },
  { name: 'Design', icon: '\u25B3', description: 'UI kits, prototyping & assets' },
  { name: 'Business', icon: '\u25C6', description: 'Finance, HR & operations' },
  { name: 'AI Tools', icon: '\u2726', description: 'Machine learning & automation' },
  { name: 'Productivity', icon: '\u2713', description: 'Task management & workflows' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 pt-24 pb-20 text-center">
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight gradient-text-primary animate-fade-in">
            Build. Launch. Grow.
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto animate-fade-in stagger-1">
            The ultimate platform for founders — workspace, product launches &amp; community in one place
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in stagger-2">
            <Link to="/sign-up" className="btn-gradient text-base px-8 py-3">
              Get Started
            </Link>
            <Link to="/launches" className="btn-secondary text-base px-8 py-3">
              Browse Launches
            </Link>
          </div>
        </div>
        {/* Decorative gradient orb */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-to-br from-orange-500/10 via-pink-500/10 to-violet-500/10 blur-3xl pointer-events-none" />
      </section>

      {/* Today's Launches Section */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-2xl font-semibold text-foreground">
            Today's Launches
          </h2>
          <Link to="/launches" className="btn-ghost text-sm">
            View all &rarr;
          </Link>
        </div>
        <div className="card-premium p-12 text-center">
          <div className="text-muted-foreground text-sm">
            Launches will appear here
          </div>
        </div>
      </section>

      {/* Top Categories Section */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="text-2xl font-semibold text-foreground mb-8 text-center">
          Top Categories
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((category, index) => (
            <Link
              key={category.name}
              to="/categories"
              className={`card-interactive p-6 animate-fade-in stagger-${index + 1}`}
            >
              <div className="flex items-start gap-4">
                <span className="flex-shrink-0 w-10 h-10 rounded-lg bg-secondary flex items-center justify-center text-lg text-foreground">
                  {category.icon}
                </span>
                <div>
                  <h3 className="font-medium text-foreground">{category.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{category.description}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
