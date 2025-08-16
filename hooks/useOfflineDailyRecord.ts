import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useOfflineStorage } from './useOfflineStorage';
import { supabase } from '@/lib/supabase';
import { DailyRecord, Task, Appointment, Contact, DailyObjective } from '@/types/database';

export function useOfflineDailyRecord(date: string) {
  const { user } = useAuth();
  const { isOnline, offlineData, saveOfflineData, addPendingSync, syncWithServer } = useOfflineStorage();
  
  const [dailyRecord, setDailyRecord] = useState<DailyRecord | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [dailyObjectives, setDailyObjectives] = useState<DailyObjective[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchDailyRecord();
  }, [user, date, isOnline]);

  useEffect(() => {
    if (isOnline && user) {
      syncWithServer(supabase, user);
    }
  }, [isOnline, user]);

  const fetchDailyRecord = async () => {
    if (!user) return;

    try {
      if (isOnline) {
        // Fetch from server
        await fetchFromServer();
      } else {
        // Load from offline storage
        loadFromOfflineStorage();
      }
    } catch (error) {
      console.error('Error fetching daily record:', error);
      // Fallback to offline data
      loadFromOfflineStorage();
    } finally {
      setLoading(false);
    }
  };

  const fetchFromServer = async () => {
    if (!user) return;

    // Fetch or create daily record
    let { data: record, error } = await supabase
      .from('daily_records')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', date)
      .single();

    if (error && error.code === 'PGRST116') {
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
      // Fetch related data
      const [tasksData, appointmentsData, contactsData, objectivesData] = await Promise.all([
        supabase.from('tasks').select('*').eq('daily_record_id', record.id).order('created_at'),
        supabase.from('appointments').select('*').eq('daily_record_id', record.id).order('time'),
        supabase.from('contacts').select('*').eq('daily_record_id', record.id).order('created_at'),
        supabase.from('daily_objectives').select('*').eq('daily_record_id', record.id).order('created_at'),
      ]);

      setTasks(tasksData.data || []);
      setAppointments(appointmentsData.data || []);
      setContacts(contactsData.data || []);
      setDailyObjectives(objectivesData.data || []);

      // Save to offline storage
      await saveOfflineData({
        dailyRecords: [record],
        tasks: tasksData.data || [],
        appointments: appointmentsData.data || [],
        contacts: contactsData.data || [],
        dailyObjectives: objectivesData.data || [],
      });
    }
  };

  const loadFromOfflineStorage = () => {
    if (!offlineData) return;

    const record = offlineData.dailyRecords.find(r => r.date === date);
    setDailyRecord(record || null);

    if (record) {
      setTasks(offlineData.tasks.filter(t => t.daily_record_id === record.id));
      setAppointments(offlineData.appointments.filter(a => a.daily_record_id === record.id));
      setContacts(offlineData.contacts.filter(c => c.daily_record_id === record.id));
      setDailyObjectives(offlineData.dailyObjectives?.filter(o => o.daily_record_id === record.id) || []);
    }
  };

  const updateDailyRecord = async (updates: Partial<DailyRecord>) => {
    if (!dailyRecord) return;

    const updatedRecord = { ...dailyRecord, ...updates, updated_at: new Date().toISOString() };
    setDailyRecord(updatedRecord);

    if (isOnline) {
      try {
        await supabase
          .from('daily_records')
          .update(updates)
          .eq('id', dailyRecord.id);
      } catch (error) {
        console.error('Error updating daily record:', error);
        await addPendingSync({
          type: 'UPDATE',
          table: 'daily_records',
          id: dailyRecord.id,
          data: updates,
        });
      }
    } else {
      await addPendingSync({
        type: 'UPDATE',
        table: 'daily_records',
        id: dailyRecord.id,
        data: updates,
      });
    }

    // Update offline storage
    const updatedRecords = offlineData?.dailyRecords.map(r => 
      r.id === dailyRecord.id ? updatedRecord : r
    ) || [updatedRecord];
    
    await saveOfflineData({ dailyRecords: updatedRecords });
  };

  // Daily Objectives functions
  const addDailyObjective = async (title: string) => {
    if (!dailyRecord) return;

    const newObjective: DailyObjective = {
      id: `temp_${Date.now()}`,
      daily_record_id: dailyRecord.id,
      title,
      achieved: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setDailyObjectives(prev => [...prev, newObjective]);

    if (isOnline) {
      try {
        const { data, error } = await supabase
          .from('daily_objectives')
          .insert({
            daily_record_id: dailyRecord.id,
            title,
            achieved: false,
          })
          .select()
          .single();

        if (error) throw error;
        
        // Update with real ID
        setDailyObjectives(prev => prev.map(o => o.id === newObjective.id ? data : o));
        return data;
      } catch (error) {
        console.error('Error adding objective:', error);
        await addPendingSync({
          type: 'INSERT',
          table: 'daily_objectives',
          data: {
            daily_record_id: dailyRecord.id,
            title,
            achieved: false,
          },
        });
      }
    } else {
      await addPendingSync({
        type: 'INSERT',
        table: 'daily_objectives',
        data: {
          daily_record_id: dailyRecord.id,
          title,
          achieved: false,
        },
      });
    }

    // Update offline storage
    const updatedObjectives = [...(offlineData?.dailyObjectives || []), newObjective];
    await saveOfflineData({ dailyObjectives: updatedObjectives });
    return newObjective;
  };

  const updateDailyObjective = async (objectiveId: string, updates: Partial<DailyObjective>) => {
    const updatedObjectives = dailyObjectives.map(objective => 
      objective.id === objectiveId ? { ...objective, ...updates, updated_at: new Date().toISOString() } : objective
    );
    setDailyObjectives(updatedObjectives);

    if (isOnline) {
      try {
        await supabase.from('daily_objectives').update(updates).eq('id', objectiveId);
      } catch (error) {
        await addPendingSync({ type: 'UPDATE', table: 'daily_objectives', id: objectiveId, data: updates });
      }
    } else {
      await addPendingSync({ type: 'UPDATE', table: 'daily_objectives', id: objectiveId, data: updates });
    }

    await saveOfflineData({ dailyObjectives: updatedObjectives });
  };

  const deleteDailyObjective = async (objectiveId: string) => {
    setDailyObjectives(prev => prev.filter(objective => objective.id !== objectiveId));

    if (isOnline) {
      try {
        await supabase.from('daily_objectives').delete().eq('id', objectiveId);
      } catch (error) {
        await addPendingSync({ type: 'DELETE', table: 'daily_objectives', id: objectiveId });
      }
    } else {
      await addPendingSync({ type: 'DELETE', table: 'daily_objectives', id: objectiveId });
    }

    const updatedObjectives = (offlineData?.dailyObjectives || []).filter(o => o.id !== objectiveId);
    await saveOfflineData({ dailyObjectives: updatedObjectives });
  };

  const addTask = async (title: string, durationMinutes: number, priority: 'A' | 'B' | 'C' | 'D') => {
    if (!dailyRecord) return;

    const newTask: Task = {
      id: `temp_${Date.now()}`,
      daily_record_id: dailyRecord.id,
      title,
      duration_minutes: durationMinutes,
      priority,
      completed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setTasks(prev => [...prev, newTask]);

    if (isOnline) {
      try {
        const { data, error } = await supabase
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
        
        // Update with real ID
        setTasks(prev => prev.map(t => t.id === newTask.id ? data : t));
      } catch (error) {
        console.error('Error adding task:', error);
        await addPendingSync({
          type: 'INSERT',
          table: 'tasks',
          data: {
            daily_record_id: dailyRecord.id,
            title,
            duration_minutes: durationMinutes,
            priority,
            completed: false,
          },
        });
      }
    } else {
      await addPendingSync({
        type: 'INSERT',
        table: 'tasks',
        data: {
          daily_record_id: dailyRecord.id,
          title,
          duration_minutes: durationMinutes,
          priority,
          completed: false,
        },
      });
    }

    // Update offline storage
    const updatedTasks = [...(offlineData?.tasks || []), newTask];
    await saveOfflineData({ tasks: updatedTasks });
  };

  const updateTask = async (taskId: string, updates: Partial<Task>) => {
    const updatedTasks = tasks.map(task => 
      task.id === taskId ? { ...task, ...updates, updated_at: new Date().toISOString() } : task
    );
    setTasks(updatedTasks);

    if (isOnline) {
      try {
        await supabase
          .from('tasks')
          .update(updates)
          .eq('id', taskId);
      } catch (error) {
        console.error('Error updating task:', error);
        await addPendingSync({
          type: 'UPDATE',
          table: 'tasks',
          id: taskId,
          data: updates,
        });
      }
    } else {
      await addPendingSync({
        type: 'UPDATE',
        table: 'tasks',
        id: taskId,
        data: updates,
      });
    }

    // Update offline storage
    await saveOfflineData({ tasks: updatedTasks });
  };

  const deleteTask = async (taskId: string) => {
    setTasks(prev => prev.filter(task => task.id !== taskId));

    if (isOnline) {
      try {
        await supabase
          .from('tasks')
          .delete()
          .eq('id', taskId);
      } catch (error) {
        console.error('Error deleting task:', error);
        await addPendingSync({
          type: 'DELETE',
          table: 'tasks',
          id: taskId,
        });
      }
    } else {
      await addPendingSync({
        type: 'DELETE',
        table: 'tasks',
        id: taskId,
      });
    }

    // Update offline storage
    const updatedTasks = (offlineData?.tasks || []).filter(t => t.id !== taskId);
    await saveOfflineData({ tasks: updatedTasks });
  };

  // Similar implementations for appointments and contacts...
  const addAppointment = async (time: string, title: string) => {
    if (!dailyRecord) return;

    const newAppointment: Appointment = {
      id: `temp_${Date.now()}`,
      daily_record_id: dailyRecord.id,
      time,
      title,
      honored: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setAppointments(prev => [...prev, newAppointment].sort((a, b) => a.time.localeCompare(b.time)));

    if (isOnline) {
      try {
        const { data, error } = await supabase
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
        setAppointments(prev => prev.map(a => a.id === newAppointment.id ? data : a));
        return data;
      } catch (error) {
        console.error('Error adding appointment:', error);
        await addPendingSync({
          type: 'INSERT',
          table: 'appointments',
          data: { daily_record_id: dailyRecord.id, time, title, honored: false },
        });
      }
    } else {
      await addPendingSync({
        type: 'INSERT',
        table: 'appointments',
        data: { daily_record_id: dailyRecord.id, time, title, honored: false },
      });
    }

    const updatedAppointments = [...(offlineData?.appointments || []), newAppointment];
    await saveOfflineData({ appointments: updatedAppointments });
    return newAppointment;
  };

  const updateAppointment = async (appointmentId: string, updates: Partial<Appointment>) => {
    const updatedAppointments = appointments.map(apt => 
      apt.id === appointmentId ? { ...apt, ...updates, updated_at: new Date().toISOString() } : apt
    );
    setAppointments(updatedAppointments);

    if (isOnline) {
      try {
        await supabase.from('appointments').update(updates).eq('id', appointmentId);
      } catch (error) {
        await addPendingSync({ type: 'UPDATE', table: 'appointments', id: appointmentId, data: updates });
      }
    } else {
      await addPendingSync({ type: 'UPDATE', table: 'appointments', id: appointmentId, data: updates });
    }

    await saveOfflineData({ appointments: updatedAppointments });
  };

  const deleteAppointment = async (appointmentId: string) => {
    setAppointments(prev => prev.filter(apt => apt.id !== appointmentId));

    if (isOnline) {
      try {
        await supabase.from('appointments').delete().eq('id', appointmentId);
      } catch (error) {
        await addPendingSync({ type: 'DELETE', table: 'appointments', id: appointmentId });
      }
    } else {
      await addPendingSync({ type: 'DELETE', table: 'appointments', id: appointmentId });
    }

    const updatedAppointments = (offlineData?.appointments || []).filter(a => a.id !== appointmentId);
    await saveOfflineData({ appointments: updatedAppointments });
  };

  const addContact = async (name: string, phone?: string, notes?: string) => {
    if (!dailyRecord) return;

    const newContact: Contact = {
      id: `temp_${Date.now()}`,
      daily_record_id: dailyRecord.id,
      name,
      phone: phone || null,
      notes: notes || null,
      called: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    setContacts(prev => [...prev, newContact]);

    if (isOnline) {
      try {
        const { data, error } = await supabase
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
        setContacts(prev => prev.map(c => c.id === newContact.id ? data : c));
        return data;
      } catch (error) {
        await addPendingSync({
          type: 'INSERT',
          table: 'contacts',
          data: { daily_record_id: dailyRecord.id, name, phone, notes, called: false },
        });
      }
    } else {
      await addPendingSync({
        type: 'INSERT',
        table: 'contacts',
        data: { daily_record_id: dailyRecord.id, name, phone, notes, called: false },
      });
    }

    const updatedContacts = [...(offlineData?.contacts || []), newContact];
    await saveOfflineData({ contacts: updatedContacts });
    return newContact;
  };

  const updateContact = async (contactId: string, updates: Partial<Contact>) => {
    const updatedContacts = contacts.map(contact => 
      contact.id === contactId ? { ...contact, ...updates, updated_at: new Date().toISOString() } : contact
    );
    setContacts(updatedContacts);

    if (isOnline) {
      try {
        await supabase.from('contacts').update(updates).eq('id', contactId);
      } catch (error) {
        await addPendingSync({ type: 'UPDATE', table: 'contacts', id: contactId, data: updates });
      }
    } else {
      await addPendingSync({ type: 'UPDATE', table: 'contacts', id: contactId, data: updates });
    }

    await saveOfflineData({ contacts: updatedContacts });
  };

  const deleteContact = async (contactId: string) => {
    setContacts(prev => prev.filter(contact => contact.id !== contactId));

    if (isOnline) {
      try {
        await supabase.from('contacts').delete().eq('id', contactId);
      } catch (error) {
        await addPendingSync({ type: 'DELETE', table: 'contacts', id: contactId });
      }
    } else {
      await addPendingSync({ type: 'DELETE', table: 'contacts', id: contactId });
    }

    const updatedContacts = (offlineData?.contacts || []).filter(c => c.id !== contactId);
    await saveOfflineData({ contacts: updatedContacts });
  };

  return {
    dailyRecord,
    tasks,
    appointments,
    contacts,
    dailyObjectives,
    loading,
    isOnline,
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
    addDailyObjective,
    updateDailyObjective,
    deleteDailyObjective,
    refetch: fetchDailyRecord,
  };
}