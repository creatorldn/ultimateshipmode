import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider, useAuth } from '@clerk/clerk-react';
import { ConvexProvider, ConvexReactClient } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { AppRoutes } from './routes';
import './index.css';

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const convexUrl = import.meta.env.VITE_CONVEX_URL;
const clerkDomain = import.meta.env.VITE_CLERK_DOMAIN;
const clerkJsUrl = import.meta.env.VITE_CLERK_JS_URL;

const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

function App() {
    return (
        <BrowserRouter>
            <AppRoutes />
        </BrowserRouter>
    );
}

function AppWithProviders() {
    let app = <App />;

    if (clerkPubKey && convex) {
        app = (
            <ClerkProvider
                publishableKey={clerkPubKey}
                {...(clerkDomain ? { domain: clerkDomain } : {})}
                {...(clerkJsUrl ? { clerkJSUrl: clerkJsUrl } : {})}
            >
                <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
                    {app}
                </ConvexProviderWithClerk>
            </ClerkProvider>
        );
    } else {
        if (convex) {
            app = <ConvexProvider client={convex}>{app}</ConvexProvider>;
        }
        if (clerkPubKey) {
            app = (
                <ClerkProvider
                    publishableKey={clerkPubKey}
                    {...(clerkDomain ? { domain: clerkDomain } : {})}
                    {...(clerkJsUrl ? { clerkJSUrl: clerkJsUrl } : {})}
                >
                    {app}
                </ClerkProvider>
            );
        }
    }

    return app;
}

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <AppWithProviders />
    </React.StrictMode>
);
