import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution, StudioLogo } from '@/components/brand-mark';
import { MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { useTheme } from '@/hooks/use-theme';

type ConsoleTab = 'approvals' | 'uploads' | 'users' | 'audit';

export default function StudioConsoleScreen() {
  const { colors, fonts } = useTheme();
  const {
    events,
    photos,
    participants,
    auditLogs,
    uploadQueue,
    pendingCount,
    autoApproveStaff,
    enforceUploadLimits,
    wifiOnlyUploads,
    queuePaused,
    demoRole,
    approvePhoto,
    batchApprovePhotos,
    rejectPhoto,
    updateUserQuota,
    setAutoApproveStaff,
    setEnforceUploadLimits,
    setWifiOnlyUploads,
    setQueuePaused,
    simulateQueueTick,
  } = useStudio();

  const [tab, setTab] = useState<ConsoleTab>('approvals');
  const pendingPhotos = photos.filter((p) => p.moderationStatus === 'pending');

  if (demoRole === 'client') {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]}>
        <View style={styles.lockedWrap}>
          <Ionicons name="lock-closed-outline" size={40} color={colors.primary} />
          <Text style={[styles.lockedTitle, { color: colors.ink, fontFamily: fonts.display }]}>
            Studio Console Locked
          </Text>
          <Text style={[styles.lockedSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
            Switch to Owner or Staff role in Profile → Demo Role to manage approvals, quotas, and
            uploads.
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingHorizontal: 24 }]}>
            <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold }]}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.canvas }]} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={colors.ink} />
            </Pressable>
            <StudioLogo size={34} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.ink, fontFamily: fonts.display }]}>
                Studio Console
              </Text>
              <Text style={[styles.sub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                {demoRole === 'owner' ? 'Owner Admin · Dhaval Kakadiya' : 'Studio Staff'}
              </Text>
            </View>
          </View>

          {/* Live KPI Row */}
          <View style={styles.kpiRow}>
            <KpiCard label="EVENTS" value={`${events.length}`} />
            <KpiCard label="PENDING" value={`${pendingCount}`} accent />
            <KpiCard label="APPROVED" value={`${photos.filter((p) => p.moderationStatus === 'approved').length}`} />
          </View>

          {/* Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
            {[
              { id: 'approvals' as const, label: `Approvals (${pendingCount})` },
              { id: 'uploads' as const, label: 'Live Upload' },
              { id: 'users' as const, label: 'Users & Quotas' },
              { id: 'audit' as const, label: 'Audit Log' },
            ].map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setTab(item.id)}
                  style={[
                    styles.tabChip,
                    {
                      backgroundColor: active ? colors.ink : colors.surface,
                      borderColor: active ? colors.ink : colors.border,
                    },
                  ]}>
                  <Text style={[styles.tabChipText, { color: active ? colors.canvas : colors.ink, fontFamily: fonts.bodySemiBold }]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* TAB 1: UPLOAD APPROVALS */}
          {tab === 'approvals' && (
            <View style={styles.section}>
              {pendingPhotos.length > 0 && (
                <Pressable
                  onPress={() => {
                    batchApprovePhotos(pendingPhotos.map((p) => p.id));
                    Alert.alert('Approved', 'All quarantined uploads are now live in their galleries.');
                  }}
                  style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
                  <Ionicons name="checkmark-done-outline" size={18} color="#FFFFFF" />
                  <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold }]}>
                    Approve All ({pendingPhotos.length})
                  </Text>
                </Pressable>
              )}

              {pendingPhotos.length === 0 ? (
                <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Ionicons name="checkmark-circle-outline" size={28} color={colors.success} />
                  <Text style={[styles.emptyTitle, { color: colors.ink, fontFamily: fonts.display }]}>
                    Queue is clear
                  </Text>
                  <Text style={[styles.emptySub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                    No guest uploads waiting for moderation.
                  </Text>
                </View>
              ) : (
                pendingPhotos.map((photo) => (
                  <View key={photo.id} style={[styles.approvalCard, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Image source={{ uri: photo.url }} style={styles.approvalImg} contentFit="cover" />
                    <View style={styles.approvalBody}>
                      <Text style={[styles.approvalTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                        {photo.caption}
                      </Text>
                      <Text style={[styles.approvalMeta, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                        {photo.uploadedBy} · {photo.category} · {photo.sizeMb} MB
                      </Text>
                      <View style={styles.approvalActions}>
                        <Pressable
                          onPress={() => approvePhoto(photo.id)}
                          style={[styles.miniBtn, { backgroundColor: colors.successBg }]}>
                          <Text style={[styles.miniBtnText, { color: colors.success, fontFamily: fonts.bodySemiBold }]}>
                            Approve
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => rejectPhoto(photo.id, 'Blurry / duplicate')}
                          style={[styles.miniBtn, { backgroundColor: colors.dangerBg }]}>
                          <Text style={[styles.miniBtnText, { color: colors.danger, fontFamily: fonts.bodySemiBold }]}>
                            Reject
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {/* TAB 2: LIVE UPLOAD QUEUE (Stacked toggles — no truncation per Stitch quirk #5!) */}
          {tab === 'uploads' && (
            <View style={styles.section}>
              <View style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.toggleRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                      Auto-approve (Staff)
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                      Staff uploads skip quarantine
                    </Text>
                  </View>
                  <Switch
                    value={autoApproveStaff}
                    onValueChange={setAutoApproveStaff}
                    trackColor={{ false: colors.borderStrong, true: colors.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>

                <View style={[styles.divider, { backgroundColor: colors.border }]} />

                <View style={styles.toggleRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                      Wi-Fi Only
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                      Pause RAW sync on mobile data
                    </Text>
                  </View>
                  <Switch
                    value={wifiOnlyUploads}
                    onValueChange={setWifiOnlyUploads}
                    trackColor={{ false: colors.borderStrong, true: colors.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>

              <View style={styles.queueControls}>
                <Pressable
                  onPress={() => setQueuePaused(!queuePaused)}
                  style={[styles.outlineBtn, { borderColor: colors.borderStrong, backgroundColor: colors.surface }]}>
                  <Ionicons name={queuePaused ? 'play-outline' : 'pause-outline'} size={17} color={colors.ink} />
                  <Text style={[styles.outlineBtnText, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                    {queuePaused ? 'Resume Queue' : 'Pause Queue'}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={simulateQueueTick}
                  style={[styles.primaryBtn, { flex: 1, backgroundColor: colors.primary }]}>
                  <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold }]}>
                    Sync Step
                  </Text>
                </Pressable>
              </View>

              {uploadQueue.map((item) => (
                <View key={item.id} style={[styles.queueCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.queueTop}>
                    <Text style={[styles.queueName, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                      {item.fileName}
                    </Text>
                    <Text style={[styles.queuePct, { color: item.status === 'done' ? colors.success : colors.primary, fontFamily: fonts.bodySemiBold }]}>
                      {item.status === 'done' ? 'Synced' : `${item.progress}%`}
                    </Text>
                  </View>
                  <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                    {item.eventTitle} · {item.folder} · {item.sizeMb} MB
                  </Text>
                  <View style={[styles.progressTrack, { backgroundColor: colors.surfaceLow }]}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${item.progress}%`,
                          backgroundColor: item.status === 'done' ? colors.success : colors.primary,
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* TAB 3: USERS & QUOTAS */}
          {tab === 'users' && (
            <View style={styles.section}>
              <View style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={styles.toggleRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                      Enforce Upload Limits
                    </Text>
                    <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                      Counts personal guest uploads only — never studio originals.
                    </Text>
                  </View>
                  <Switch
                    value={enforceUploadLimits}
                    onValueChange={setEnforceUploadLimits}
                    trackColor={{ false: colors.borderStrong, true: colors.primary }}
                    thumbColor="#FFFFFF"
                  />
                </View>
              </View>

              {participants.map((u) => {
                const ratio = u.quotaMb ? Math.min(1, u.usedMb / u.quotaMb) : 0.1;
                const nearLimit = u.quotaMb ? ratio >= 0.8 : false;
                return (
                  <View key={u.id} style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.queueTop}>
                      <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                        {u.name}
                      </Text>
                      <Text style={[styles.quotaLabel, { color: nearLimit ? colors.warning : colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
                        {(u.usedMb / 1024).toFixed(1)} GB / {u.quotaMb ? `${Math.round(u.quotaMb / 1024)} GB` : 'Unlimited'}
                      </Text>
                    </View>
                    <View style={[styles.progressTrack, { backgroundColor: colors.surfaceLow }]}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Math.round(ratio * 100)}%`,
                            backgroundColor: nearLimit ? colors.warning : colors.primary,
                          },
                        ]}
                      />
                    </View>
                    {demoRole === 'owner' && (
                      <View style={styles.quotaActions}>
                        {[
                          { label: '2 GB', mb: 2048 },
                          { label: '5 GB', mb: 5120 },
                          { label: 'Unlimited', mb: null },
                        ].map((q) => (
                          <Pressable
                            key={q.label}
                            onPress={() => updateUserQuota(u.id, q.mb)}
                            style={[
                              styles.qChip,
                              {
                                backgroundColor: u.quotaMb === q.mb ? colors.primary : colors.surfaceLow,
                              },
                            ]}>
                            <Text
                              style={[
                                styles.qChipText,
                                {
                                  color: u.quotaMb === q.mb ? '#FFFFFF' : colors.ink,
                                  fontFamily: fonts.bodyMedium,
                                },
                              ]}>
                              {q.label}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}

          {/* TAB 4: AUDIT LOG */}
          {tab === 'audit' && (
            <View style={styles.section}>
              {auditLogs.map((log) => (
                <View key={log.id} style={[styles.queueCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={styles.queueTop}>
                    <Text style={[styles.logAction, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
                      {log.action.toUpperCase()}
                    </Text>
                    <Text style={[styles.logTime, { color: colors.inkMuted, fontFamily: fonts.body }]}>
                      {log.createdAt}
                    </Text>
                  </View>
                  <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodyMedium }]}>
                    {log.summary}
                  </Text>
                  <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                    By {log.actor}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.footer}>
            <BrandAttribution />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function KpiCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  const { colors, fonts } = useTheme();
  return (
    <View style={[styles.kpiCard, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.kpiVal, { color: accent ? colors.primary : colors.ink, fontFamily: fonts.display }]}>
        {value}
      </Text>
      <Text style={[styles.kpiLabel, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { alignItems: 'center', paddingBottom: 42 },
  inner: { width: '100%', maxWidth: MaxContentWidth, paddingHorizontal: 16, paddingTop: 8, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { width: 34, height: 36, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, letterSpacing: -0.3 },
  sub: { fontSize: 12 },
  kpiRow: { flexDirection: 'row', gap: 10 },
  kpiCard: { flex: 1, borderRadius: 14, borderWidth: 1, paddingVertical: 14, alignItems: 'center', gap: 2 },
  kpiVal: { fontSize: 28, letterSpacing: -0.5 },
  kpiLabel: { fontSize: 9.5, letterSpacing: 1.2 },
  tabsRow: { gap: 8 },
  tabChip: { paddingHorizontal: 15, paddingVertical: 9, borderRadius: 999, borderWidth: 1 },
  tabChipText: { fontSize: 12.5 },
  section: { gap: 12 },
  card: { borderRadius: 16, borderWidth: 1, padding: 15, gap: 10 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  divider: { height: StyleSheet.hairlineWidth },
  rowTitle: { fontSize: 14.5 },
  rowSub: { fontSize: 12, lineHeight: 17 },
  primaryBtn: { minHeight: 46, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14 },
  outlineBtn: { flex: 1, minHeight: 46, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  outlineBtnText: { fontSize: 13.5 },
  queueControls: { flexDirection: 'row', gap: 10 },
  approvalCard: { flexDirection: 'row', borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  approvalImg: { width: 92, height: 102, backgroundColor: '#EAE5DE' },
  approvalBody: { flex: 1, padding: 12, gap: 5 },
  approvalTitle: { fontSize: 14.5 },
  approvalMeta: { fontSize: 12 },
  approvalActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  miniBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 8 },
  miniBtnText: { fontSize: 12.5 },
  emptyCard: { borderRadius: 16, borderWidth: 1, padding: 26, alignItems: 'center', gap: 6 },
  emptyTitle: { fontSize: 21 },
  emptySub: { fontSize: 13, textAlign: 'center' },
  queueCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  queueTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  queueName: { fontSize: 14 },
  queuePct: { fontSize: 12.5 },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 4 },
  progressFill: { height: '100%', borderRadius: 3 },
  quotaLabel: { fontSize: 12.5 },
  quotaActions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  qChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  qChipText: { fontSize: 12 },
  logAction: { fontSize: 10.5, letterSpacing: 1 },
  logTime: { fontSize: 11.5 },
  lockedWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  lockedTitle: { fontSize: 26 },
  lockedSub: { fontSize: 14, textAlign: 'center', lineHeight: 21, marginBottom: 6 },
  footer: { paddingTop: 10 },
});
