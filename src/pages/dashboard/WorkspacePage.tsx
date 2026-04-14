import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';

type TaskCategory = 'Development' | 'Marketing' | 'Design' | 'Strategy' | 'Operations' | 'General';
type ProjectStatus = 'Idea' | 'Planning' | 'In Progress' | 'Launch Prep' | 'Live' | 'Archived';

const TASK_CATEGORIES: TaskCategory[] = ['Development', 'Marketing', 'Design', 'Strategy', 'Operations', 'General'];
const PROJECT_STATUSES: ProjectStatus[] = ['Idea', 'Planning', 'In Progress', 'Launch Prep', 'Live', 'Archived'];

const categoryColors: Record<string, string> = {
    'Development': 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
    'Marketing': 'bg-pink-500/10 text-pink-600 dark:text-pink-400',
    'Design': 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
    'Strategy': 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    'Operations': 'bg-slate-500/10 text-slate-600 dark:text-slate-400',
    'General': 'bg-primary/5 text-muted-foreground',
};

const statusColors: Record<string, string> = {
    'Idea': 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    'Planning': 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    'In Progress': 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    'Launch Prep': 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
    'Live': 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    'Archived': 'bg-slate-500/10 text-slate-500',
};

const isConvexConfigured = !!import.meta.env.VITE_CONVEX_URL;

export default function WorkspacePage() {
    const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
    const [showCreateProject, setShowCreateProject] = useState(false);
    const [newProjectName, setNewProjectName] = useState('');
    const [newTaskContent, setNewTaskContent] = useState('');
    const [newTaskCategory, setNewTaskCategory] = useState<TaskCategory>('Development');
    const [filterCategory, setFilterCategory] = useState<string>('All');
    const [filterStatus, setFilterStatus] = useState<'all' | 'incomplete' | 'complete'>('all');

    const rawProjects = useQuery(api.projects.listCurrent, isConvexConfigured ? {} : 'skip');
    const createProject = useMutation(api.projects.create);
    const createTask = useMutation(api.tasks.create);
    const toggleTask = useMutation(api.tasks.update);
    const deleteTask = useMutation(api.tasks.remove);

    const projects = rawProjects ?? [];
    const isLoading = rawProjects === undefined && isConvexConfigured;

    const selectedProject = useMemo(() => {
        if (!selectedProjectId) return projects[0] ?? null;
        return projects.find((p: any) => p._id === selectedProjectId) ?? projects[0] ?? null;
    }, [projects, selectedProjectId]);

    const filteredTasks = useMemo(() => {
        if (!selectedProject) return [];
        let tasks = selectedProject.tasks ?? [];
        if (filterCategory !== 'All') {
            tasks = tasks.filter((t: any) => t.category === filterCategory);
        }
        if (filterStatus === 'incomplete') {
            tasks = tasks.filter((t: any) => !t.completed);
        } else if (filterStatus === 'complete') {
            tasks = tasks.filter((t: any) => t.completed);
        }
        return tasks;
    }, [selectedProject, filterCategory, filterStatus]);

    const handleCreateProject = async () => {
        if (!newProjectName.trim()) return;
        try {
            await createProject({
                name: newProjectName.trim(),
                description: '',
                status: 'Planning',
                currentRevenue: 0,
                targetRevenue: 0,
            });
            setNewProjectName('');
            setShowCreateProject(false);
        } catch (e) {
            console.error('Failed to create project', e);
        }
    };

    const handleCreateTask = async () => {
        if (!newTaskContent.trim() || !selectedProject) return;
        try {
            await createTask({
                projectId: selectedProject._id,
                content: newTaskContent.trim(),
                impact: 3,
                urgency: 3,
                effort: 3,
                category: newTaskCategory,
            });
            setNewTaskContent('');
        } catch (e) {
            console.error('Failed to create task', e);
        }
    };

    const handleToggleTask = async (taskId: any, completed: boolean) => {
        try {
            await toggleTask({
                taskId,
                completed: !completed,
                ...(completed ? {} : { completedAt: Date.now() }),
            });
        } catch (e) {
            console.error('Failed to toggle task', e);
        }
    };

    const handleDeleteTask = async (taskId: any) => {
        try {
            await deleteTask({ taskId });
        } catch (e) {
            console.error('Failed to delete task', e);
        }
    };

    if (isLoading) {
        return (
            <div className="p-6 lg:p-8 max-w-6xl mx-auto">
                <div className="animate-pulse space-y-4">
                    <div className="h-8 w-48 skeleton rounded" />
                    <div className="h-4 w-64 skeleton rounded" />
                    <div className="grid grid-cols-3 gap-4 mt-8">
                        <div className="h-32 skeleton rounded-lg" />
                        <div className="h-32 skeleton rounded-lg" />
                        <div className="h-32 skeleton rounded-lg" />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 lg:p-8 animate-fade-in">
            <div className="flex gap-6 max-w-7xl mx-auto">
                {/* Project Sidebar */}
                <div className="w-64 shrink-0 hidden lg:block">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Projects</h2>
                        <button
                            onClick={() => setShowCreateProject(true)}
                            className="w-6 h-6 flex items-center justify-center rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors text-lg"
                        >
                            +
                        </button>
                    </div>

                    {showCreateProject && (
                        <div className="mb-3 animate-fade-in">
                            <input
                                type="text"
                                value={newProjectName}
                                onChange={e => setNewProjectName(e.target.value)}
                                placeholder="Project name..."
                                className="input-premium text-sm mb-2"
                                autoFocus
                                onKeyDown={e => e.key === 'Enter' && handleCreateProject()}
                            />
                            <div className="flex gap-2">
                                <button onClick={handleCreateProject} className="btn-primary text-xs flex-1">Create</button>
                                <button onClick={() => { setShowCreateProject(false); setNewProjectName(''); }} className="btn-ghost text-xs">Cancel</button>
                            </div>
                        </div>
                    )}

                    <div className="space-y-1">
                        {projects.map((p: any) => (
                            <button
                                key={p._id}
                                onClick={() => setSelectedProjectId(p._id)}
                                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-all ${
                                    selectedProject?._id === p._id
                                        ? 'bg-secondary text-foreground font-medium'
                                        : 'text-muted-foreground hover:bg-secondary/50 hover:text-foreground'
                                }`}
                            >
                                <div className="flex items-center gap-2">
                                    {p.logo ? (
                                        <img src={p.logo} alt="" className="w-5 h-5 rounded" />
                                    ) : (
                                        <span className="w-5 h-5 rounded bg-gradient-to-br from-orange-500/20 to-pink-500/20 flex items-center justify-center text-[10px]">
                                            {p.name?.charAt(0)?.toUpperCase()}
                                        </span>
                                    )}
                                    <span className="truncate">{p.name}</span>
                                </div>
                                <div className="flex items-center gap-2 mt-1 ml-7">
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${statusColors[p.status] || 'bg-secondary text-muted-foreground'}`}>
                                        {p.status}
                                    </span>
                                    <span className="text-[10px] text-muted-foreground">
                                        {(p.tasks || []).filter((t: any) => !t.completed).length} tasks
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>

                    {projects.length === 0 && !showCreateProject && (
                        <button
                            onClick={() => setShowCreateProject(true)}
                            className="w-full text-center py-8 text-sm text-muted-foreground hover:text-foreground transition-colors"
                        >
                            + Create your first project
                        </button>
                    )}
                </div>

                {/* Main Content */}
                <div className="flex-1 min-w-0">
                    {selectedProject ? (
                        <>
                            {/* Project Header */}
                            <div className="mb-6">
                                <div className="flex items-start justify-between">
                                    <div>
                                        <div className="flex items-center gap-3">
                                            <h1 className="text-2xl font-bold text-foreground">{selectedProject.name}</h1>
                                            <span className={`badge text-xs ${statusColors[selectedProject.status] || ''}`}>
                                                {selectedProject.status}
                                            </span>
                                        </div>
                                        {selectedProject.tagline && (
                                            <p className="text-sm text-muted-foreground mt-1">{selectedProject.tagline}</p>
                                        )}
                                    </div>
                                    {selectedProject.currentRevenue > 0 && (
                                        <div className="text-right">
                                            <div className="text-xl font-bold text-foreground">
                                                ${selectedProject.currentRevenue.toLocaleString()}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                / ${selectedProject.targetRevenue.toLocaleString()} target
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Progress bar */}
                                {selectedProject.tasks?.length > 0 && (
                                    <div className="mt-4">
                                        <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                                            <span>
                                                {selectedProject.tasks.filter((t: any) => t.completed).length} of {selectedProject.tasks.length} tasks complete
                                            </span>
                                            <span>
                                                {Math.round((selectedProject.tasks.filter((t: any) => t.completed).length / selectedProject.tasks.length) * 100)}%
                                            </span>
                                        </div>
                                        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-gradient-to-r from-orange-500 to-pink-500 rounded-full transition-all duration-500"
                                                style={{
                                                    width: `${(selectedProject.tasks.filter((t: any) => t.completed).length / selectedProject.tasks.length) * 100}%`
                                                }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Add Task Form */}
                            <div className="card-premium p-4 mb-4">
                                <div className="flex gap-3">
                                    <input
                                        type="text"
                                        value={newTaskContent}
                                        onChange={e => setNewTaskContent(e.target.value)}
                                        placeholder="Add a new task..."
                                        className="input-premium flex-1"
                                        onKeyDown={e => e.key === 'Enter' && handleCreateTask()}
                                    />
                                    <select
                                        value={newTaskCategory}
                                        onChange={e => setNewTaskCategory(e.target.value as TaskCategory)}
                                        className="input-premium w-36 text-sm"
                                    >
                                        {TASK_CATEGORIES.map(c => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                    <button
                                        onClick={handleCreateTask}
                                        disabled={!newTaskContent.trim()}
                                        className="btn-primary text-sm whitespace-nowrap disabled:opacity-50"
                                    >
                                        Add Task
                                    </button>
                                </div>
                            </div>

                            {/* Filters */}
                            <div className="flex items-center gap-2 mb-4 flex-wrap">
                                <div className="flex items-center gap-1 bg-secondary/50 rounded-lg p-0.5">
                                    {(['all', 'incomplete', 'complete'] as const).map(s => (
                                        <button
                                            key={s}
                                            onClick={() => setFilterStatus(s)}
                                            className={`px-3 py-1 text-xs rounded-md transition-all ${
                                                filterStatus === s
                                                    ? 'bg-background text-foreground shadow-sm font-medium'
                                                    : 'text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            {s.charAt(0).toUpperCase() + s.slice(1)}
                                        </button>
                                    ))}
                                </div>
                                <div className="divider-vertical h-5 mx-1 hidden sm:block" style={{ width: 1, background: 'hsl(var(--border))' }} />
                                <div className="flex items-center gap-1 flex-wrap">
                                    <button
                                        onClick={() => setFilterCategory('All')}
                                        className={`badge text-xs cursor-pointer transition-all ${
                                            filterCategory === 'All' ? 'badge-primary' : ''
                                        }`}
                                    >
                                        All
                                    </button>
                                    {TASK_CATEGORIES.map(c => (
                                        <button
                                            key={c}
                                            onClick={() => setFilterCategory(c)}
                                            className={`badge text-xs cursor-pointer transition-all ${
                                                filterCategory === c ? categoryColors[c] : ''
                                            }`}
                                        >
                                            {c}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Task List */}
                            <div className="space-y-1">
                                {filteredTasks.length === 0 ? (
                                    <div className="card-premium p-8 text-center">
                                        <p className="text-sm text-muted-foreground">
                                            {selectedProject.tasks?.length === 0
                                                ? 'No tasks yet. Add your first task above.'
                                                : 'No tasks match your filters.'}
                                        </p>
                                    </div>
                                ) : (
                                    filteredTasks.map((task: any, i: number) => (
                                        <div
                                            key={task._id}
                                            className={`task-item card-premium p-3 flex items-start gap-3 group ${
                                                task.completed ? 'opacity-60' : ''
                                            }`}
                                            style={{ animationDelay: `${i * 0.03}s` }}
                                        >
                                            <button
                                                onClick={() => handleToggleTask(task._id, task.completed)}
                                                className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                                                    task.completed
                                                        ? 'bg-emerald-500 border-emerald-500 text-white'
                                                        : 'border-border hover:border-foreground/30'
                                                }`}
                                            >
                                                {task.completed && (
                                                    <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                                                        <path d="M2 6L5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                                    </svg>
                                                )}
                                            </button>
                                            <div className="flex-1 min-w-0">
                                                <div className={`text-sm ${task.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                                                    {task.content}
                                                </div>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${categoryColors[task.category] || 'bg-secondary text-muted-foreground'}`}>
                                                        {task.category}
                                                    </span>
                                                    <span className="text-[10px] text-muted-foreground">
                                                        I:{task.impact} U:{task.urgency} E:{task.effort}
                                                    </span>
                                                    {task.isNeedleMover && (
                                                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                                            Needle Mover
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleDeleteTask(task._id)}
                                                className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all text-xs p-1"
                                            >
                                                x
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </>
                    ) : (
                        <div className="text-center py-16 animate-fade-in">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500/10 to-pink-500/10 flex items-center justify-center mx-auto mb-4">
                                <span className="text-2xl">&#x1F4CB;</span>
                            </div>
                            <h2 className="text-xl font-semibold text-foreground mb-2">No projects yet</h2>
                            <p className="text-sm text-muted-foreground mb-6 max-w-sm mx-auto">
                                Create your first project to start managing tasks, tracking revenue, and building your startup.
                            </p>
                            <button
                                onClick={() => setShowCreateProject(true)}
                                className="btn-gradient"
                            >
                                Create Your First Project
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
