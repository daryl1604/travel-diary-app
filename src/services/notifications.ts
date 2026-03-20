import { Platform } from 'react-native';

export interface NotificationResult {
  scheduled: boolean;
  message?: string;
}

type NotificationsModule = {
  getPermissionsAsync: () => Promise<{ granted: boolean }>;
  requestPermissionsAsync: () => Promise<{ granted: boolean }>;
  scheduleNotificationAsync: (request: any) => Promise<string>;
  setNotificationHandler: (handler: {
    handleNotification: () => Promise<{
      shouldShowAlert: boolean;
      shouldShowBanner: boolean;
      shouldShowList: boolean;
      shouldPlaySound: boolean;
      shouldSetBadge: boolean;
    }>;
  }) => void;
  setNotificationChannelAsync?: (
    channelId: string,
    channel: {
      name: string;
      importance: number;
      sound?: string;
      vibrationPattern?: number[];
      lightColor?: string;
    }
  ) => Promise<unknown>;
  AndroidImportance?: {
    HIGH: number;
  };
};

let modulesPromise: Promise<NotificationsModule | null> | null = null;
let handlerConfigured = false;

async function getNotificationsModule(): Promise<NotificationsModule | null> {
  if (!modulesPromise) {
    modulesPromise = (async () => {
      try {
        const [permissionsModule, handlerModule, schedulerModule] = await Promise.all([
          import('expo-notifications/build/NotificationPermissions'),
          import('expo-notifications/build/NotificationsHandler'),
          import('expo-notifications/build/scheduleNotificationAsync'),
        ]);

        if (Platform.OS === 'android') {
          const [channelModule, channelTypesModule] = await Promise.all([
            import('expo-notifications/build/setNotificationChannelAsync.android'),
            import('expo-notifications/build/NotificationChannelManager.types'),
          ]);

          return {
            getPermissionsAsync: permissionsModule.getPermissionsAsync,
            requestPermissionsAsync: permissionsModule.requestPermissionsAsync,
            scheduleNotificationAsync: schedulerModule.default,
            setNotificationHandler: handlerModule.setNotificationHandler,
            setNotificationChannelAsync: channelModule.default,
            AndroidImportance: channelTypesModule.AndroidImportance,
          };
        }

        return {
          getPermissionsAsync: permissionsModule.getPermissionsAsync,
          requestPermissionsAsync: permissionsModule.requestPermissionsAsync,
          scheduleNotificationAsync: schedulerModule.default,
          setNotificationHandler: handlerModule.setNotificationHandler,
        };
      } catch (error) {
        console.error('Failed to load notifications module.', error);
        return null;
      }
    })();
  }

  return modulesPromise;
}

function configureNotificationHandler(module: NotificationsModule) {
  if (handlerConfigured) {
    return;
  }

  module.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  handlerConfigured = true;
}

export async function configureNotifications(): Promise<void> {
  const notificationsModule = await getNotificationsModule();

  if (!notificationsModule) {
    return;
  }

  configureNotificationHandler(notificationsModule);

  if (
    Platform.OS === 'android' &&
    notificationsModule.setNotificationChannelAsync &&
    notificationsModule.AndroidImportance
  ) {
    await notificationsModule.setNotificationChannelAsync('travel-entry', {
      name: 'Travel Entry Updates',
      importance: notificationsModule.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 180, 120, 180],
      lightColor: '#49c987',
    });
  }

  await requestNotificationPermission();
}

export async function requestNotificationPermission(): Promise<boolean> {
  const notificationsModule = await getNotificationsModule();

  if (!notificationsModule) {
    return false;
  }

  try {
    const currentPermission = await notificationsModule.getPermissionsAsync();

    if (currentPermission.granted) {
      return true;
    }

    const requestedPermission = await notificationsModule.requestPermissionsAsync();
    return requestedPermission.granted;
  } catch (error) {
    console.error('Failed to request notification permission.', error);
    return false;
  }
}

export async function sendEntrySavedNotification(
  address: string,
  description?: string
): Promise<NotificationResult> {
  const notificationsModule = await getNotificationsModule();

  if (!notificationsModule) {
    return {
      scheduled: false,
      message: 'Entry saved, but local notifications are unavailable on this device.',
    };
  }

  configureNotificationHandler(notificationsModule);

  const permissionGranted = await requestNotificationPermission();

  if (!permissionGranted) {
    return {
      scheduled: false,
      message: 'Entry saved, but notification permission was not granted.',
    };
  }

  const note = description?.trim();
  const shortAddress = address.length > 72 ? `${address.slice(0, 69)}...` : address;
  const body = note
    ? `${shortAddress}\n${note}`
    : `Saved location: ${shortAddress}`;

  try {
    await notificationsModule.scheduleNotificationAsync({
      content: {
        title: 'Travel entry saved',
        body,
        sound: 'default',
        priority: 'high',
      },
      trigger:
        Platform.OS === 'android'
          ? {
              type: 'timeInterval',
              seconds: 1,
              channelId: 'travel-entry',
            }
          : {
              type: 'timeInterval',
              seconds: 1,
            },
    });

    return {
      scheduled: true,
      message: 'Travel entry saved. A local notification was scheduled.',
    };
  } catch (error) {
    console.error('Failed to schedule local notification.', error);
    return {
      scheduled: false,
      message: 'Entry saved, but the local notification could not be shown.',
    };
  }
}

