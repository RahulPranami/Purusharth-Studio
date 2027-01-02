import { Redirect } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useSupabaseAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

export default function EntryRedirect() {
  const { isLoaded, isSignedIn } = useSupabaseAuth();
  const { colors } = useTheme();

  if (!isLoaded) {
    return (
      <View style={[styles.loader, { backgroundColor: colors.canvas }]}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    );
  }

  return <Redirect href={isSignedIn ? '/(app)/(tabs)' : '/(auth)/sign-in'} />;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
