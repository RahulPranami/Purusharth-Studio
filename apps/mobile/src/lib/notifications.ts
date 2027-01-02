import Constants from 'expo-constants';
import * as Device from 'expo-device';
import {
  AndroidImportance,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  getExpoPushTokenAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  if (Platform.OS === 'android') {
    await setNotificationChannelAsync('purusharth-alerts', {
      name: 'Purusharth Studio Alerts',
      importance: AndroidImportance.HIGH,
      enableVibrate: true,
    });
  }

  if (!Device.isDevice) return null;

  const { status: existingStatus } = await getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') return null;

  try {
    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    const token = await getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    return token.data;
  } catch {
    return null;
  }
}

export async function sendLocalNotification(title: string, body: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const { status } = await getPermissionsAsync();
    if (status !== 'granted') {
      const req = await requestPermissionsAsync();
      if (req.status !== 'granted') return;
    }
    if (Platform.OS === 'android') {
      await setNotificationChannelAsync('purusharth-alerts', {
        name: 'Purusharth Studio Alerts',
        importance: AndroidImportance.HIGH,
        enableVibrate: true,
      });
    }
    await scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger: null,
    });
  } catch (err) {
    console.warn('[sendLocalNotification]', err);
  }
}
