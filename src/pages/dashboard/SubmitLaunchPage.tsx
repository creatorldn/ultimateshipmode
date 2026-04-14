import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';

const CATEGORIES = ['Development', 'Marketing', 'Design', 'Business', 'AI Tools', 'Productivity'];
const PRICING_MODELS = [
    { value: 'free', label: 'Free' },
    { value: 'freemium', label: 'Freemium' },
    { value: 'paid', label: 'Paid' },
    { value: 'open_source', label: 'Open Source' },
] as const;

export default function SubmitLaunchPage() {
    const navigate = useNavigate();
    const submitLaunch = useMutation(api.launches.submit);

    const [name, setName] = useState('');
    const [tagline, setTagline] = useState('');
    const [description, setDescription] = useState('');
    const [websiteUrl, setWebsiteUrl] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [pricingModel, setPricingModel] = useState<string>('free');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const isValid = name.trim() && tagline.trim() && description.trim();

    const handleSubmit = async (asDraft: boolean) => {
        if (!isValid) return;
        setIsSubmitting(true);
        try {
            await submitLaunch({
                name: name.trim(),
                tagline: tagline.trim(),
                description: description.trim(),
                websiteUrl: websiteUrl.trim() || undefined,
                pricingModel: pricingModel as any,
                tags: selectedCategory ? [selectedCategory] : undefined,
            });
            navigate('/dashboard/launches');
        } catch (e) {
            console.error('Failed to submit launch', e);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="p-6 lg:p-8 max-w-3xl mx-auto">
            <div className="mb-8 animate-fade-in">
                <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                    <Link to="/dashboard/launches" className="hover:text-foreground transition-colors">
                        My Launches
                    </Link>
                    <span>/</span>
                    <span className="text-foreground">New</span>
                </nav>
                <h1 className="text-2xl font-bold text-foreground">Submit a Launch</h1>
                <p className="mt-1 text-muted-foreground">Share your product with the community</p>
            </div>

            <div className="card-premium p-8 animate-fade-in stagger-1">
                <div className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-foreground mb-2">Product Name *</label>
                        <input
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="e.g. My Awesome Tool"
                            className="input-premium"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-foreground mb-2">Tagline *</label>
                        <input
                            type="text"
                            value={tagline}
                            onChange={e => setTagline(e.target.value)}
                            placeholder="A short, catchy description of your product"
                            className="input-premium"
                            maxLength={80}
                        />
                        <p className="mt-1.5 text-xs text-muted-foreground">{tagline.length}/80</p>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-foreground mb-2">Description *</label>
                        <textarea
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            rows={5}
                            placeholder="Tell the community about your product. What problem does it solve?"
                            className="input-premium resize-y"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-foreground mb-2">Category</label>
                        <div className="flex flex-wrap gap-2">
                            {CATEGORIES.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => setSelectedCategory(selectedCategory === cat ? '' : cat)}
                                    className={`badge cursor-pointer transition-all ${
                                        selectedCategory === cat
                                            ? 'bg-primary/10 text-foreground border-primary/30'
                                            : 'hover:border-foreground/20'
                                    }`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-foreground mb-2">Pricing</label>
                        <div className="flex flex-wrap gap-2">
                            {PRICING_MODELS.map(p => (
                                <button
                                    key={p.value}
                                    onClick={() => setPricingModel(p.value)}
                                    className={`badge cursor-pointer transition-all ${
                                        pricingModel === p.value
                                            ? 'bg-primary/10 text-foreground border-primary/30'
                                            : 'hover:border-foreground/20'
                                    }`}
                                >
                                    {p.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-foreground mb-2">Product URL</label>
                        <input
                            type="url"
                            value={websiteUrl}
                            onChange={e => setWebsiteUrl(e.target.value)}
                            placeholder="https://yourproduct.com"
                            className="input-premium"
                        />
                    </div>

                    <div className="divider" />

                    <div className="flex items-center justify-between">
                        <Link to="/dashboard/launches" className="btn-ghost">Cancel</Link>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => handleSubmit(true)}
                                disabled={!isValid || isSubmitting}
                                className="btn-secondary disabled:opacity-50"
                            >
                                {isSubmitting ? 'Saving...' : 'Save Draft'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
