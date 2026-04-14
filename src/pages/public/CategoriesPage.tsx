import { Link } from 'react-router-dom';

const categories = [
  { name: 'Development', icon: '{ }', count: 0, color: 'from-blue-500/10 to-cyan-500/10' },
  { name: 'Marketing', icon: '\u2709', count: 0, color: 'from-green-500/10 to-emerald-500/10' },
  { name: 'Design', icon: '\u25B3', count: 0, color: 'from-purple-500/10 to-pink-500/10' },
  { name: 'Business', icon: '\u25C6', count: 0, color: 'from-amber-500/10 to-orange-500/10' },
  { name: 'AI Tools', icon: '\u2726', count: 0, color: 'from-violet-500/10 to-indigo-500/10' },
  { name: 'Productivity', icon: '\u2713', count: 0, color: 'from-rose-500/10 to-red-500/10' },
  { name: 'Finance', icon: '$', count: 0, color: 'from-teal-500/10 to-green-500/10' },
  { name: 'Education', icon: '\u2605', count: 0, color: 'from-sky-500/10 to-blue-500/10' },
  { name: 'Health', icon: '+', count: 0, color: 'from-pink-500/10 to-rose-500/10' },
];

export default function CategoriesPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-10 animate-fade-in">
          <h1 className="text-3xl font-bold text-foreground">Categories</h1>
          <p className="mt-2 text-muted-foreground">
            Browse launches by category
          </p>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((category, index) => (
            <Link
              key={category.name}
              to={`/launches?category=${category.name.toLowerCase().replace(/\s+/g, '-')}`}
              className={`card-interactive p-6 animate-fade-in stagger-${Math.min(index + 1, 6)}`}
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${category.color} flex items-center justify-center mb-4`}>
                <span className="text-xl text-foreground">{category.icon}</span>
              </div>
              <h3 className="font-medium text-foreground">{category.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {category.count} {category.count === 1 ? 'product' : 'products'}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
