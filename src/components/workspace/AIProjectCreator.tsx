import React, { useState, useRef, useEffect } from 'react';
import { useAction } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { Project, Task, TaskCategory, ProjectStatus, ProjectSetup } from '../types';
import { SparklesIcon, XMarkIcon, TrashIcon, PencilIcon, CheckCircleIcon, PlusIcon, ArrowRightIcon, CurrencyIcon, EyeIcon, EyeSlashIcon, LockClosedIcon } from './icons';

const TASK_CATEGORIES: TaskCategory[] = ['Development', 'Marketing', 'Design', 'Strategy', 'Operations', 'General'];

const CATEGORY_COLORS: Record<TaskCategory, string> = {
    Development: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    Marketing: 'bg-green-500/20 text-green-400 border-green-500/30',
    Design: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    Strategy: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    Operations: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    General: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
};

const EXAMPLE_PROMPTS = [
    "A SaaS tool for freelancers to manage invoices",
    "A mobile app for tracking fitness goals",
    "An AI-powered content scheduler for social media",
    "A marketplace for local artisan crafts",
];

type CreationMode = 'manual' | 'ai';
type AIStep = 'prompt' | 'loading' | 'preview';

interface TaskDraft {
    id: string;
    content: string;
    category: TaskCategory;
    impact: number;
    urgency: number;
    effort: number;
    isNeedleMover?: boolean;
    startDate?: string;
    endDate?: string;
    enabled: boolean;
    isEditing?: boolean;
}

interface ProjectDraft {
    name: string;
    description: string;
    setup?: any;
}

type NewProjectPayload = Omit<Project, 'tasks'> & {
    setup?: ProjectSetup;
    initialTasks?: Omit<Task, 'id' | 'completed'>[];
};

interface AIProjectCreatorProps {
    project: Project | null;
    isPro: boolean;
    onSave: (p: NewProjectPayload) => void | Promise<void>;
    onClose: () => void;
    isConvexConfigured: boolean;
    isClerkConfigured: boolean;
}

export const AIProjectCreator: React.FC<AIProjectCreatorProps> = ({
    project,
    isPro,
    onSave,
    onClose,
    isConvexConfigured,
    isClerkConfigured,
}) => {
    const isEditing = !!project;

    // Mode state
    const [mode, setMode] = useState<CreationMode>('manual');
    const [aiStep, setAiStep] = useState<AIStep>('prompt');

    // AI state
    const [prompt, setPrompt] = useState('');
    const [draftProject, setDraftProject] = useState<ProjectDraft | null>(null);
    const [draftTasks, setDraftTasks] = useState<TaskDraft[]>([]);
    const [aiError, setAiError] = useState<string | null>(null);

    // Manual form state
    const [name, setName] = useState(project?.name || '');
    const [tagline, setTagline] = useState(project?.tagline || '');
    const [description, setDescription] = useState(project?.description || '');
    const [logo, setLogo] = useState(project?.logo || '');
    const [links, setLinks] = useState<Project['links']>(() => project?.links ?? {});
    const [status, setStatus] = useState<ProjectStatus>(project?.status || 'Planning');
    const [isPublic, setIsPublic] = useState<boolean>(!!project?.isPublic);
    const [currentRevenue, setCurrentRevenue] = useState(project?.currentRevenue || 0);
    const [targetRevenue, setTargetRevenue] = useState(project?.targetRevenue || 0);
    const [stripeSecretKeyDraft, setStripeSecretKeyDraft] = useState('');
    const [showStripeKeyEditor, setShowStripeKeyEditor] = useState(false);
    const [showStripeKey, setShowStripeKey] = useState(false);
    const [stripeFeedback, setStripeFeedback] = useState<{ kind: 'success' | 'error' | 'info'; text: string } | null>(null);
    const [isStripeBusy, setIsStripeBusy] = useState(false);
    const [lastMrrSync, setLastMrrSync] = useState<string | undefined>((project as any)?.lastMrrSync);
    const [mrrHistory, setMrrHistory] = useState<any[] | undefined>((project as any)?.mrrHistory);
    const [showAdvanced, setShowAdvanced] = useState<boolean>(() => !project);

    // Refs
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const taskListRef = useRef<HTMLDivElement>(null);
    const logoInputRef = useRef<HTMLInputElement>(null);

    // Convex action
    const generateProjectDraft = isConvexConfigured
        ? useAction((api as any).ai.generateProjectDraft)
        : null;

    const canUseAI = isPro && !!generateProjectDraft && isClerkConfigured && isConvexConfigured;

    const stripeValidateKey = isConvexConfigured ? useAction((api as any).stripe.validateStripeKey) : null;
    const stripeFetchProjectMrr = isConvexConfigured ? useAction((api as any).stripe.fetchProjectMRR) : null;

    // Editing always uses the manual form.
    useEffect(() => {
        if (isEditing) {
            setMode('manual');
        }
    }, [isEditing]);

    useEffect(() => {
        if (mode === 'ai' && !canUseAI) {
            setMode('manual');
            setAiStep('prompt');
            setAiError(null);
        }
    }, [canUseAI, mode]);

    useEffect(() => {
        setShowAdvanced(!isEditing);
    }, [isEditing]);

    // Auto-focus textarea
    useEffect(() => {
        if (mode === 'ai' && aiStep === 'prompt' && textareaRef.current) {
            textareaRef.current.focus();
        }
    }, [mode, aiStep]);

    // Handle mode switch
    const handleModeSwitch = (newMode: CreationMode) => {
        if (newMode === 'ai' && !canUseAI) return;
        setMode(newMode);
        setAiError(null);
        if (newMode === 'ai') {
            setAiStep('prompt');
            setPrompt('');
            setDraftProject(null);
            setDraftTasks([]);
        }
    };

    // Handle AI generation
    const handleGenerate = async () => {
        if (!canUseAI || !generateProjectDraft) return;
        if (!prompt.trim()) {
            setAiError('Please describe your project first.');
            return;
        }

        setAiStep('loading');
        setAiError(null);

        try {
            const result = await generateProjectDraft({
                seed: prompt.trim(),
                qa: [],
            });

            if (!result || typeof result !== 'object') {
                throw new Error('Invalid response from AI');
            }

            const projectName = typeof result.name === 'string' ? result.name : 'New Project';
            const projectDescription = typeof result.description === 'string' ? result.description : prompt.trim();

            setDraftProject({
                name: projectName,
                description: projectDescription,
                setup: result.setup,
            });

            const tasksRaw: any[] = Array.isArray(result.tasks) ? result.tasks : [];
            const normalizedTasks: TaskDraft[] = tasksRaw
                .filter((t: any) => t && typeof t === 'object' && typeof t.content === 'string')
                .map((t: any, idx: number) => ({
                    id: `draft-${Date.now()}-${idx}`,
                    content: String(t.content),
                    category: TASK_CATEGORIES.includes(t.category as TaskCategory)
                        ? (t.category as TaskCategory)
                        : 'General',
                    impact: typeof t.impact === 'number' ? Math.max(1, Math.min(5, t.impact)) : 3,
                    urgency: typeof t.urgency === 'number' ? Math.max(1, Math.min(5, t.urgency)) : 3,
                    effort: typeof t.effort === 'number' ? Math.max(1, Math.min(5, t.effort)) : 3,
                    isNeedleMover: !!t.isNeedleMover,
                    startDate: typeof t.startDate === 'string' ? t.startDate : undefined,
                    endDate: typeof t.endDate === 'string' ? t.endDate : undefined,
                    enabled: true,
                    isEditing: false,
                }));

            setDraftTasks(normalizedTasks);
            setAiStep('preview');
        } catch (e: any) {
            console.error('Failed to generate project draft', e);
            setAiError(e?.message || 'Failed to generate project. Please try again.');
            setAiStep('prompt');
        }
    };

    // Handle regenerate
    const handleRegenerate = async () => {
        setAiStep('loading');
        await handleGenerate();
    };

    const normalizeImageToSquarePng = async (src: string, outputSize = 256) => {
        const img = new Image();
        img.decoding = "async";
        img.src = src;
        await img.decode();

        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) throw new Error("Invalid image");

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas not supported");
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        let minX = w, minY = h, maxX = -1, maxY = -1;
        const alphaThreshold = 12;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const idx = (y * w + x) * 4 + 3;
                if (data[idx] > alphaThreshold) {
                    if (x < minX) minX = x;
                    if (y < minY) minY = y;
                    if (x > maxX) maxX = x;
                    if (y > maxY) maxY = y;
                }
            }
        }

        if (maxX < 0 || maxY < 0) {
            minX = 0; minY = 0; maxX = w - 1; maxY = h - 1;
        }

        const pad = Math.round(Math.max(w, h) * 0.02);
        minX = Math.max(0, minX - pad);
        minY = Math.max(0, minY - pad);
        maxX = Math.min(w - 1, maxX + pad);
        maxY = Math.min(h - 1, maxY + pad);

        const cropW = maxX - minX + 1;
        const cropH = maxY - minY + 1;

        const out = document.createElement("canvas");
        out.width = outputSize;
        out.height = outputSize;
        const outCtx = out.getContext("2d");
        if (!outCtx) throw new Error("Canvas not supported");

        outCtx.clearRect(0, 0, outputSize, outputSize);
        const contentPad = Math.round(outputSize * 0.08);
        const maxContent = outputSize - contentPad * 2;
        const scale = maxContent / Math.max(cropW, cropH);
        const drawW = cropW * scale;
        const drawH = cropH * scale;
        const dx = (outputSize - drawW) / 2;
        const dy = (outputSize - drawH) / 2;

        outCtx.drawImage(canvas, minX, minY, cropW, cropH, dx, dy, drawW, drawH);
        return out.toDataURL("image/png");
    };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.size > 500000) {
            alert('Logo is too large (max 500KB).');
            return;
        }
        (async () => {
            try {
                const url = URL.createObjectURL(file);
                const normalized = await normalizeImageToSquarePng(url, 256);
                URL.revokeObjectURL(url);
                setLogo(normalized);
            } catch (err) {
                console.warn("Failed to normalize logo, using original image.", err);
                const reader = new FileReader();
                reader.onloadend = () => setLogo(reader.result as string);
                reader.readAsDataURL(file);
            }
        })();
    };

    const handleNormalizeExistingLogo = async () => {
        if (!logo) return;
        try {
            const normalized = await normalizeImageToSquarePng(logo, 256);
            setLogo(normalized);
        } catch (err) {
            console.warn("Failed to normalize existing logo", err);
        }
    };

    // Toggle task enabled
    const toggleTask = (taskId: string) => {
        setDraftTasks(tasks =>
            tasks.map(t => (t.id === taskId ? { ...t, enabled: !t.enabled } : t))
        );
    };

    // Delete task
    const deleteTask = (taskId: string) => {
        setDraftTasks(tasks => tasks.filter(t => t.id !== taskId));
    };

    // Edit task content
    const startEditing = (taskId: string) => {
        setDraftTasks(tasks =>
            tasks.map(t => (t.id === taskId ? { ...t, isEditing: true } : { ...t, isEditing: false }))
        );
    };

    const saveEdit = (taskId: string, newContent: string) => {
        setDraftTasks(tasks =>
            tasks.map(t =>
                t.id === taskId ? { ...t, content: newContent, isEditing: false } : t
            )
        );
    };

    const cancelEdit = (taskId: string) => {
        setDraftTasks(tasks =>
            tasks.map(t => (t.id === taskId ? { ...t, isEditing: false } : t))
        );
    };

    // Handle create project
    const handleCreate = () => {
        const effectiveStripeKey = (stripeSecretKeyDraft.trim() || project?.stripeSecretKey || '').trim();
        const shouldPersistStripeKey = !!effectiveStripeKey;

        if (mode === 'ai' && draftProject) {
            const enabledTasks = draftTasks
                .filter(t => t.enabled && t.content.trim().length > 0)
                .map(({ id, enabled, isEditing, ...rest }) => ({
                    ...rest,
                    createdAt: Date.now(),
                    completedAt: undefined,
                    subtasks: [],
                }));

            onSave({
                id: '',
                name: draftProject.name,
                tagline: undefined,
                description: draftProject.description,
                logo,
                links,
                status: 'Planning',
                isPublic: false,
                currentRevenue: 0,
                targetRevenue: 0,
                setup: draftProject.setup,
                initialTasks: enabledTasks,
            });
            return;
        }

        // Manual mode
        const cleanLinks = Object.fromEntries(
            Object.entries(links || {}).filter(([_, v]) => typeof v === 'string' && v.trim().length > 0)
        ) as Project['links'];

        onSave({
            id: project?.id || '',
            name,
            tagline: tagline.trim() || undefined,
            description,
            logo,
            links: Object.keys(cleanLinks || {}).length > 0 ? cleanLinks : undefined,
            status,
            isPublic,
            currentRevenue: Number(currentRevenue),
            targetRevenue: Number(targetRevenue),
            stripeSecretKey: shouldPersistStripeKey ? effectiveStripeKey : undefined,
            lastMrrSync,
            mrrHistory,
        });
    };

    // Manual form submit
    const handleManualSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleCreate();
    };

    // Enabled task count
    const enabledCount = draftTasks.filter(t => t.enabled).length;

    // Render mode toggle
    const renderModeToggle = () => (
        <div className="flex items-center justify-center gap-1 p-1 bg-secondary/50 rounded-lg">
            <button
                type="button"
                onClick={() => handleModeSwitch('manual')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                    mode === 'manual'
                        ? 'bg-background text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                }`}
            >
                Manual
            </button>
            <button
                type="button"
                onClick={() => handleModeSwitch('ai')}
                disabled={!canUseAI}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                    mode === 'ai'
                        ? 'btn-ai-primary text-white shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                } ${!canUseAI ? 'opacity-50 cursor-not-allowed' : ''}`}
                title={!canUseAI ? (isPro ? 'Configure Clerk + Convex to use AI.' : 'Upgrade to Pro to use AI project creation.') : undefined}
            >
                {canUseAI ? <SparklesIcon className="w-4 h-4" /> : <LockClosedIcon className="w-4 h-4" />}
                <span>AI</span>
                {!isEditing && !isPro && (
                    <span className="ml-1 text-[10px] px-2 py-0.5 rounded-full border border-border bg-background/40 text-muted-foreground">
                        Pro
                    </span>
                )}
            </button>
        </div>
    );

    // Render AI prompt step
    const renderPromptStep = () => (
        <div className="space-y-6">
            <div>
                <label className="block text-sm font-medium mb-2">
                    Describe your project
                </label>
                <textarea
                    ref={textareaRef}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="I want to build a SaaS tool that helps freelancers manage their invoices and track payments..."
                    className="w-full h-32 p-4 bg-background/50 backdrop-blur-sm border border-border rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                            e.preventDefault();
                            handleGenerate();
                        }
                    }}
                />
                <p className="text-xs text-muted-foreground mt-2">
                    Press {navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'}+Enter to generate
                </p>
            </div>

            <div>
                <p className="text-xs text-muted-foreground mb-2">Example prompts:</p>
                <div className="flex flex-wrap gap-2">
                    {EXAMPLE_PROMPTS.map((example, idx) => (
                        <button
                            key={idx}
                            type="button"
                            onClick={() => setPrompt(example)}
                            className="px-3 py-1.5 text-xs bg-secondary/50 hover:bg-secondary border border-border rounded-full transition-colors"
                        >
                            {example.length > 40 ? `${example.slice(0, 40)}...` : example}
                        </button>
                    ))}
                </div>
            </div>

            {aiError && (
                <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
                    {aiError}
                </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4">
                <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                    Cancel
                </button>
                <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={!prompt.trim()}
                    className="btn-ai-primary px-6 py-2.5 rounded-lg text-sm font-medium text-white flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <SparklesIcon className="w-4 h-4" />
                    Generate Project
                </button>
            </div>
        </div>
    );

    // Render loading step
    const renderLoadingStep = () => (
        <div className="flex flex-col items-center justify-center py-16 space-y-6">
            <div className="relative">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 animate-pulse-glow flex items-center justify-center">
                    <SparklesIcon className="w-8 h-8 text-white animate-sparkle" />
                </div>
                <div className="absolute -top-2 -right-2 w-4 h-4">
                    <div className="w-full h-full rounded-full bg-purple-400 animate-ping opacity-75" />
                </div>
                <div className="absolute -bottom-1 -left-2 w-3 h-3">
                    <div className="w-full h-full rounded-full bg-pink-400 animate-ping opacity-75" style={{ animationDelay: '0.5s' }} />
                </div>
            </div>
            <div className="text-center space-y-2">
                <p className="text-lg font-medium">Generating your project...</p>
                <p className="text-sm text-muted-foreground">AI is creating a roadmap tailored to your idea</p>
            </div>
            <div className="w-48 h-1 bg-secondary rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-purple-600 to-pink-600 animate-shimmer" />
            </div>
        </div>
    );

    // Render preview step
    const renderPreviewStep = () => (
        <div className="space-y-6">
            {/* Project details */}
            <div className="space-y-4">
                <div>
                    <label className="block text-xs text-muted-foreground mb-1">Project Name</label>
                    <input
                        type="text"
                        value={draftProject?.name || ''}
                        onChange={(e) => setDraftProject(prev => prev ? { ...prev, name: e.target.value } : null)}
                        className="w-full px-4 py-2 bg-background/50 backdrop-blur-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all font-medium"
                    />
                </div>
                <div>
                    <label className="block text-xs text-muted-foreground mb-1">Description</label>
                    <textarea
                        value={draftProject?.description || ''}
                        onChange={(e) => setDraftProject(prev => prev ? { ...prev, description: e.target.value } : null)}
                        className="w-full h-20 px-4 py-2 bg-background/50 backdrop-blur-sm border border-border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all text-sm"
                    />
                </div>
            </div>

            {/* Tasks header */}
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="font-medium">Generated Tasks</h3>
                    <p className="text-xs text-muted-foreground">
                        {enabledCount} of {draftTasks.length} tasks selected
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setDraftTasks(tasks => tasks.map(t => ({ ...t, enabled: !tasks.every(t => t.enabled) })))}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                    {draftTasks.every(t => t.enabled) ? 'Deselect all' : 'Select all'}
                </button>
            </div>

            {/* Task list */}
            <div
                ref={taskListRef}
                className="max-h-64 overflow-y-auto space-y-2 pr-1 custom-scrollbar"
            >
                {draftTasks.map((task, index) => (
                    <div
                        key={task.id}
                        className={`task-item group flex items-start gap-3 p-3 rounded-lg border transition-all ${
                            task.enabled
                                ? 'bg-background/50 border-border hover:border-purple-500/30'
                                : 'bg-secondary/30 border-transparent opacity-60'
                        }`}
                        style={{ animationDelay: `${index * 30}ms` }}
                    >
                        {/* Checkbox */}
                        <button
                            type="button"
                            onClick={() => toggleTask(task.id)}
                            className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                                task.enabled
                                    ? 'bg-purple-600 border-purple-600 text-white'
                                    : 'border-muted-foreground/30 hover:border-muted-foreground/50'
                            }`}
                        >
                            {task.enabled && <CheckCircleIcon className="w-3 h-3" />}
                        </button>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                            {task.isEditing ? (
                                <input
                                    type="text"
                                    defaultValue={task.content}
                                    autoFocus
                                    className="w-full px-2 py-1 bg-background border border-border rounded text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                                    onBlur={(e) => saveEdit(task.id, e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            saveEdit(task.id, (e.target as HTMLInputElement).value);
                                        } else if (e.key === 'Escape') {
                                            cancelEdit(task.id);
                                        }
                                    }}
                                />
                            ) : (
                                <p className={`text-sm ${task.enabled ? '' : 'line-through'}`}>
                                    {task.content}
                                </p>
                            )}
                            <div className="flex items-center gap-2 mt-1">
                                <span className={`px-2 py-0.5 text-xs rounded-full border ${CATEGORY_COLORS[task.category]}`}>
                                    {task.category}
                                </span>
                                {task.isNeedleMover && (
                                    <span className="px-2 py-0.5 text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 rounded-full">
                                        Key Task
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                type="button"
                                onClick={() => startEditing(task.id)}
                                className="p-1.5 hover:bg-secondary rounded transition-colors"
                                title="Edit"
                            >
                                <PencilIcon className="w-3.5 h-3.5 text-muted-foreground" />
                            </button>
                            <button
                                type="button"
                                onClick={() => deleteTask(task.id)}
                                className="p-1.5 hover:bg-destructive/10 rounded transition-colors"
                                title="Delete"
                            >
                                <TrashIcon className="w-3.5 h-3.5 text-destructive/70" />
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-border">
                <button
                    type="button"
                    onClick={handleRegenerate}
                    className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground border border-border rounded-lg hover:bg-secondary/50 transition-all flex items-center gap-2"
                >
                    <SparklesIcon className="w-4 h-4" />
                    Regenerate
                </button>
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleCreate}
                        disabled={enabledCount === 0 || !draftProject?.name.trim()}
                        className="btn-ai-primary px-6 py-2.5 rounded-lg text-sm font-medium text-white flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Create Project
                        <ArrowRightIcon className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );

    // Render manual form
    const effectiveStripeKey = (stripeSecretKeyDraft.trim() || project?.stripeSecretKey || '').trim();
    const hasSavedStripeKey = !!project?.stripeSecretKey;
    const hasAnyStripeKey = !!effectiveStripeKey;

    const updateMrrHistory = (value: number, syncedAtIso?: string) => {
        const d = syncedAtIso ? new Date(syncedAtIso) : new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const dateKey = `${year}-${month}`;
        setMrrHistory((prev: any[] | undefined) => {
            const next = Array.isArray(prev) ? [...prev] : [];
            const idx = next.findIndex((p) => p?.date === dateKey);
            if (idx >= 0) next[idx] = { ...next[idx], value };
            else next.push({ date: dateKey, value });
            return next.slice(-24);
        });
    };

    const handleValidateStripe = async () => {
        if (!stripeValidateKey) {
            setStripeFeedback({ kind: 'info', text: 'Stripe validation requires Convex to be configured.' });
            return;
        }
        if (!effectiveStripeKey) {
            setStripeFeedback({ kind: 'error', text: 'Paste a Stripe restricted key (rk_live_...) or secret key (sk_...) first.' });
            return;
        }
        setIsStripeBusy(true);
        setStripeFeedback(null);
        try {
            const res = await stripeValidateKey({ stripeSecretKey: effectiveStripeKey });
            if (res?.valid) setStripeFeedback({ kind: 'success', text: 'Stripe key looks valid.' });
            else setStripeFeedback({ kind: 'error', text: res?.error || 'Stripe key is invalid.' });
        } catch (e: any) {
            setStripeFeedback({ kind: 'error', text: e?.message || 'Stripe validation failed.' });
        } finally {
            setIsStripeBusy(false);
        }
    };

    const handleSyncStripeMrr = async () => {
        if (!stripeFetchProjectMrr) {
            setStripeFeedback({ kind: 'info', text: 'Stripe sync requires Convex to be configured.' });
            return;
        }
        if (!effectiveStripeKey) {
            setStripeFeedback({ kind: 'error', text: 'Paste a Stripe key first.' });
            return;
        }
        setIsStripeBusy(true);
        setStripeFeedback(null);
        try {
            const res = await stripeFetchProjectMrr({ stripeSecretKey: effectiveStripeKey });
            const nextMrr = Number(res?.mrr ?? 0);
            const syncedAt = String(res?.syncedAt || new Date().toISOString());
            setCurrentRevenue(nextMrr);
            setLastMrrSync(syncedAt);
            updateMrrHistory(nextMrr, syncedAt);
            setStripeFeedback({ kind: 'success', text: `Synced MRR: $${nextMrr.toLocaleString()}/mo. Click “Save” to persist.` });
        } catch (e: any) {
            setStripeFeedback({ kind: 'error', text: e?.message || 'Stripe sync failed.' });
        } finally {
            setIsStripeBusy(false);
        }
    };

		    const renderManualForm = () => (
		        <form onSubmit={handleManualSubmit} className="space-y-6">
	            <input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />

                    {/* Premium Header with Logo */}
                    <div className="relative p-5 rounded-2xl border border-border bg-gradient-to-br from-card via-card to-secondary/20 overflow-hidden">
                        <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/5 via-purple-500/5 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/4" />

                        <div className="relative flex items-start gap-5">
                            {/* Premium Logo Section */}
                            <div className="relative group shrink-0">
                                <div
                                    className="w-20 h-20 rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 group-hover:scale-[1.02] shadow-lg ring-1 ring-white/10"
                                    onClick={() => logoInputRef.current?.click()}
                                    style={{
                                        background: logo
                                            ? '#000'
                                            : `linear-gradient(135deg, hsl(${name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360}, 65%, 50%), hsl(${(name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360) + 45}, 65%, 40%))`
                                    }}
                                >
                                    {logo ? (
                                        <img src={logo} alt="Project logo" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-white text-3xl font-bold">
                                            {(name || '?').trim().charAt(0).toUpperCase()}
                                        </div>
                                    )}
                                    {/* Upload overlay */}
                                    <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                                        <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0zM18.75 10.5h.008v.008h-.008V10.5z" />
                                        </svg>
                                        <span className="text-[10px] text-white/80 font-medium">{logo ? 'Change' : 'Upload'}</span>
                                    </div>
                                </div>
                                {/* Logo action buttons */}
                                {logo && (
                                    <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all duration-300">
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); handleNormalizeExistingLogo(); }}
                                            className="p-1.5 rounded-lg bg-card/95 backdrop-blur-sm border border-border text-muted-foreground hover:text-primary hover:border-primary/30 transition-colors shadow-lg"
                                            title="Optimize logo"
                                        >
                                            <SparklesIcon className="h-3 w-3" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); setLogo(''); }}
                                            className="p-1.5 rounded-lg bg-card/95 backdrop-blur-sm border border-border text-muted-foreground hover:text-destructive hover:border-destructive/30 transition-colors shadow-lg"
                                            title="Remove logo"
                                        >
                                            <XMarkIcon className="w-3 h-3" />
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Project Info */}
                            <div className="flex-1 min-w-0 space-y-3">
                                <div>
                                    <input
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Project name"
                                        className="text-xl font-bold bg-transparent border-none outline-none w-full placeholder:text-muted-foreground/40 tracking-tight"
                                        required
                                    />
                                </div>
                                <div>
                                    <input
                                        type="text"
                                        value={tagline}
                                        onChange={(e) => setTagline(e.target.value)}
                                        placeholder="Add a compelling tagline..."
                                        className="text-sm text-muted-foreground bg-transparent border-none outline-none w-full placeholder:text-muted-foreground/30"
                                    />
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    {/* Status Badge */}
                                    <select
                                        value={status}
                                        onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                                        className={`appearance-none text-[11px] font-semibold pl-2.5 pr-6 py-1.5 rounded-lg border cursor-pointer outline-none ${
                                            status === 'Live'
                                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                                                : status === 'Launch Prep'
                                                ? 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30'
                                                : status === 'In Progress'
                                                ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30'
                                                : 'bg-secondary/80 text-muted-foreground border-border/80'
                                        }`}
                                    >
                                        {(['Idea', 'Planning', 'In Progress', 'Launch Prep', 'Live', 'Archived'] as ProjectStatus[]).map(s => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                    {/* Revenue Badge */}
                                    {isEditing && (
                                        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                                            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">${currentRevenue.toLocaleString()}</span>
                                            <span className="text-[10px] text-emerald-600/60 dark:text-emerald-400/60">MRR</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="What is this project about? What problem does it solve?"
                            className="w-full h-24 px-4 py-3 bg-secondary/20 border border-border rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 transition-all text-sm placeholder:text-muted-foreground/40"
                        />
                    </div>

                    {/* Startup Zone Toggle */}
                    <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-card">
                        <div className="min-w-0">
                            <div className="text-sm font-semibold text-foreground flex items-center gap-2">
                                Show in Startup Zone
                                {isPublic && <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">Public</span>}
                            </div>
                            <div className="text-xs text-muted-foreground mt-0.5">
                                Makes this project public (name, tagline, logo, links, MRR).
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsPublic((v) => !v)}
                            className={`relative w-12 h-6 rounded-full transition-all duration-300 ${isPublic ? 'bg-emerald-500 shadow-lg shadow-emerald-500/20' : 'bg-secondary border border-border'}`}
                            aria-pressed={isPublic}
                        >
                            <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-all duration-300 flex items-center justify-center ${isPublic ? 'left-[26px]' : 'left-0.5'}`}>
                                {isPublic ? (
                                    <svg className="w-3 h-3 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                    </svg>
                                ) : (
                                    <svg className="w-3 h-3 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                )}
                            </span>
                        </button>
                    </div>

                    {/* Revenue Section (for editing) */}
                    {isEditing && (
                        <div className="p-5 rounded-xl border border-border bg-card space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                                    <CurrencyIcon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold">Revenue</h3>
                                    <p className="text-xs text-muted-foreground">Track your monthly recurring revenue</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium text-muted-foreground">Current MRR</label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                                        <input
                                            type="number"
                                            value={currentRevenue}
                                            onChange={(e) => setCurrentRevenue(Number(e.target.value))}
                                            className="w-full pl-7 pr-4 py-2.5 bg-secondary/30 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 transition-all text-sm"
                                            min="0"
                                        />
                                    </div>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-medium text-muted-foreground">Target MRR</label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">$</span>
                                        <input
                                            type="number"
                                            value={targetRevenue}
                                            onChange={(e) => setTargetRevenue(Number(e.target.value))}
                                            className="w-full pl-7 pr-4 py-2.5 bg-secondary/30 border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 transition-all text-sm"
                                            min="0"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

	                <button
	                    type="button"
	                    onClick={() => setShowAdvanced((v) => !v)}
	                    className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
	                >
	                    {showAdvanced ? 'Hide settings' : 'More settings'}
	                    <ArrowRightIcon className={`w-3.5 h-3.5 transition-transform ${showAdvanced ? 'rotate-90' : ''}`} />
	                </button>

	            {showAdvanced && (
	                <>
	                    <div className="p-4 rounded-xl border border-border bg-card space-y-3">
	                        <div className="flex items-center justify-between">
	                            <h3 className="text-sm font-semibold">Links</h3>
	                            <span className="text-[10px] text-muted-foreground">Paste full URLs or handles</span>
	                        </div>
	                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
	                            <div>
	                                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1">Website</label>
	                                <input
	                                    value={links?.website || ''}
	                                    onChange={(e) => setLinks((prev) => ({ ...(prev || {}), website: e.target.value }))}
	                                    placeholder="shipmode.io"
	                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                />
	                            </div>
	                            <div>
	                                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1">X</label>
	                                <input
	                                    value={links?.twitter || ''}
	                                    onChange={(e) => setLinks((prev) => ({ ...(prev || {}), twitter: e.target.value }))}
	                                    placeholder="@handle"
	                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                />
	                            </div>
	                            <div>
	                                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1">Instagram</label>
	                                <input
	                                    value={(links as any)?.instagram || ''}
	                                    onChange={(e) => setLinks((prev) => ({ ...(prev || {}), instagram: e.target.value } as any))}
	                                    placeholder="@handle"
	                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                />
	                            </div>
	                            <div>
	                                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1">TikTok</label>
	                                <input
	                                    value={(links as any)?.tiktok || ''}
	                                    onChange={(e) => setLinks((prev) => ({ ...(prev || {}), tiktok: e.target.value } as any))}
	                                    placeholder="@handle"
	                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                />
	                            </div>
	                            <div>
	                                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1">YouTube</label>
	                                <input
	                                    value={(links as any)?.youtube || ''}
	                                    onChange={(e) => setLinks((prev) => ({ ...(prev || {}), youtube: e.target.value } as any))}
	                                    placeholder="@channel or URL"
	                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                />
	                            </div>
	                            <div>
	                                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1">Facebook</label>
	                                <input
	                                    value={(links as any)?.facebook || ''}
	                                    onChange={(e) => setLinks((prev) => ({ ...(prev || {}), facebook: e.target.value } as any))}
	                                    placeholder="page name or URL"
	                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                />
	                            </div>
	                            <div>
	                                <label className="block text-[10px] uppercase font-bold text-muted-foreground mb-1">GitHub</label>
	                                <input
	                                    value={links?.github || ''}
	                                    onChange={(e) => setLinks((prev) => ({ ...(prev || {}), github: e.target.value }))}
	                                    placeholder="repo or org"
	                                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                />
	                            </div>
	                        </div>
	                    </div>

                        {!isEditing && (
	                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
	                            <div>
	                                <label className="block text-sm font-medium mb-1">Status</label>
	                                <select
	                                    value={status}
	                                    onChange={(e) => setStatus(e.target.value as ProjectStatus)}
	                                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                >
	                                    {(['Idea', 'Planning', 'In Progress', 'Launch Prep', 'Live', 'Archived'] as ProjectStatus[]).map(s => (
	                                        <option key={s} value={s}>{s}</option>
	                                    ))}
	                                </select>
	                            </div>
	                            <div>
	                                <label className="block text-sm font-medium mb-1">Current MRR ($)</label>
	                                <input
	                                    type="number"
	                                    value={currentRevenue}
	                                    onChange={(e) => setCurrentRevenue(Number(e.target.value))}
	                                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                    min="0"
	                                />
	                            </div>
	                            <div>
	                                <label className="block text-sm font-medium mb-1">Target MRR ($)</label>
	                                <input
	                                    type="number"
	                                    value={targetRevenue}
	                                    onChange={(e) => setTargetRevenue(Number(e.target.value))}
	                                    className="w-full px-4 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                    min="0"
	                                />
	                            </div>
	                        </div>
                        )}

	                    {/* Stripe Integration (per project) */}
	                    <div className="p-4 rounded-xl border border-border bg-secondary/10 space-y-3">
	                        <div className="flex items-center justify-between gap-4">
	                            <div className="min-w-0">
	                                <h3 className="text-sm font-semibold flex items-center gap-2">
	                                    <CurrencyIcon className="w-4 h-4" />
	                                    Stripe (MRR sync)
	                                </h3>
	                                <p className="text-xs text-muted-foreground mt-0.5">
	                                    Paste a restricted key to sync real subscription MRR to this project.
	                                </p>
	                            </div>
	                            <span
	                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border ${
	                                    hasSavedStripeKey
	                                        ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20'
	                                        : hasAnyStripeKey
	                                            ? 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20'
	                                            : 'bg-secondary text-muted-foreground border-border'
	                                }`}
	                            >
	                                <span
	                                    className={`w-1.5 h-1.5 rounded-full ${
	                                        hasSavedStripeKey ? 'bg-green-500' : hasAnyStripeKey ? 'bg-orange-500' : 'bg-muted-foreground/40'
	                                    }`}
	                                />
	                                {hasSavedStripeKey ? 'Saved' : hasAnyStripeKey ? 'Ready' : 'Not connected'}
	                            </span>
	                        </div>

	                        {!showStripeKeyEditor ? (
	                            <button
	                                type="button"
	                                onClick={() => {
	                                    setShowStripeKeyEditor(true);
	                                    setStripeFeedback(null);
	                                    setShowStripeKey(false);
	                                }}
	                                className="w-full px-4 py-2 rounded-lg border border-border bg-background hover:border-primary/30 text-sm font-medium"
	                            >
	                                {hasSavedStripeKey ? 'Update Stripe key' : 'Connect Stripe'}
	                            </button>
	                        ) : (
	                            <div className="space-y-2">
	                                <div className="flex items-center gap-2">
	                                    <input
	                                        type={showStripeKey ? 'text' : 'password'}
	                                        value={stripeSecretKeyDraft}
	                                        onChange={(e) => setStripeSecretKeyDraft(e.target.value)}
	                                        placeholder={hasSavedStripeKey ? 'Paste a new restricted key (rk_live_...)' : 'Paste restricted key (rk_live_...)'}
	                                        className="flex-1 px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
	                                    />
	                                    <button
	                                        type="button"
	                                        onClick={() => setShowStripeKey((v) => !v)}
	                                        className="px-3 py-2 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground"
	                                        title={showStripeKey ? 'Hide key' : 'Show key'}
	                                    >
	                                        {showStripeKey ? <EyeSlashIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
	                                    </button>
	                                    <button
	                                        type="button"
	                                        onClick={() => {
	                                            setStripeSecretKeyDraft('');
	                                            setShowStripeKeyEditor(false);
	                                            setShowStripeKey(false);
	                                            setStripeFeedback(null);
	                                        }}
	                                        className="px-3 py-2 rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground"
	                                    >
	                                        Cancel
	                                    </button>
	                                </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={handleValidateStripe}
                                disabled={isStripeBusy || !effectiveStripeKey}
                                className="px-3 py-1.5 text-xs font-medium rounded-md border border-border bg-background hover:border-primary/30 disabled:opacity-50"
                            >
                                Validate
                            </button>
                            <button
                                type="button"
                                onClick={handleSyncStripeMrr}
                                disabled={isStripeBusy || !effectiveStripeKey}
                                className="px-3 py-1.5 text-xs font-medium rounded-md bg-foreground text-background hover:opacity-90 transition-opacity disabled:opacity-50"
                            >
                                Sync MRR
                            </button>
                            <span className="text-[10px] text-muted-foreground">
                                Uses a restricted key (rk_live_…) and saves on “Save”.
                            </span>
                        </div>

                        {stripeFeedback && (
                            <div className={`text-[11px] ${
                                stripeFeedback.kind === 'error'
                                    ? 'text-destructive'
                                    : stripeFeedback.kind === 'success'
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-muted-foreground'
                            }`}>
                                {stripeFeedback.text}
                            </div>
                        )}

                        {lastMrrSync && (
                            <p className="text-[10px] text-muted-foreground">
                                Last synced: {new Date(lastMrrSync).toLocaleString()}
                            </p>
                        )}
                    </div>
	                )}
	            </div>
                </>
            )}

	            {/* Premium Footer */}
	            <div className="flex items-center justify-between pt-5 border-t border-border">
	                <div className="text-xs text-muted-foreground">
	                    {isEditing && <span>Changes save when you click Save</span>}
	                </div>
	                <div className="flex items-center gap-3">
	                    <button
	                        type="button"
	                        onClick={onClose}
	                        className="px-5 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground border border-border rounded-xl hover:bg-secondary/50 transition-all"
	                    >
	                        Cancel
	                    </button>
	                    <button
	                        type="submit"
	                        disabled={!name.trim()}
	                        className="group relative px-6 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-primary via-primary to-purple-600 text-primary-foreground hover:shadow-lg hover:shadow-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all overflow-hidden"
	                    >
	                        <span className="relative z-10 flex items-center gap-2">
	                            {isEditing ? (
	                                <>
	                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
	                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
	                                    </svg>
	                                    Save Changes
	                                </>
	                            ) : (
	                                <>
	                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
	                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
	                                    </svg>
	                                    Create Project
	                                </>
	                            )}
	                        </span>
	                        <div className="absolute inset-0 bg-gradient-to-r from-primary/80 via-purple-500/80 to-pink-500/80 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
	                    </button>
	                </div>
            </div>
        </form>
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold">
                        {isEditing ? 'Edit Project' : 'New Project'}
                    </h2>
                    {!isEditing && mode === 'ai' && aiStep === 'prompt' && (
                        <p className="text-xs text-muted-foreground mt-1">
                            Describe your idea and let AI generate a roadmap
                        </p>
                    )}
                    {!isEditing && mode === 'ai' && aiStep === 'preview' && (
                        <p className="text-xs text-muted-foreground mt-1">
                            Review and customize your generated project
                        </p>
                    )}
                </div>
            </div>

            {/* Mode toggle (only for new projects) */}
            {!isEditing && canUseAI && aiStep !== 'loading' && renderModeToggle()}

            {/* Content based on mode and step */}
            {mode === 'manual' || isEditing ? (
                renderManualForm()
            ) : (
                <>
                    {aiStep === 'prompt' && renderPromptStep()}
                    {aiStep === 'loading' && renderLoadingStep()}
                    {aiStep === 'preview' && renderPreviewStep()}
                </>
            )}
        </div>
    );
};
