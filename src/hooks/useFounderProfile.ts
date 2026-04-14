import { useUser } from "@clerk/clerk-react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useEffect, useState, useCallback, useMemo } from "react";

const isClerkConfigured = !!import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const isConvexConfigured = !!import.meta.env.VITE_CONVEX_URL;

// Profile type matching the Convex schema
export interface FounderProfile {
    _id?: string;
    name: string;
    username: string;
    bio: string;
    avatar: string;
    avatarImage: string;
    twitter: string;
    github: string;
    website: string;
}

const DEFAULT_PROFILE: FounderProfile = {
    name: 'Your Name',
    username: 'yourname',
    bio: 'Building something amazing...',
    avatar: '🚀',
    avatarImage: '',
    twitter: '',
    github: '',
    website: ''
};

export function useFounderProfile() {
    if (!isClerkConfigured) {
        const [localProfile, setLocalProfile] = useState<FounderProfile>(() => {
            const saved = localStorage.getItem('founderProfile');
            return saved ? JSON.parse(saved) : DEFAULT_PROFILE;
        });

        useEffect(() => {
            localStorage.setItem('founderProfile', JSON.stringify(localProfile));
        }, [localProfile]);

        const saveProfile = useCallback(async (updates: Partial<FounderProfile>) => {
            setLocalProfile(prev => ({ ...prev, ...updates }));
        }, []);

        return {
            profile: localProfile,
            saveProfile,
            isLoading: false,
            isSignedIn: false,
            clerkUserId: undefined,
        };
    }

    const { user, isSignedIn, isLoaded } = useUser();

    const localStorageKey = isSignedIn && user?.id ? `founderProfile:${user.id}` : 'founderProfile';

    if (!isConvexConfigured) {
        const [localProfile, setLocalProfile] = useState<FounderProfile>(() => {
            const saved = localStorage.getItem(localStorageKey);
            return saved ? JSON.parse(saved) : DEFAULT_PROFILE;
        });

        useEffect(() => {
            localStorage.setItem(localStorageKey, JSON.stringify(localProfile));
        }, [localProfile, localStorageKey]);

        const saveProfile = useCallback(async (updates: Partial<FounderProfile>) => {
            setLocalProfile(prev => ({ ...prev, ...updates }));
        }, []);

        return {
            profile: localProfile,
            saveProfile,
            isLoading: !isLoaded,
            isSignedIn: isSignedIn ?? false,
            clerkUserId: user?.id,
        };
    }

    // Convex queries/mutations
    const convexProfile = useQuery(api.founders.getCurrent, isSignedIn ? {} : "skip");
    const getOrCreate = useMutation(api.founders.getOrCreate);
    const updateProfileMutation = useMutation(api.founders.updateProfile);

    // Local state for fallback
    const [localProfile, setLocalProfile] = useState<FounderProfile>(() => {
        const saved = localStorage.getItem(localStorageKey);
        return saved ? JSON.parse(saved) : DEFAULT_PROFILE;
    });

    // Sync local profile to localStorage (fallback for non-authenticated users)
    useEffect(() => {
        if (!isSignedIn) {
            localStorage.setItem(localStorageKey, JSON.stringify(localProfile));
        }
    }, [localProfile, isSignedIn, localStorageKey]);

    // Create Convex profile when user signs in
    useEffect(() => {
        if (!isSignedIn || !user) return;
        if (convexProfile === undefined) return;
        if (convexProfile !== null) return;

        void getOrCreate({
            name: user.fullName || user.firstName || 'Founder',
            email: user.primaryEmailAddress?.emailAddress || undefined,
            avatarUrl: user.imageUrl,
        });
    }, [isSignedIn, user, convexProfile, getOrCreate]);

    // Get current profile (Convex if signed in, localStorage if not)
    const profile: FounderProfile = useMemo(() => {
        if (convexProfile) {
            return {
                _id: convexProfile._id,
                name: convexProfile.name || DEFAULT_PROFILE.name,
                username: convexProfile.username || DEFAULT_PROFILE.username,
                bio: convexProfile.bio || DEFAULT_PROFILE.bio,
                avatar: convexProfile.avatarUrl?.charAt(0) || DEFAULT_PROFILE.avatar,
                avatarImage: convexProfile.avatarImage || '',
                twitter: convexProfile.twitter || '',
                github: convexProfile.github || '',
                website: convexProfile.website || '',
            };
        }
        return localProfile;
    }, [convexProfile, localProfile]);

    // Save profile function
    const saveProfile = useCallback(async (updates: Partial<FounderProfile>) => {
        if (isSignedIn && convexProfile?._id) {
            // Save to Convex
            await updateProfileMutation({
                founderId: convexProfile._id as any,
                name: updates.name,
                username: updates.username,
                bio: updates.bio,
                avatarImage: updates.avatarImage,
                twitter: updates.twitter,
                github: updates.github,
                website: updates.website,
            });
        } else {
            // Save to localStorage
            setLocalProfile(prev => ({ ...prev, ...updates }));
        }
    }, [isSignedIn, convexProfile, updateProfileMutation]);

    return {
        profile,
        saveProfile,
        isLoading: !isLoaded || (isSignedIn && convexProfile === undefined),
        isSignedIn: isSignedIn ?? false,
        clerkUserId: user?.id,
    };
}
