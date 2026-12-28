import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution } from '@/components/brand-mark';
import { MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { EventAccessRole } from '@/data/mock-data';
import { useTheme } from '@/hooks/use-theme';

const ROLES: EventAccessRole[] = ['Guest Access', 'Full Access', 'Event Admin'];

export default function ParticipantsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, fonts } = useTheme();
  const { events, participants, addParticipant, changeParticipantRole } = useStudio();

  const event = useMemo(() => events.find((e) => e.id === id) ?? events[0], [events, id]);
  const list = useMemo(
    () => participants.filter((p) => p.eventId === event.id),
    [participants, event.id]
  );

  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [newRole, setNewRole] = useState<EventAccessRole>('Guest Access');
  const [editingId, setEditingId] = useState<string | null>(null);

  const editing = participants.find((p) => p.id === editingId) ?? null;

  const handleAdd = () => {
    if (!name.trim() || !email.trim()) {
      Alert.alert('Missing Details', 'Enter both name and email address.');
      return;
    }
    addParticipant(event.id, name, email, newRole);
    setName('');
    setEmail('');
    setAddOpen(false);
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
            <Pressable
              onPress={() => setAddOpen(true)}
              style={[styles.addBtn, { backgroundColor: colors.primary }]}>
              <Text style={[styles.addBtnText, { fontFamily: fonts.bodySemiBold }]}>+ Guest</Text>
            </Pressable>
          </View>

          <View style={styles.list}>
            {list.map((person) => (
              <Pressable
                key={person.id}
                onPress={() => setEditingId(person.id)}
                style={[styles.row, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Image source={{ uri: person.avatarUrl }} style={styles.avatar} contentFit="cover" />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.name, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                    {person.name}
                  </Text>
                  <Text style={[styles.email, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                    {person.email}
                  </Text>
                </View>
                <View
                  style={[
                    styles.roleBadge,
                    {
                      backgroundColor:
                        person.role === 'Event Admin'
                          ? colors.primarySoft
                          : person.role === 'Full Access'
                            ? colors.successBg
                            : colors.surfaceLow,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.roleText,
                      {
                        color:
                          person.role === 'Event Admin'
                            ? colors.primary
                            : person.role === 'Full Access'
                              ? colors.success
                              : colors.inkSecondary,
                        fontFamily: fonts.bodySemiBold,
                      },
                    ]}>
                    {person.role}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>

          <View style={styles.footer}>
            <BrandAttribution />
          </View>
        </View>
      </ScrollView>

      {/* Role Management Sheet */}
      <Modal visible={Boolean(editing)} transparent animationType="slide" onRequestClose={() => setEditingId(null)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.ink, fontFamily: fonts.display }]}>
                Manage Role
              </Text>
              <Pressable onPress={() => setEditingId(null)}>
                <Ionicons name="close" size={22} color={colors.ink} />
              </Pressable>
            </View>
            {editing && (
              <>
                <Text style={[styles.sheetSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  {editing.name} · Changes record in Audit Log
                </Text>
                {ROLES.map((r) => {
                  const active = editing.role === r;
                  return (
                    <Pressable
                      key={r}
                      onPress={() => {
                        changeParticipantRole(editing.id, r);
                        setEditingId(null);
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
        </View>
      </Modal>

      {/* Add Guest Modal */}
      <Modal visible={addOpen} transparent animationType="slide" onRequestClose={() => setAddOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.ink, fontFamily: fonts.display }]}>
                Add Guest
              </Text>
              <Pressable onPress={() => setAddOpen(false)}>
                <Ionicons name="close" size={22} color={colors.ink} />
              </Pressable>
            </View>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Full name"
              placeholderTextColor={colors.inkMuted}
              style={[styles.input, { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.canvas, fontFamily: fonts.body }]}
            />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="guest@example.com"
              placeholderTextColor={colors.inkMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={[styles.input, { color: colors.ink, borderColor: colors.borderStrong, backgroundColor: colors.canvas, fontFamily: fonts.body }]}
            />
            <View style={styles.pickRow}>
              {ROLES.map((r) => (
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
                      { color: newRole === r ? '#FFFFFF' : colors.ink, fontFamily: fonts.bodyMedium },
                    ]}>
                    {r.replace(' Access', '')}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={handleAdd} style={[styles.saveBtn, { backgroundColor: colors.primary }]}>
              <Text style={[styles.saveBtnText, { fontFamily: fonts.bodySemiBold }]}>Add to Event</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  addBtnText: { color: '#FFFFFF', fontSize: 13 },
  list: { gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1 },
  avatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: '#EAE5DE' },
  name: { fontSize: 15 },
  email: { fontSize: 12.5 },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  roleText: { fontSize: 11 },
  footer: { paddingTop: 12 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(26, 22, 21, 0.5)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, gap: 12 },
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
  pickRow: { flexDirection: 'row', gap: 8 },
  pickChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  pickText: { fontSize: 12.5 },
  saveBtn: { minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  saveBtnText: { color: '#FFFFFF', fontSize: 15 },
});
