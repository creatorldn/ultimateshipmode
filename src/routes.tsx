import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';

// Layouts
import { PublicLayout } from './components/layout/PublicLayout';
import { DashboardLayout } from './components/layout/DashboardLayout';

// Public Pages
import HomePage from './pages/public/HomePage';
import LaunchesPage from './pages/public/LaunchesPage';
import LaunchDetailPage from './pages/public/LaunchDetailPage';
import LeaderboardPage from './pages/public/LeaderboardPage';
import CategoriesPage from './pages/public/CategoriesPage';
import MakerProfilePage from './pages/public/MakerProfilePage';
import SignInPage from './pages/public/SignInPage';
import SignUpPage from './pages/public/SignUpPage';

// Dashboard Pages
import WorkspacePage from './pages/dashboard/WorkspacePage';
import MyLaunchesPage from './pages/dashboard/MyLaunchesPage';
import SubmitLaunchPage from './pages/dashboard/SubmitLaunchPage';
import AnalyticsPage from './pages/dashboard/AnalyticsPage';

const isClerkConfigured = !!import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

function ProtectedRoute({ children }: { children: React.ReactNode }) {
    if (!isClerkConfigured) {
        if (import.meta.env.DEV) return <>{children}</>;
        return <Navigate to="/sign-in" replace />;
    }

    const { isLoaded, isSignedIn } = useAuth();
    if (!isLoaded) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }
    if (!isSignedIn) return <Navigate to="/sign-in" replace />;
    return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
    if (!isClerkConfigured) return <>{children}</>;

    const { isLoaded, isSignedIn } = useAuth();
    if (!isLoaded) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }
    if (isSignedIn) return <Navigate to="/dashboard/workspace" replace />;
    return <>{children}</>;
}

export function AppRoutes() {
    return (
        <Routes>
            {/* Public routes */}
            <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/launches" element={<LaunchesPage />} />
                <Route path="/launches/:slug" element={<LaunchDetailPage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/makers/:username" element={<MakerProfilePage />} />
            </Route>

            {/* Auth routes */}
            <Route path="/sign-in" element={<PublicRoute><SignInPage /></PublicRoute>} />
            <Route path="/sign-up" element={<PublicRoute><SignUpPage /></PublicRoute>} />

            {/* Dashboard routes */}
            <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
                <Route index element={<Navigate to="workspace" replace />} />
                <Route path="workspace" element={<WorkspacePage />} />
                <Route path="launches" element={<MyLaunchesPage />} />
                <Route path="launches/new" element={<SubmitLaunchPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}
