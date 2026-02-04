import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Session, User as SupabaseUser } from '@supabase/supabase-js';

export interface User {
  id: string;
  name: string;
  username?: string;
  anonymous_id: string;
  profile_picture?: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  city_id?: string;
  primary_college_id?: string;
  secondary_college_id?: string;
  bio?: string;
  school_mode: boolean;
  is_premium: boolean;
  premium_expiry?: string;
  points: number;
  report_count: number;
  is_banned: boolean;
  interest_hashtags?: string[];
  cover_photo?: string;
  created_at: string;
  updated_at: string;
}

export interface Community {
  id: string;
  name: string;
  subtitle?: string;
  avatar_url?: string;
  type: 'college' | 'city' | 'school';
  college_id?: string;
  city_id?: string;
  member_count: number;
  created_by?: string;
  created_at: string;
  last_active: string;
}

interface AuthState {
  session: Session | null;
  user: User | null;
  currentCommunity: Community | null;
  isLoading: boolean;
  setSession: (session: Session | null) => void;
  setUser: (user: User | null) => void;
  setCurrentCommunity: (community: Community | null) => void;
  fetchUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  user: null,
  currentCommunity: null,
  isLoading: true,

  setSession: (session) => set({ session }),
  
  setUser: (user) => set({ user }),
  
  setCurrentCommunity: (community) => set({ currentCommunity: community }),

  fetchUser: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        set({ session: null, user: null, isLoading: false });
        return;
      }

      const { data: userData, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();

      // If error is not "no rows" error, throw it
      if (error && error.code !== 'PGRST116') throw error;

      // User logged in but no profile yet (will be redirected to onboarding)
      if (!userData) {
        set({ 
          session, 
          user: null,
          isLoading: false 
        });
        return;
      }

      set({ 
        session, 
        user: userData as User,
        isLoading: false 
      });
    } catch (error) {
      console.error('Error fetching user:', error);
      set({ session: null, user: null, isLoading: false });
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, user: null, currentCommunity: null });
  },
}));

// Initialize auth listener
supabase.auth.onAuthStateChange((event, session) => {
  useAuthStore.getState().setSession(session);
  if (session) {
    useAuthStore.getState().fetchUser();
  } else {
    useAuthStore.setState({ user: null, isLoading: false });
  }
});
