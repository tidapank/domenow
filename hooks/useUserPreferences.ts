import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export interface UserPreferences {
  id?: string;
  user_id: string;
  dark_mode: boolean;
  language: string;
  notifications_enabled: boolean;
  task_reminders: boolean;
  appointment_reminders: boolean;
  daily_reports: boolean;
  sound_enabled: boolean;
  data_collection: boolean;
  analytics: boolean;
  auto_save: boolean;
  offline_mode: boolean;
  monthly_financial_goal: number;
  created_at?: string;
  updated_at?: string;
}

export function useUserPreferences() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchPreferences();
  }, [user]);

  const fetchPreferences = async () => {
    if (!user) return;

    try {
      let { data: prefs, error } = await supabase
        .from('user_preferences')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code === 'PGRST116') {
        // Preferences don't exist, create default ones
        const defaultPrefs: Partial<UserPreferences> = {
          user_id: user.id,
          dark_mode: false,
          language: 'fr',
          notifications_enabled: true,
          task_reminders: true,
          appointment_reminders: true,
          daily_reports: false,
          sound_enabled: true,
          data_collection: true,
          analytics: false,
          auto_save: true,
          offline_mode: true,
          monthly_financial_goal: 0,
        };

        const { data: newPrefs, error: createError } = await supabase
          .from('user_preferences')
          .insert(defaultPrefs)
          .select()
          .single();

        if (createError) throw createError;
        prefs = newPrefs;
      } else if (error) {
        throw error;
      }

      setPreferences(prefs);
    } catch (error) {
      console.error('Error fetching preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const updatePreferences = async (updates: Partial<UserPreferences>) => {
    if (!preferences || !user) return;

    try {
      const { data: updated, error } = await supabase
        .from('user_preferences')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .select()
        .single();

      if (error) throw error;
      setPreferences(updated);
      return updated;
    } catch (error) {
      console.error('Error updating preferences:', error);
      throw error;
    }
  };

  return {
    preferences,
    loading,
    updatePreferences,
    refetch: fetchPreferences,
  };
}