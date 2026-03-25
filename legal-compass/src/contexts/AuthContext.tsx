import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  role: 'judge' | 'admin' | 'citizen' | null;
  isDemo: boolean;
  signOut: () => Promise<void>;
  signInAsDemo: (role: 'citizen' | 'judge') => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  role: null,
  isDemo: false,
  signOut: async () => {},
  signInAsDemo: () => {},
});

export const useAuth = () => useContext(AuthContext);

const SESSION_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<'judge' | 'admin' | 'citizen' | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const fetchRole = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .single();
      
      const userRole = (error || !data) ? 'citizen' : (data.role as 'judge' | 'admin');
      setRole(userRole);
      return userRole;
    } catch (err) {
      setRole('citizen');
      return 'citizen';
    }
  }, []);

  const signInAsDemo = useCallback((selectedRole: 'citizen' | 'judge') => {
    setIsDemo(true);
    setRole(selectedRole);
    // Mock user for UI purposes
    const mockUser = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: `demo-${selectedRole}@justicebridge.test`,
      user_metadata: { full_name: `Demo ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}` },
      aud: 'authenticated',
      role: 'authenticated',
    } as any;
    setUser(mockUser);
    setSession({ access_token: 'demo-token', user: mockUser } as any);
    setLoading(false);
  }, []);

  const signOut = useCallback(async () => {
    if (!isDemo) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
    setRole(null);
    setIsDemo(false);
  }, [isDemo]);

  const resetTimer = useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (session) {
      timeoutRef.current = setTimeout(() => {
        signOut();
      }, SESSION_TIMEOUT_MS);
    }
  }, [session, signOut]);

  useEffect(() => {
    const events = ["mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, resetTimer));
    resetTimer();
    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimer));
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [resetTimer]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        setSession(session);
        setUser(session.user);
        await fetchRole(session.user.id);
      } else {
        setSession(null);
        setUser(null);
        setRole(null);
      }
      setLoading(false);
    });

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        setSession(session);
        setUser(session.user);
        await fetchRole(session.user.id);
      } else {
        setSession(null);
        setUser(null);
        setRole(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [fetchRole]);

  return (
    <AuthContext.Provider value={{ user, session, loading, role, isDemo, signOut, signInAsDemo }}>
      {children}
    </AuthContext.Provider>
  );
}
