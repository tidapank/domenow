import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

export const requestNotificationPermissions = async () => {
  if (Platform.OS === 'web') {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return false;
  } else {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  }
};

export const playNotificationSound = () => {
  if (Platform.OS === 'web') {
    // Create audio context for web
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime + 0.2);
      
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.3);
    } catch (error) {
      console.log('Audio not supported');
    }
  }
};

export const scheduleTaskReminder = async (taskTitle: string, delayMinutes: number = 60) => {
  if (Platform.OS === 'web') {
    if ('Notification' in window && Notification.permission === 'granted') {
      setTimeout(() => {
        playNotificationSound();
        new Notification('Rappel de tâche - TODODAY', {
          body: `N'oubliez pas de terminer: ${taskTitle}`,
          icon: '/assets/images/icon-192.png',
          badge: '/assets/images/icon-72.png',
          tag: 'task-reminder',
          requireInteraction: true,
        });
      }, delayMinutes * 60 * 1000);
    }
  } else {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Rappel de tâche - TODODAY',
        body: `N'oubliez pas de terminer: ${taskTitle}`,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger: {
        seconds: delayMinutes * 60,
      },
    });
  }
};

export const scheduleAppointmentReminders = async (appointmentTitle: string, appointmentTime: string) => {
  const [hours, minutes] = appointmentTime.split(':').map(Number);
  const appointmentDate = new Date();
  appointmentDate.setHours(hours, minutes, 0, 0);
  
  const now = new Date();
  const timeDiff = appointmentDate.getTime() - now.getTime();
  
  if (timeDiff <= 0) return;
  
  const reminderTimes = [30, 20, 10, 5, 3]; // minutes before
  
  for (const reminderMinutes of reminderTimes) {
    const reminderTime = timeDiff - (reminderMinutes * 60 * 1000);
    
    if (reminderTime > 0) {
      if (Platform.OS === 'web') {
        if ('Notification' in window && Notification.permission === 'granted') {
          setTimeout(() => {
            playNotificationSound();
            new Notification(`Rappel RDV - ${reminderMinutes}min - TODODAY`, {
              body: `Rendez-vous dans ${reminderMinutes} minutes: ${appointmentTitle}`,
              icon: '/assets/images/icon-192.png',
              badge: '/assets/images/icon-72.png',
              tag: `appointment-${reminderMinutes}`,
              requireInteraction: true,
            });
          }, reminderTime);
        }
      } else {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Rappel RDV - ${reminderMinutes}min - TODODAY`,
            body: `Rendez-vous dans ${reminderMinutes} minutes: ${appointmentTitle}`,
            sound: true,
            priority: Notifications.AndroidNotificationPriority.HIGH,
          },
          trigger: {
            seconds: Math.floor(reminderTime / 1000),
          },
        });
      }
    }
  }
};

export const setupNotificationHandler = () => {
  if (Platform.OS !== 'web') {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  }
};

export const sendTestNotification = () => {
  if (Platform.OS === 'web') {
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        playNotificationSound();
        new Notification('Test TODODAY', {
          body: 'Les notifications fonctionnent correctement ! 🎉',
          icon: '/assets/images/icon-192.png',
          badge: '/assets/images/icon-72.png',
          tag: 'test-notification',
        });
      } else {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            playNotificationSound();
            new Notification('Test TODODAY', {
              body: 'Les notifications sont maintenant activées ! 🎉',
              icon: '/assets/images/icon-192.png',
              badge: '/assets/images/icon-72.png',
              tag: 'test-notification',
            });
          }
        });
      }
    }
  } else {
    Notifications.scheduleNotificationAsync({
      content: {
        title: 'Test TODODAY',
        body: 'Les notifications fonctionnent correctement ! 🎉',
        sound: true,
      },
      trigger: null,
    });
  }
};