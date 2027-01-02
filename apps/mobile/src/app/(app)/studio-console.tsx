import { Ionicons } from '@expo/vector-icons';
import {
  formatIsoDateLabel,
  getLifecycleBadgeLabels,
  rejectPhotoSchema,
  summarizePhotosStorageWithFallback,
} from '@purusharth/shared';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrandAttribution, StudioLogo } from '@/components/brand-mark';
import { MaxContentWidth, Shadows } from '@/constants/theme';
import { useStudio } from '@/context/studio-context';
import { normalizeToFourRole } from '@/data/mock-data';
import { useTheme } from '@/hooks/use-theme';

type ConsoleTab = 'overview' | 'approvals' | 'events' | 'uploads' | 'users' | 'audit';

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
    batchRejectPhotos,
    runSimulatedExpiryPurge,
    updateUserQuota,
    createEvent,
    setAutoApproveStaff,
    setEnforceUploadLimits,
    setWifiOnlyUploads,
    setQueuePaused,
    simulateQueueTick,
  } = useStudio();

  const [tab, setTab] = useState<ConsoleTab>('overview');
  const [statusNotice, setStatusNotice] = useState('');
  const notifyStatus = (msg: string) => {
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(''), 3000);
  };
  const [modFilter, setModFilter] = useState<'pending' | 'approved' | 'rejected'>('pending');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [rejectTargetIds, setRejectTargetIds] = useState<string[] | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [eventSearch, setEventSearch] = useState('');
  const [eventVis, setEventVis] = useState<'all' | 'public' | 'private'>('all');
  const [userSearch, setUserSearch] = useState('');
  const [nearQuotaOnly, setNearQuotaOnly] = useState(false);
  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newCategory, setNewCategory] = useState('Wedding');
  const [newIsPublic, setNewIsPublic] = useState(false);
  const [newAllowGuestUploads, setNewAllowGuestUploads] = useState(true);
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [createEventError, setCreateEventError] = useState('');
  const [createEventSuccess, setCreateEventSuccess] = useState('');

  const handleCreateEvent = async () => {
    setCreateEventError('');
    setCreateEventSuccess('');
    setCreatingEvent(true);
    try {
      const result = await createEvent({
        title: newTitle,
        date: newDate,
        category: newCategory,
        isPublic: newIsPublic,
        allowGuestUploads: newAllowGuestUploads,
      });
      if (!result.ok || !result.event) {
        setCreateEventError(result.error ?? 'Unable to create event.');
        return;
      }
      setCreateEventSuccess(`Created "${result.event.title}" · Event Code ${result.event.code}`);
      setNewTitle('');
      setShowCreateEvent(false);
    } finally {
      setCreatingEvent(false);
    }
  };

  const actorRole = normalizeToFourRole(demoRole);
  const storageSummary = useMemo(
    () => summarizePhotosStorageWithFallback(photos),
    [photos]
  );

  const filteredEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    return events.filter((ev) => {
      const okVis = eventVis === 'all' || (eventVis === 'public' ? Boolean(ev.isPublic) : !ev.isPublic);
      const okQ = !q || ev.title.toLowerCase().includes(q) || ev.code.toLowerCase().includes(q);
      return okVis && okQ;
    });
  }, [events, eventSearch, eventVis]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return participants.filter((u) => {
      const near = u.quotaMb ? u.usedMb / u.quotaMb >= 0.8 : false;
      const okNear = !nearQuotaOnly || near;
      const okQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      return okNear && okQ;
    });
  }, [participants, userSearch, nearQuotaOnly]);

  const pendingPhotos = photos.filter((p) => p.moderationStatus === 'pending');
  const approvedPhotos = photos.filter((p) => p.moderationStatus === 'approved');
  const rejectedPhotos = photos.filter((p) => p.moderationStatus === 'rejected');
  const filteredModPhotos =
    modFilter === 'pending' ? pendingPhotos : modFilter === 'approved' ? approvedPhotos : rejectedPhotos;

  const toggleSelectMod = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleConfirmReject = () => {
    if (!rejectTargetIds || rejectTargetIds.length === 0) return;
    const parsed = rejectPhotoSchema.safeParse({ photoId: rejectTargetIds[0], reason: rejectReason });
    if (!parsed.success) {
      setRejectError(parsed.error.issues[0]?.message ?? 'Enter a brief rejection reason.');
      return;
    }
    if (rejectTargetIds.length === 1) {
      rejectPhoto(rejectTargetIds[0], parsed.data.reason);
    } else {
      batchRejectPhotos(rejectTargetIds, parsed.data.reason);
    }
    setRejectTargetIds(null);
    setRejectReason('');
    setRejectError('');
    setSelectedIds([]);
  };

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
            <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>Go Back</Text>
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
                {actorRole === 'Studio Admin' ? 'Studio Admin · Dhaval Kakadiya' : 'Studio Staff'}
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
              { id: 'overview' as const, label: 'Overview' },
              { id: 'approvals' as const, label: `Approvals (${pendingCount})` },
              { id: 'events' as const, label: `Events (${events.length})` },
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

          {/* TAB 0: OVERVIEW */}
          {tab === 'overview' && (
            <View style={styles.section}>
              <View style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.rowTitle, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
                  Personal Uploads (Quota Counted)
                </Text>
                <Text style={[styles.kpiVal, { color: colors.ink, fontFamily: fonts.display }]}>
                  {(storageSummary.personalUploadBytes / (1024 * 1024)).toFixed(1)} MB
                </Text>
                <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  {storageSummary.personalUploadCount} personal photo(s) · Quarantined: {(storageSummary.quarantinedBytes / (1024 * 1024)).toFixed(1)} MB
                </Text>
              </View>

              <View style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.rowTitle, { color: colors.success, fontFamily: fonts.bodySemiBold }]}>
                  Studio Delivery Storage (Excluded from Guest Quotas)
                </Text>
                <Text style={[styles.kpiVal, { color: colors.ink, fontFamily: fonts.display }]}>
                  {(storageSummary.studioDeliveryBytes / (1024 * 1024)).toFixed(1)} MB
                </Text>
                <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                  {storageSummary.studioDeliveryCount} studio-delivered photo(s)
                </Text>
              </View>
            </View>
          )}

          {/* TAB 1: UPLOAD APPROVALS */}
          {tab === 'approvals' && (
            <View style={styles.section}>
              <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                {(
                  [
                    { id: 'pending' as const, label: `Pending (${pendingPhotos.length})` },
                    { id: 'approved' as const, label: `Approved (${approvedPhotos.length})` },
                    { id: 'rejected' as const, label: `Rejected (${rejectedPhotos.length})` },
                  ] as const
                ).map((pill) => (
                  <Pressable
                    key={pill.id}
                    onPress={() => {
                      setModFilter(pill.id);
                      setSelectedIds([]);
                    }}
                    style={[
                      styles.tabChip,
                      {
                        backgroundColor: modFilter === pill.id ? colors.ink : colors.surface,
                        borderColor: modFilter === pill.id ? colors.ink : colors.border,
                      },
                    ]}>
                    <Text style={{ fontSize: 12, fontFamily: fonts.bodySemiBold, color: modFilter === pill.id ? colors.canvas : colors.ink }}>
                      {pill.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {statusNotice ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.successBg, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 }}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12.5, color: colors.success, flex: 1 }}>
                    {statusNotice}
                  </Text>
                </View>
              ) : null}

              {modFilter === 'pending' && pendingPhotos.length > 0 && (
                <View style={{ gap: 8 }}>
                  {selectedIds.length > 0 ? (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Pressable
                        onPress={() => {
                          batchApprovePhotos(selectedIds);
                          setSelectedIds([]);
                          notifyStatus('Selected uploads are now live.');
                        }}
                        style={[styles.primaryBtn, { flex: 1, backgroundColor: colors.success }]}>
                        <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
                          Approve ({selectedIds.length})
                        </Text>
                      </Pressable>
                      <Pressable
                        onPress={() => {
                          setRejectError('');
                          setRejectReason('');
                          setRejectTargetIds(selectedIds);
                        }}
                        style={[styles.primaryBtn, { flex: 1, backgroundColor: colors.danger }]}>
                        <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
                          Reject ({selectedIds.length})
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                  <Pressable
                    onPress={() => {
                      batchApprovePhotos(pendingPhotos.map((p) => p.id));
                      setSelectedIds([]);
                      notifyStatus('All quarantined uploads are now live in their galleries.');
                    }}
                    style={[styles.primaryBtn, { backgroundColor: colors.primary }]}>
                    <Ionicons name="checkmark-done-outline" size={18} color={colors.onPrimary} />
                    <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
                      Approve All ({pendingPhotos.length})
                    </Text>
                  </Pressable>
                </View>
              )}

              <Pressable
                onPress={() => {
                  const { purgedCount } = runSimulatedExpiryPurge();
                  Alert.alert(
                    'Simulated Expiry Purge',
                    purgedCount > 0
                      ? `${purgedCount} expired item(s) marked Purged.`
                      : '0 expired items eligible for purge.'
                  );
                }}
                style={[
                  styles.miniBtn,
                  { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignSelf: 'flex-start' },
                ]}>
                <Text style={[styles.miniBtnText, { color: colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
                  Run Simulated Expiry Purge
                </Text>
              </Pressable>

              {filteredModPhotos.length === 0 ? (
                <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Ionicons name="checkmark-circle-outline" size={28} color={colors.success} />
                  <Text style={[styles.emptyTitle, { color: colors.ink, fontFamily: fonts.display }]}>
                    {modFilter === 'pending' ? 'Queue is clear' : `No ${modFilter} submissions`}
                  </Text>
                  <Text style={[styles.emptySub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                    {modFilter === 'pending' ? 'No guest uploads waiting for moderation.' : 'Moderation updates appear here.'}
                  </Text>
                </View>
              ) : (
                filteredModPhotos.map((photo) => {
                  const isSelected = selectedIds.includes(photo.id);
                  return (
                    <Pressable
                      key={photo.id}
                      onPress={() => modFilter === 'pending' && toggleSelectMod(photo.id)}
                      style={[
                        styles.approvalCard,
                        Shadows.card,
                        { backgroundColor: colors.surface, borderColor: isSelected ? colors.primary : colors.border },
                      ]}>
                      <Image source={{ uri: photo.url }} style={[styles.approvalImg, { backgroundColor: colors.surfaceHigh }]} contentFit="cover" />
                      <View style={styles.approvalBody}>
                        <Text style={[styles.approvalTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                          {photo.caption}
                        </Text>
                        <Text style={[styles.approvalMeta, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                          {photo.uploadedBy} · {photo.category} · {photo.sizeMb} MB
                        </Text>
                        {(() => {
                          const badges = getLifecycleBadgeLabels({
                            originalLocation: photo.originalLocation,
                            storageKeyThumb: photo.storageKeyThumb,
                            aiStatus: photo.aiStatus,
                          });
                          if (badges.length === 0 && !photo.simulatedJobsCount) return null;
                          const suffix = photo.simulatedJobsCount
                            ? ` · Simulated jobs: ${photo.simulatedJobsCount}`
                            : '';
                          return (
                            <Text style={{ fontSize: 11, color: colors.inkMuted, fontFamily: fonts.body }}>
                              {badges.join(' · ')}{suffix}
                            </Text>
                          );
                        })()}
                        {photo.moderationStatus === 'rejected' && photo.rejectionReason ? (
                          <Text style={{ fontSize: 11.5, color: colors.danger, fontFamily: fonts.bodyMedium }}>
                            Reason: {photo.rejectionReason}
                          </Text>
                        ) : null}
                        {photo.purgeAfter && photo.originalLocation !== 'purged' ? (
                          <Text style={{ fontSize: 11, color: colors.inkMuted, fontFamily: fonts.body }}>
                            Purge scheduled: {formatIsoDateLabel(photo.purgeAfter)}
                          </Text>
                        ) : null}
                        {photo.moderationStatus === 'pending' ? (
                          <View style={styles.approvalActions}>
                            <Pressable
                              onPress={() => approvePhoto(photo.id)}
                              style={[styles.miniBtn, { backgroundColor: colors.successBg }]}>
                              <Text style={[styles.miniBtnText, { color: colors.success, fontFamily: fonts.bodySemiBold }]}>
                                Approve
                              </Text>
                            </Pressable>
                            <Pressable
                              onPress={() => {
                                setRejectError('');
                                setRejectReason('');
                                setRejectTargetIds([photo.id]);
                              }}
                              style={[styles.miniBtn, { backgroundColor: colors.dangerBg }]}>
                              <Text style={[styles.miniBtnText, { color: colors.danger, fontFamily: fonts.bodySemiBold }]}>
                                Reject
                              </Text>
                            </Pressable>
                          </View>
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })
              )}
            </View>
          )}

          {/* Rejection Reason Modal */}
          <Modal
            visible={Boolean(rejectTargetIds)}
            transparent
            animationType="slide"
            onRequestClose={() => setRejectTargetIds(null)}>
            <View style={{ flex: 1, backgroundColor: 'rgba(26,22,21,0.5)', justifyContent: 'flex-end' }}>
              <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.ink }}>
                    Reject {rejectTargetIds?.length ?? 0} Photo(s)
                  </Text>
                  <Pressable onPress={() => setRejectTargetIds(null)}>
                    <Ionicons name="close" size={22} color={colors.ink} />
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {['Blurry / out of focus', 'Duplicate frame', 'Low light / off-topic'].map((preset) => (
                    <Pressable
                      key={preset}
                      onPress={() => {
                        setRejectReason(preset);
                        setRejectError('');
                      }}
                      style={{ borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.canvas }}>
                      <Text style={{ fontSize: 11.5, fontFamily: fonts.bodyMedium, color: colors.ink }}>{preset}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  value={rejectReason}
                  onChangeText={(text) => {
                    setRejectReason(text);
                    if (rejectError) setRejectError('');
                  }}
                  placeholder="Enter rejection reason..."
                  placeholderTextColor={colors.inkMuted}
                  style={{
                    borderWidth: 1,
                    borderColor: colors.borderStrong,
                    borderRadius: 12,
                    padding: 12,
                    backgroundColor: colors.canvas,
                    color: colors.ink,
                    fontFamily: fonts.body,
                  }}
                />
                {rejectError ? (
                  <Text style={{ color: colors.danger, fontSize: 12, fontFamily: fonts.bodyMedium }}>{rejectError}</Text>
                ) : null}
                <Pressable
                  onPress={handleConfirmReject}
                  style={[styles.primaryBtn, { backgroundColor: colors.danger }]}>
                  <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>Confirm Reject</Text>
                </Pressable>
              </View>
            </View>
          </Modal>

          {/* TAB 1B: EVENTS MANAGEMENT */}
          {tab === 'events' && (
            <View style={styles.section}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                  Events ({events.length})
                </Text>
                <Pressable
                  onPress={() => {
                    setCreateEventError('');
                    setCreateEventSuccess('');
                    setShowCreateEvent((v) => !v);
                  }}
                  style={[styles.primaryBtn, { backgroundColor: colors.primary, paddingVertical: 8, paddingHorizontal: 14 }]}>
                  <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
                    {showCreateEvent ? 'Close Form' : 'Create Event'}
                  </Text>
                </Pressable>
              </View>

              {createEventSuccess ? (
                <View style={{ padding: 10, borderRadius: 10, backgroundColor: colors.surfaceLow, borderWidth: 1, borderColor: colors.border }}>
                  <Text style={{ fontSize: 12, color: colors.success, fontFamily: fonts.bodySemiBold }}>
                    {createEventSuccess}
                  </Text>
                </View>
              ) : null}

              {showCreateEvent ? (
                <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border, gap: 10 }]}>
                  <Text style={{ fontSize: 14, color: colors.ink, fontFamily: fonts.bodySemiBold }}>
                    New Event
                  </Text>
                  <TextInput
                    value={newTitle}
                    onChangeText={setNewTitle}
                    placeholder="Event title (e.g. Studio Test Wedding)"
                    placeholderTextColor={colors.inkMuted}
                    style={{
                      borderWidth: 1,
                      borderColor: colors.borderStrong,
                      borderRadius: 10,
                      paddingHorizontal: 12,
                      paddingVertical: 9,
                      backgroundColor: colors.canvas,
                      color: colors.ink,
                      fontFamily: fonts.body,
                    }}
                  />
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      value={newDate}
                      onChangeText={setNewDate}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor={colors.inkMuted}
                      style={{
                        flex: 1,
                        borderWidth: 1,
                        borderColor: colors.borderStrong,
                        borderRadius: 10,
                        paddingHorizontal: 12,
                        paddingVertical: 9,
                        backgroundColor: colors.canvas,
                        color: colors.ink,
                        fontFamily: fonts.body,
                      }}
                    />
                    <TextInput
                      value={newCategory}
                      onChangeText={setNewCategory}
                      placeholder="Category"
                      placeholderTextColor={colors.inkMuted}
                      style={{
                        flex: 1,
                        borderWidth: 1,
                        borderColor: colors.borderStrong,
                        borderRadius: 10,
                        paddingHorizontal: 12,
                        paddingVertical: 9,
                        backgroundColor: colors.canvas,
                        color: colors.ink,
                        fontFamily: fonts.body,
                      }}
                    />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 13, color: colors.ink, fontFamily: fonts.body }}>Public discovery</Text>
                    <Switch value={newIsPublic} onValueChange={setNewIsPublic} />
                  </View>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: 13, color: colors.ink, fontFamily: fonts.body }}>Allow Guest uploads</Text>
                    <Switch value={newAllowGuestUploads} onValueChange={setNewAllowGuestUploads} />
                  </View>
                  {createEventError ? (
                    <Text style={{ fontSize: 12, color: colors.danger, fontFamily: fonts.bodyMedium }}>
                      {createEventError}
                    </Text>
                  ) : null}
                  <Pressable
                    disabled={creatingEvent}
                    onPress={() => void handleCreateEvent()}
                    style={[styles.primaryBtn, { backgroundColor: colors.primary, opacity: creatingEvent ? 0.6 : 1 }]}>
                    <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
                      {creatingEvent ? 'Creating…' : 'Save Event'}
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <TextInput
                value={eventSearch}
                onChangeText={setEventSearch}
                placeholder="Search title or Event Code..."
                placeholderTextColor={colors.inkMuted}
                style={{
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  backgroundColor: colors.surface,
                  color: colors.ink,
                  fontFamily: fonts.body,
                }}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(['all', 'public', 'private'] as const).map((v) => (
                  <Pressable
                    key={v}
                    onPress={() => setEventVis(v)}
                    style={[
                      styles.tabChip,
                      {
                        backgroundColor: eventVis === v ? colors.ink : colors.surface,
                        borderColor: eventVis === v ? colors.ink : colors.border,
                      },
                    ]}>
                    <Text style={{ fontSize: 12, fontFamily: fonts.bodySemiBold, color: eventVis === v ? colors.canvas : colors.ink }}>
                      {v === 'all' ? 'All' : v === 'public' ? 'Public' : 'Private'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {filteredEvents.length === 0 ? (
                <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.emptyTitle, { color: colors.ink, fontFamily: fonts.display }]}>No matching events</Text>
                </View>
              ) : (
                filteredEvents.map((ev) => (
                  <Pressable
                    key={ev.id}
                    onPress={() => router.push(`/(app)/event/${ev.id}`)}
                    style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.queueTop}>
                      <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>{ev.title}</Text>
                      <Text style={{ fontSize: 11, fontFamily: fonts.bodySemiBold, color: ev.isPublic ? colors.primary : colors.inkSecondary }}>
                        {ev.isPublic ? 'Public' : 'Private'}
                      </Text>
                    </View>
                    <Text style={[styles.rowSub, { color: colors.inkSecondary, fontFamily: fonts.body }]}>
                      Code: {ev.code} · {ev.category} · {ev.photoCount} photos
                    </Text>
                  </Pressable>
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
                    thumbColor={colors.onPrimary}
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
                    thumbColor={colors.onPrimary}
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
                  <Text style={[styles.primaryBtnText, { fontFamily: fonts.bodySemiBold, color: colors.onPrimary }]}>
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
                    thumbColor={colors.onPrimary}
                  />
                </View>
              </View>

              <TextInput
                value={userSearch}
                onChangeText={setUserSearch}
                placeholder="Search user name or email..."
                placeholderTextColor={colors.inkMuted}
                style={{
                  borderWidth: 1,
                  borderColor: colors.borderStrong,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  backgroundColor: colors.surface,
                  color: colors.ink,
                  fontFamily: fonts.body,
                }}
              />
              <Pressable
                onPress={() => setNearQuotaOnly((prev) => !prev)}
                style={[
                  styles.tabChip,
                  {
                    alignSelf: 'flex-start',
                    backgroundColor: nearQuotaOnly ? colors.warningBg : colors.surface,
                    borderColor: nearQuotaOnly ? colors.warning : colors.border,
                  },
                ]}>
                <Text style={{ fontSize: 12, fontFamily: fonts.bodySemiBold, color: nearQuotaOnly ? colors.warning : colors.ink }}>
                  Near Quota (≥80%)
                </Text>
              </Pressable>

              {filteredUsers.length === 0 ? (
                <View style={[styles.emptyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={[styles.emptyTitle, { color: colors.ink, fontFamily: fonts.display }]}>No matching users</Text>
                </View>
              ) : (
              filteredUsers.map((u) => {
                const ratio = u.quotaMb ? Math.min(1, u.usedMb / u.quotaMb) : 0.1;
                const nearLimit = u.quotaMb ? ratio >= 0.8 : false;
                const roleLabel = normalizeToFourRole(u.role);
                return (
                  <View key={u.id} style={[styles.card, Shadows.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.queueTop}>
                      <Text style={[styles.rowTitle, { color: colors.ink, fontFamily: fonts.bodySemiBold }]}>
                        {u.name} ({roleLabel})
                      </Text>
                      <Text style={[styles.quotaLabel, { color: nearLimit ? colors.warning : colors.inkSecondary, fontFamily: fonts.bodySemiBold }]}>
                        {(u.usedMb / 1024).toFixed(1)} GB / {u.quotaMb ? `${Math.round(u.quotaMb / 1024)} GB` : 'Unlimited'}
                      </Text>
                    </View>
                    {nearLimit ? (
                      <Text style={{ fontSize: 11, fontFamily: fonts.bodySemiBold, color: colors.warning }}>
                        ≥80% quota warning
                      </Text>
                    ) : null}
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
                    {actorRole === 'Studio Admin' && (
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
                                  color: u.quotaMb === q.mb ? colors.onPrimary : colors.ink,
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
              })
              )}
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
  primaryBtnText: { fontSize: 14 },
  outlineBtn: { flex: 1, minHeight: 46, borderRadius: 12, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  outlineBtnText: { fontSize: 13.5 },
  queueControls: { flexDirection: 'row', gap: 10 },
  approvalCard: { flexDirection: 'row', borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  approvalImg: { width: 92, height: 102 },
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
