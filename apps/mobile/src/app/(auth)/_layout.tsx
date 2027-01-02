import { Redirect, Stack } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useSupabaseAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export default function AuthLayout() {
  const { isLoaded, isSignedIn } = useSupabaseAuth();
  const { colors } = useTheme();

  if (!isLoaded) {
    return (
      <View style={[styles.loader, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  if (isSignedIn) {
    return <Redirect href="/(app)/(tabs)" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
