import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useSupabaseAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export default function SSOCallbackScreen() {
  const { isLoaded, isSignedIn } = useSupabaseAuth();
  const { colors } = useTheme();

  if (!isLoaded) {
    return (
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  return <Redirect href={isSignedIn ? '/(app)/(tabs)' : '/(auth)/sign-in'} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
