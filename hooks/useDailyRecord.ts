import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { DailyRecord, Task, Appointment, Contact } from '@/types/database';
import { useAuth } from '@/contexts/AuthContext';

export function useDailyRecord(date: string) {
  const { user } = useAuth();
  const [dailyRecord, setDailyRecord] = useState<DailyRecord | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    
    fetchDailyRecord();
  }, [user, date]);

  const fetchDailyRecord = async () => {
    if (!user) return;

    try {
      // Fetch or create daily record
      let { data: record, error } = await supabase
        .from('daily_records')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', date)
        .single();

      if (error && error.code === 'PGRST116') {
        // Record doesn't exist, create it
        const { data: newRecord, error: createError } = await supabase
          .from('daily_records')
          .insert({
            user_id: user.id,
            date,
            training_done: false,
          })
          .select()
          .single();

        if (createError) throw createError;
        record = newRecord;
      } else if (error) {
        throw error;
      }

      setDailyRecord(record);

      if (record) {
        // Fetch tasks
        const { data: tasksData, error: tasksError } = await supabase
          .from('tasks')
          .select('*')
          .eq('daily_record_id', record.id)
          .order('created_at', { ascending: true });

        if (tasksError) throw tasksError;
        setTasks(tasksData || []);

        // Fetch appointments
        const { data: appointmentsData, error: appointmentsError } = await supabase
          .from('appointments')
          .select('*')
          .eq('daily_record_id', record.id)
          .order('time', { ascending: true });

        if (appointmentsError) throw appointmentsError;
        setAppointments(appointmentsData || []);

        // Fetch contacts
        const { data: contactsData, error: contactsError } = await supabase
          .from('contacts')
          .select('*')
          .eq('daily_record_id', record.id)
          .order('created_at', { ascending: true });

        if (contactsError) throw contactsError;
        setContacts(contactsData || []);
      }
    } catch (error) {
      console.error('Error fetching daily record:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateDailyRecord = async (updates: Partial<DailyRecord>) => {
    if (!dailyRecord) return;

    try {
      const { data: updated, error } = await supabase
        .from('daily_records')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', dailyRecord.id)
        .select()
        .single();

      if (error) throw error;
      setDailyRecord(updated);
    } catch (error) {
      console.error('Error updating daily record:', error);
      throw error;
    }
  };

  // Task functions
  const addTask = async (title: string, durationMinutes: number, priority: 'A' | 'B' | 'C' | 'D') => {
    if (!dailyRecord) return;

    try {
      const { data: newTask, error } = await supabase
        .from('tasks')
        .insert({
          daily_record_id: dailyRecord.id,
          title,
          duration_minutes: durationMinutes,
          priority,
          completed: false,
        })
        .select()
        .single();

      if (error) throw error;
      setTasks(prev => [...prev, newTask]);
    } catch (error) {
      console.error('Error adding task:', error);
      throw error;
    }
  };

  const updateTask = async (taskId: string, updates: Partial<Task>) => {
    try {
      const { data: updated, error } = await supabase
        .from('tasks')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', taskId)
        .select()
        .single();

      if (error) throw error;
      setTasks(prev => prev.map(task => task.id === taskId ? updated : task));
    } catch (error) {
      console.error('Error updating task:', error);
      throw error;
    }
  };

  const deleteTask = async (taskId: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskId);

      if (error) throw error;
      setTasks(prev => prev.filter(task => task.id !== taskId));
    } catch (error) {
      console.error('Error deleting task:', error);
      throw error;
    }
  };

  // Appointment functions
  const addAppointment = async (time: string, title: string) => {
    if (!dailyRecord) return;

    try {
      const { data: newAppointment, error } = await supabase
        .from('appointments')
        .insert({
          daily_record_id: dailyRecord.id,
          time,
          title,
          honored: false,
        })
        .select()
        .single();

      if (error) throw error;
      setAppointments(prev => [...prev, newAppointment].sort((a, b) => a.time.localeCompare(b.time)));
      return newAppointment;
    } catch (error) {
      console.error('Error adding appointment:', error);
      throw error;
    }
  };

  const updateAppointment = async (appointmentId: string, updates: Partial<Appointment>) => {
    try {
      const { data: updated, error } = await supabase
        .from('appointments')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', appointmentId)
        .select()
        .single();

      if (error) throw error;
      setAppointments(prev => prev.map(apt => apt.id === appointmentId ? updated : apt));
    } catch (error) {
      console.error('Error updating appointment:', error);
      throw error;
    }
  };

  const deleteAppointment = async (appointmentId: string) => {
    try {
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', appointmentId);

      if (error) throw error;
      setAppointments(prev => prev.filter(apt => apt.id !== appointmentId));
    } catch (error) {
      console.error('Error deleting appointment:', error);
      throw error;
    }
  };

  // Contact functions
  const addContact = async (name: string, phone?: string, notes?: string) => {
    if (!dailyRecord) return;

    try {
      const { data: newContact, error } = await supabase
        .from('contacts')
        .insert({
          daily_record_id: dailyRecord.id,
          name,
          phone,
          notes,
          called: false,
        })
        .select()
        .single();

      if (error) throw error;
      setContacts(prev => [...prev, newContact]);
      return newContact;
    } catch (error) {
      console.error('Error adding contact:', error);
      throw error;
    }
  };

  const updateContact = async (contactId: string, updates: Partial<Contact>) => {
    try {
      const { data: updated, error } = await supabase
        .from('contacts')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', contactId)
        .select()
        .single();

      if (error) throw error;
      setContacts(prev => prev.map(contact => contact.id === contactId ? updated : contact));
    } catch (error) {
      console.error('Error updating contact:', error);
      throw error;
    }
  };

  const deleteContact = async (contactId: string) => {
    try {
      const { error } = await supabase
        .from('contacts')
        .delete()
        .eq('id', contactId);

      if (error) throw error;
      setContacts(prev => prev.filter(contact => contact.id !== contactId));
    } catch (error) {
      console.error('Error deleting contact:', error);
      throw error;
    }
  };

  return {
    dailyRecord,
    tasks,
    appointments,
    contacts,
    loading,
    updateDailyRecord,
    addTask,
    updateTask,
    deleteTask,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    addContact,
    updateContact,
    deleteContact,
    refetch: fetchDailyRecord,
  };
}