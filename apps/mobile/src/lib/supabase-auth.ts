import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const CHUNK_SIZE = 1900; // safely below SecureStore's 2048-byte limit

async function getChunkedItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null;
  }
  const direct = await SecureStore.getItemAsync(key);
  if (direct !== null) return direct;

  const countRaw = await SecureStore.getItemAsync(`${key}.__chunks`);
  if (!countRaw) return null;
  const count = Number(countRaw);
  if (!Number.isFinite(count) || count <= 0) return null;

  const parts: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const part = await SecureStore.getItemAsync(`${key}.__chunk_${i}`);
    if (part === null) return null;
    parts.push(part);
  }
  return parts.join('');
}

async function removeChunkedItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.localStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
  const countRaw = await SecureStore.getItemAsync(`${key}.__chunks`);
  if (countRaw) {
    const count = Number(countRaw);
    if (Number.isFinite(count) && count > 0) {
      for (let i = 0; i < count; i += 1) {
        await SecureStore.deleteItemAsync(`${key}.__chunk_${i}`);
      }
    }
    await SecureStore.deleteItemAsync(`${key}.__chunks`);
  }
}

async function setChunkedItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.localStorage.setItem(key, value);
    return;
  }
  await removeChunkedItem(key);
  if (value.length <= CHUNK_SIZE) {
    await SecureStore.setItemAsync(key, value);
    return;
  }
  const count = Math.ceil(value.length / CHUNK_SIZE);
  for (let i = 0; i < count; i += 1) {
    await SecureStore.setItemAsync(`${key}.__chunk_${i}`, value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
  }
  await SecureStore.setItemAsync(`${key}.__chunks`, String(count));
}

export const secureStoreAdapter = {
  getItem: getChunkedItem,
  setItem: setChunkedItem,
  removeItem: removeChunkedItem,
};

let clientInstance: SupabaseClient | null = null;

export function getMobileSupabaseEnv(): { url: string; anonKey: string } | null {
  const url = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function getSupabaseAuthClient(): SupabaseClient | null {
  const env = getMobileSupabaseEnv();
  if (!env) return null;
  if (!clientInstance) {
    clientInstance = createClient(env.url, env.anonKey, {
      auth: {
        storage: secureStoreAdapter,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
  }
  return clientInstance;
}
