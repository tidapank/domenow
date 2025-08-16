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

export const scheduleTaskReminder = async (taskTitle: string, delayMinutes: number = 60) => {
  if (Platform.OS === 'web') {
    // Web notification
    if ('Notification' in window && Notification.permission === 'granted') {
      setTimeout(() => {
        new Notification('Rappel de tâche', {
          body: `N'oubliez pas de terminer: ${taskTitle}`,
          icon: '/icon.png',
        });
      }, delayMinutes * 60*1000);
    }
  } else {
    // Mobile notification
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Rappel de tâche',
        body: `N'oubliez pas de terminer: ${taskTitle}`,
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
  
  // Only schedule if appointment is in the future
  if (timeDiff <= 0) return;
  
  const reminderTimes = [30, 20, 10, 5, 3]; // minutes before
  
  for (const reminderMinutes of reminderTimes) {
    const reminderTime = timeDiff - (reminderMinutes * 60 * 1000);
    
    if (reminderTime > 0) {
      if (Platform.OS === 'web') {
        if ('Notification' in window && Notification.permission === 'granted') {
          setTimeout(() => {
            new Notification(`Rappel RDV - ${reminderMinutes}min`, {
              body: `Rendez-vous dans ${reminderMinutes} minutes: ${appointmentTitle}`,
              icon: '/icon.png',
            });
          }, reminderTime);
        }
      } else {
        await Notifications.scheduleNotificationAsync({
          content: {
            title: `Rappel RDV - ${reminderMinutes}min`,
            body: `Rendez-vous dans ${reminderMinutes} minutes: ${appointmentTitle}`,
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