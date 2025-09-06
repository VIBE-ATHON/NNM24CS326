import { useState, useEffect } from 'react';
import { AnonymousSession } from '@/lib/types';
import { ConfessionAPI } from '@/lib/api';

export function useSession() {
  const [session, setSession] = useState<AnonymousSession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeSession();
  }, []);

  const initializeSession = async () => {
    try {
      const sessionData = await ConfessionAPI.getOrCreateSession();
      setSession(sessionData);
    } catch (error) {
      console.error('Failed to initialize session:', error);
    } finally {
      setLoading(false);
    }
  };

  const verifyCampus = async (email: string) => {
    try {
      const result = await ConfessionAPI.verifyCampus(email);
      if (result.success) {
        // Refresh session data
        const updatedSession = await ConfessionAPI.getOrCreateSession();
        setSession(updatedSession);
      }
      return result;
    } catch (error) {
      console.error('Campus verification failed:', error);
      return { success: false };
    }
  };

  return {
    session,
    loading,
    verifyCampus,
    refreshSession: initializeSession
  };
}