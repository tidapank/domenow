import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

export interface UserStatistics {
  id?: string;
  user_id: string;
  total_days_active: number;
  total_tasks_completed: number;
  total_pages_read: number;
  total_income_fcfa: number;
  total_appointments_honored: number;
  total_contacts_called: number;
  productivity_score: number;
  last_activity_date?: string;
  created_at?: string;
  updated_at?: string;
  // Calculated fields
  monthly_income_sum?: number;
  monthly_financial_goal?: number;
  monthly_progress_percentage?: number;
}

export function useUserStatistics() {
  const { user } = useAuth();
  const [statistics, setStatistics] = useState<UserStatistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchStatistics();
  }, [user]);

  const fetchStatistics = async () => {
    if (!user) return;

    try {
      let { data: stats, error } = await supabase
        .from('user_statistics')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code === 'PGRST116') {
        // Statistics don't exist, create default ones
        const defaultStats: Partial<UserStatistics> = {
          user_id: user.id,
          total_days_active: 0,
          total_tasks_completed: 0,
          total_pages_read: 0,
          total_income_fcfa: 0,
          total_appointments_honored: 0,
          total_contacts_called: 0,
          productivity_score: 0,
        };

        const { data: newStats, error: createError } = await supabase
          .from('user_statistics')
          .insert(defaultStats)
          .select()
          .single();

        if (createError) throw createError;
        stats = newStats;
      } else if (error) {
        throw error;
      }

      // Calculate real-time statistics
      await calculateRealTimeStats(stats);
      setStatistics(stats);
    } catch (error) {
      console.error('Error fetching statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateRealTimeStats = async (stats: UserStatistics) => {
    if (!user) return;

    try {
      // Get user preferences for monthly financial goal
      const { data: preferences } = await supabase
        .from('user_preferences')
        .select('monthly_financial_goal')
        .eq('user_id', user.id)
        .single();

      const monthlyFinancialGoal = preferences?.monthly_financial_goal || 0;

      // Get current month's start and end dates
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      // Get total days active
      const { data: dailyRecords } = await supabase
        .from('daily_records')
        .select('id, date, income_fcfa')
        .eq('user_id', user.id);

      // Calculate monthly income sum
      const monthlyIncomeSum = dailyRecords
        ?.filter(record => {
          const recordDate = new Date(record.date);
          return recordDate >= startOfMonth && recordDate <= endOfMonth;
        })
        .reduce((sum, record) => sum + (record.income_fcfa || 0), 0) || 0;

      // Calculate monthly progress percentage
      const monthlyProgressPercentage = monthlyFinancialGoal > 0 
        ? Math.min(100, (monthlyIncomeSum / monthlyFinancialGoal) * 100)
        : 0;

      // Get total tasks completed
      const { data: tasks } = await supabase
        .from('tasks')
        .select('completed, daily_record_id')
        .eq('completed', true)
        .in('daily_record_id', 
          dailyRecords?.map(record => record.id) || []
        );

      // Get total pages read and income
      const { data: records } = await supabase
        .from('daily_records')
        .select('pages_read, income_fcfa')
        .eq('user_id', user.id);

      // Get appointments honored
      const { data: appointments } = await supabase
        .from('appointments')
        .select('honored, daily_record_id')
        .eq('honored', true)
        .in('daily_record_id', 
          dailyRecords?.map(record => record.id) || []
        );

      // Get contacts called
      const { data: contacts } = await supabase
        .from('contacts')
        .select('called, daily_record_id')
        .eq('called', true)
        .in('daily_record_id', 
          dailyRecords?.map(record => record.id) || []
        );

      // Update statistics
      const totalDaysActive = dailyRecords?.length || 0;
      const totalTasksCompleted = tasks?.length || 0;
      const totalPagesRead = records?.reduce((sum, record) => sum + (record.pages_read || 0), 0) || 0;
      const totalIncome = records?.reduce((sum, record) => sum + (record.income_fcfa || 0), 0) || 0;
      const totalAppointmentsHonored = appointments?.length || 0;
      const totalContactsCalled = contacts?.length || 0;

      // Calculate productivity score (0-100)
      const productivityScore = totalDaysActive > 0 
        ? Math.min(100, Math.round(
            (totalTasksCompleted * 0.4 + 
             totalAppointmentsHonored * 0.3 + 
             totalContactsCalled * 0.2 + 
             Math.min(totalPagesRead / 10, 10) * 0.1) / totalDaysActive * 20
          ))
        : 0;

      // Update the stats object
      stats.total_days_active = totalDaysActive;
      stats.total_tasks_completed = totalTasksCompleted;
      stats.total_pages_read = totalPagesRead;
      stats.total_income_fcfa = totalIncome;
      stats.total_appointments_honored = totalAppointmentsHonored;
      stats.total_contacts_called = totalContactsCalled;
      stats.productivity_score = productivityScore;
      stats.monthly_income_sum = monthlyIncomeSum;
      stats.monthly_financial_goal = monthlyFinancialGoal;
      stats.monthly_progress_percentage = monthlyProgressPercentage;

      // Update in database
      await supabase
        .from('user_statistics')
        .update({
          total_days_active: totalDaysActive,
          total_tasks_completed: totalTasksCompleted,
          total_pages_read: totalPagesRead,
          total_income_fcfa: totalIncome,
          total_appointments_honored: totalAppointmentsHonored,
          total_contacts_called: totalContactsCalled,
          productivity_score: productivityScore,
          last_activity_date: new Date().toISOString().split('T')[0],
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', user.id);

    } catch (error) {
      console.error('Error calculating statistics:', error);
    }
  };

  return {
    statistics,
    loading,
    refetch: fetchStatistics,
  };
}