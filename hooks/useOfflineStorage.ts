import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface OfflineData {
  dailyRecords: any[];
  tasks: any[];
  appointments: any[];
  contacts: any[];
  dailyObjectives: any[];
  preferences: any;
  statistics: any;
  lastSync: string;
}

export function useOfflineStorage() {
  const [isOnline, setIsOnline] = useState(true);
  const [offlineData, setOfflineData] = useState<OfflineData | null>(null);
  const [pendingSync, setPendingSync] = useState<any[]>([]);

  useEffect(() => {
    // Monitor network status
    if (Platform.OS === 'web') {
      const updateOnlineStatus = () => {
        setIsOnline(navigator.onLine);
      };

      window.addEventListener('online', updateOnlineStatus);
      window.addEventListener('offline', updateOnlineStatus);
      updateOnlineStatus();

      return () => {
        window.removeEventListener('online', updateOnlineStatus);
        window.removeEventListener('offline', updateOnlineStatus);
      };
    }
  }, []);

  useEffect(() => {
    loadOfflineData();
  }, []);

  const loadOfflineData = async () => {
    try {
      const data = await AsyncStorage.getItem('tododay_offline_data');
      if (data) {
        setOfflineData(JSON.parse(data));
      }

      const pending = await AsyncStorage.getItem('tododay_pending_sync');
      if (pending) {
        setPendingSync(JSON.parse(pending));
      }
    } catch (error) {
      console.error('Error loading offline data:', error);
    }
  };

  const saveOfflineData = async (data: Partial<OfflineData>) => {
    try {
      const currentData = offlineData || {
        dailyRecords: [],
        tasks: [],
        appointments: [],
        contacts: [],
        dailyObjectives: [],
        preferences: null,
        statistics: null,
        lastSync: new Date().toISOString(),
      };

      const updatedData = { ...currentData, ...data, lastSync: new Date().toISOString() };
      await AsyncStorage.setItem('tododay_offline_data', JSON.stringify(updatedData));
      setOfflineData(updatedData);
    } catch (error) {
      console.error('Error saving offline data:', error);
    }
  };

  const addPendingSync = async (operation: any) => {
    try {
      const newPending = [...pendingSync, { ...operation, timestamp: Date.now() }];
      await AsyncStorage.setItem('tododay_pending_sync', JSON.stringify(newPending));
      setPendingSync(newPending);
    } catch (error) {
      console.error('Error adding pending sync:', error);
    }
  };

  const clearPendingSync = async () => {
    try {
      await AsyncStorage.removeItem('tododay_pending_sync');
      setPendingSync([]);
    } catch (error) {
      console.error('Error clearing pending sync:', error);
    }
  };

  const syncWithServer = async (supabase: any, user: any) => {
    if (!isOnline || !user || pendingSync.length === 0) return;

    try {
      // Process pending operations
      for (const operation of pendingSync) {
        switch (operation.type) {
          case 'INSERT':
            await supabase.from(operation.table).insert(operation.data);
            break;
          case 'UPDATE':
            await supabase.from(operation.table).update(operation.data).eq('id', operation.id);
            break;
          case 'DELETE':
            await supabase.from(operation.table).delete().eq('id', operation.id);
            break;
        }
      }

      await clearPendingSync();
      console.log('Sync completed successfully');
    } catch (error) {
      console.error('Error syncing with server:', error);
    }
  };

  return {
    isOnline,
    offlineData,
    saveOfflineData,
    addPendingSync,
    syncWithServer,
    loadOfflineData,
  };
}