import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useSupabaseAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export default function AppLayout() {
  const { isLoaded, isSignedIn } = useSupabaseAuth();
  const { colors } = useTheme();

  if (!isLoaded) {
    return (
      <View style={[styles.loader, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  if (!isSignedIn) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="event/[id]" />
      <Stack.Screen name="event/[id]/face-match" />
      <Stack.Screen name="event/[id]/invite" />
      <Stack.Screen name="event/[id]/settings" />
      <Stack.Screen name="event/[id]/participants" />
      <Stack.Screen name="studio-console" />
      <Stack.Screen name="notifications" />
      <Stack.Screen name="family-faces" />
      <Stack.Screen
        name="join-event"
        options={{
          presentation: 'transparentModal',
          animation: 'fade',
        }}
      />
      <Stack.Screen
        name="photo/[id]"
        options={{
          animation: 'fade',
          contentStyle: { backgroundColor: colors.lightboxBg },
        }}
      />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
