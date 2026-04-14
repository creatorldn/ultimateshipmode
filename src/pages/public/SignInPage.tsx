import { Link } from 'react-router-dom';
import { SignIn } from '@clerk/clerk-react';

const isClerkConfigured = !!import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

export default function SignInPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md animate-fade-in">
        {isClerkConfigured ? (
          <div className="flex justify-center">
            <SignIn
              appearance={{
                elements: {
                  rootBox: 'w-full',
                  card: 'bg-card border border-border shadow-lg rounded-xl',
                },
              }}
              routing="path"
              path="/sign-in"
              signUpUrl="/sign-up"
              afterSignInUrl="/dashboard/workspace"
            />
          </div>
        ) : (
          <div className="card-premium p-8 text-center">
            <div className="w-14 h-14 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
              <span className="text-2xl text-muted-foreground">&#x1F512;</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">Demo Mode</h1>
            <p className="text-sm text-muted-foreground mb-6">
              Authentication is not configured. Set up Clerk to enable sign in.
            </p>
            <Link to="/" className="btn-secondary">
              Back to Home
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
