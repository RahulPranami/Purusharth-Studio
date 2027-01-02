import { Ionicons } from '@expo/vector-icons';
import { BottomSheet } from '@expo/ui';
import { canManageParticipants, type Role } from '@purusharth/shared';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { normalizeToFourRole } from '@/data/mock-data';
import { useTheme } from '@/hooks/use-theme';

const CLIENT_ROLES: Role[] = ['Guest', 'Admin'];
const STUDIO_ROLES: Role[] = ['Guest', 'Admin', 'Studio Staff', 'Studio Admin'];

export default function ParticipantsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, fonts } = useTheme();
  const { events, participants, addParticipant, changeParticipantRole } = useStudio();

  const event = useMemo(() => events.find((e) => e.id === id) ?? events[0], [events, id]);
  const list = useMemo(
    () => participants.filter((p) => p.eventId === event.id),
    [participants, event.id]
  );

  const actorRole = normalizeToFourRole(event.accessLabel);
  const canManage = canManageParticipants(actorRole);
  const isStudioActor = actorRole === 'Studio Staff' || actorRole === 'Studio Admin';
  const assignableRoles = isStudioActor ? STUDIO_ROLES : CLIENT_ROLES;
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [newRole, setNewRole] = useState<Role>('Guest');
  const [formError, setFormError] = useState('');
  const [savingAdd, setSavingAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  const editing = participants.find((p) => p.id === editingId) ?? null;

  const handleAdd = async () => {
    if (savingAdd) return;
    if (!name.trim() || !email.trim()) {
      setFormError('Enter both name and email address.');
      return;
    }
    setFormError('');
    setSavingAdd(true);
    try {
      const inviteeName = name.trim();
      const res = await addParticipant(event.id, inviteeName, email, newRole);
      if (!res.ok) {
        setFormError(res.error ?? 'Could not send invitation.');
        return;
      }
      setName('');
      setEmail('');
      setAddOpen(false);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      setStatusMessage(`Invited ${inviteeName} as ${newRole}.`);
      setTimeout(() => setStatusMessage(''), 3200);
    } finally {
      setSavingAdd(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={colors.ink} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.display }]}>
                Participants
              </Text>
              <Text style={[styles.sub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                {event.title} · {list.length} guests
              </Text>
            </View>
            {canManage ? (
              <Pressable
                onPress={() => setAddOpen(true)}
                style={[styles.addBtn, { backgroundColor: colors.primary }]}>
                <Text style={[styles.addBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>+ Add</Text>
              </Pressable>
            ) : null}
          </View>

          {statusMessage ? (
            <View
              style={[
                styles.statusBanner,
                { backgroundColor: colors.successBg, borderColor: colors.success },
              ]}>
              <Ionicons name="checkmark-circle" size={16} color={colors.success} />
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.success, flex: 1 }}>
                {statusMessage}
              </Text>
            </View>
          ) : null}

          {list.length === 0 ? (
            <View
              style={[
                styles.row,
                { backgroundColor: colors.surface, borderColor: colors.border, justifyContent: 'center', paddingVertical: 28 },
              ]}>
              <Text style={[styles.email, { color: colors.inkSecondary, fontFamily: fonts.bodyMedium }]}>
                No participants added yet. Share Event Code {event.code}.
              </Text>
            </View>
          ) : (
          <View style={styles.list}>
            {list.map((person) => {
              const roleLabel = normalizeToFourRole(person.role);
              return (
              <Pressable
                key={person.id}
                onPress={() => {
                  if (!canManage) return;
                  if (!isStudioActor && (roleLabel === 'Studio Staff' || roleLabel === 'Studio Admin')) return;
                  setEditingId(person.id);
                }}
                style={[styles.row, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {person.avatarUrl ? (
                  <Image source={{ uri: person.avatarUrl }} style={[styles.avatar, { backgroundColor: colors.surfaceHigh }]} contentFit="cover" />
                ) : (
                  <View style={[styles.avatar, { backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }]}>
                    <Text style={{ fontFamily: fonts.bodySemiBold, color: colors.primary, fontSize: 15 }}>
                      {(person.name || 'G').slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.name, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                    {person.name}
                  </Text>
                  <Text style={[styles.email, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                    {person.email ? `${person.email} · ` : ''}{person.joinedDate === 'Today' ? 'Invited' : `Joined ${person.joinedDate}`}
                  </Text>
                </View>
                <View
                  style={[
                    styles.roleBadge,
                    {
                      backgroundColor:
                        roleLabel === 'Admin' || roleLabel === 'Studio Admin'
                          ? colors.primarySoft
                          : roleLabel === 'Studio Staff'
                            ? colors.successBg
                            : colors.surfaceLow,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.roleText,
                      {
                        color:
                          roleLabel === 'Admin' || roleLabel === 'Studio Admin'
                            ? colors.primary
                            : roleLabel === 'Studio Staff'
                              ? colors.success
                              : colors.inkSecondary,
                        fontFamily: fonts.bodySemiBold,
                      },
                    ]}>
                    {roleLabel}
                  </Text>
                </View>
              </Pressable>
              );
            })}
          </View>
          )}

        </View>
      </ScrollView>

      {/* Role Management Native BottomSheet (@expo/ui) */}
      <BottomSheet
        isPresented={Boolean(editing)}
        onDismiss={() => setEditingId(null)}
        containerColor={colors.surface}
        contentPadding={{ top: 12, bottom: 28, left: 22, right: 22 }}>
        <View style={styles.sheetContent}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.ink, fontFamily: fonts.display }]}>
              Manage Role
            </Text>
            <Pressable accessibilityLabel="Close" onPress={() => setEditingId(null)}>
              <Ionicons name="close" size={22} color={colors.ink} />
            </Pressable>
          </View>
          {editing && (
            <>
              <Text style={[styles.sheetSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                {editing.name} · Changes record in Audit Log
              </Text>
              {assignableRoles.map((r) => {
                const active = normalizeToFourRole(editing.role) === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => {
                      void changeParticipantRole(editing.id, r);
                      if (Platform.OS !== 'web') {
                        void Haptics.selectionAsync();
                      }
                      setEditingId(null);
                      setStatusMessage(`Updated ${editing.name} to ${r}.`);
                      setTimeout(() => setStatusMessage(''), 2800);
                    }}
                    style={[
                      styles.roleOption,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.canvas,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}>
                    <Text style={[styles.roleOptionText, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                      {r}
                    </Text>
                    {active && <Ionicons name="checkmark-circle" size={19} color={colors.primary} />}
                  </Pressable>
                );
              })}
            </>
          )}
        </View>
      </BottomSheet>

      {/* Add Guest Native BottomSheet (@expo/ui) */}
      <BottomSheet
        isPresented={addOpen}
        onDismiss={() => setAddOpen(false)}
        containerColor={colors.surface}
        contentPadding={{ top: 12, bottom: 28, left: 22, right: 22 }}>
        <View style={styles.sheetContent}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.ink, fontFamily: fonts.display }]}>
              Add Guest
            </Text>
            <Pressable accessibilityLabel="Close" onPress={() => setAddOpen(false)}>
              <Ionicons name="close" size={22} color={colors.ink} />
            </Pressable>
          </View>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Full name"
            placeholderTextColor={colors.placeholder}
            style={[styles.input, { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.canvas, fontFamily: fonts.body }]}
          />
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="guest@example.com"
            placeholderTextColor={colors.placeholder}
            autoCapitalize="none"
            keyboardType="email-address"
            style={[styles.input, { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.canvas, fontFamily: fonts.body }]}
          />
          <View style={styles.pickRow}>
            {assignableRoles.map((r) => (
              <Pressable
                key={r}
                onPress={() => setNewRole(r)}
                style={[
                  styles.pickChip,
                  { backgroundColor: newRole === r ? colors.primary : colors.surfaceLow },
                ]}>
                <Text
                  style={[
                    styles.pickText,
                    { color: newRole === r ? colors.onPrimary : colors.ink, fontFamily: fonts.bodyMedium },
                  ]}>
                  {r}
                </Text>
              </Pressable>
            ))}
          </View>
          {formError ? (
            <Text style={{ color: colors.danger, fontSize: 12, fontFamily: fonts.bodyMedium }}>
              {formError}
            </Text>
          ) : null}
          <Pressable
            disabled={savingAdd}
            onPress={() => void handleAdd()}
            style={[styles.saveBtn, { backgroundColor: colors.primary, opacity: savingAdd ? 0.6 : 1 }]}>
            <Text style={[styles.saveBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
              {savingAdd ? 'Sending Invite…' : 'Send Invite'}
            </Text>
          </Pressable>
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { alignItems: 'center', paddingBottom: 38 },
  inner: { width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: 16, paddingTop: 8, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, letterSpacing: -0.3 },
  sub: { fontSize: 12 },
  addBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  addBtnText: { fontSize: 13 },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  list: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1 },
  avatar: { width: 46, height: 46, borderRadius: 23 },
  name: { fontSize: 15 },
  email: { fontSize: 12.5 },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  roleText: { fontSize: 11 },
  footer: { paddingTop: 12 },
  sheetContent: { width: '100%', gap: 12 },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 24 },
  sheetSub: { fontSize: 13 },
  roleOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  roleOptionText: { fontSize: 15 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, fontSize: 14.5 },
  pickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pickChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  pickText: { fontSize: 12.5 },
  saveBtn: { minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  saveBtnText: { fontSize: 15 },
});
