import type { OriginalLocation, RawDbPhotoRow, Role } from '@purusharth/shared';

export type DemoRole = 'owner' | 'staff' | 'client';
export type EventAccessRole = Role | 'Guest Access' | 'Full Access' | 'Event Admin';
export type ModerationStatus = 'approved' | 'pending' | 'rejected';

export function normalizeToFourRole(role: DemoRole | EventAccessRole): Role {
  if (role === 'owner' || role === 'Studio Admin') return 'Studio Admin';
  if (role === 'staff' || role === 'Studio Staff') return 'Studio Staff';
  if (role === 'Admin' || role === 'Event Admin') return 'Admin';
  return 'Guest';
}

export type EventPhoto = {
  id: string;
  eventId: string;
  url: string;
  thumbUrl?: string;
  mimeType?: string;
  caption: string;
  category: string;
  dateGroup: string;
  matchedFace?: boolean;
  albumPick?: boolean;
  moderationStatus: ModerationStatus;
  rejectionReason?: string;
  uploadedBy: string;
  countsTowardUserQuota: boolean;
  sizeBytes?: number;
  sizeMb: number;
  originalLocation?: OriginalLocation;
  storageKeyThumb?: string | null;
  aiStatus?: RawDbPhotoRow['ai_status'];
  simulatedJobsCount?: number;
  purgeAfter?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
};

export type StudioEvent = {
  id: string;
  code: string;
  title: string;
  date: string;
  eventDateIso?: string;
  category: string;
  photoCount: number;
  accessLabel: EventAccessRole;
  newPhotosCount?: number;
  lastUpdated: string;
  coverUrl: string;
  coverPhotoId?: string | null;
  avatarUrl: string;
  matchedCount: number;
  allowGuestUploads: boolean;
  tags?: string[];
  destination: 'Cloud R2' | 'Studio NAS Sync' | 'Both';
  nasStatus: 'Online' | 'Syncing' | 'Idle';
  isPublic?: boolean;
};

export type CategoryHighlight = {
  id: string;
  label: string;
  imageUrl: string;
};

export type NotificationItem = {
  id: string;
  eventId: string;
  eventTitle: string;
  title: string;
  timeAgo: string;
  section: 'RECENT' | 'EARLIER';
  unread: boolean;
  avatarUrl: string;
  badgeType?: 'ai' | 'upload';
};

export type FamilyFace = {
  id: string;
  name: string;
  relation: 'PRIMARY' | 'PARENT' | 'SPOUSE' | 'FAMILY';
  matchedPhotos: number;
  subtitle: string;
  avatarUrl: string;
  autoMatch: boolean;
};

export type EventParticipant = {
  id: string;
  eventId: string;
  name: string;
  email: string;
  role: EventAccessRole;
  avatarUrl: string;
  joinedDate: string;
  photosUploaded: number;
  usedMb: number;
  quotaMb: number | null; // null = Unlimited
};

export type AuditLogEntry = {
  id: string;
  actor: string;
  action: 'approve' | 'reject' | 'role_change' | 'quota_change' | 'delete' | 'event_update' | 'upload' | 'face_match_report';
  targetType: 'photo' | 'participant' | 'event' | 'user' | 'policy';
  targetId: string;
  summary: string;
  createdAt: string;
};

export type UploadQueueItem = {
  id: string;
  fileName: string;
  eventId: string;
  eventTitle: string;
  folder: string;
  sizeMb: number;
  progress: number;
  status: 'uploading' | 'queued' | 'done';
};

export const ONBOARDING_HERO_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDIBvflpJIfFoxDfyZaNGdmnt6GG-qpLVNqP-b1wYNKvPcJvDuDrmb732mmMclns_ZG4KvCdKwmHj7r554C_XaheMVOYrnqoVENXju1mF2esjrwa3hrQomYr2B58VxmHQG940IV9IqkXxYJUKsdScVIiepF6KY3Uen1l6Uo_n9YybRhFRQ9UF5FvoGHtIdq-4Y5m1cqLD6izuQYLyFH-7Ku8NLhGNChItNRKRZ8lKHXk-xOE9igjyfYrhKl9vtbXg';

export const CATEGORY_HIGHLIGHTS: CategoryHighlight[] = [
  {
    id: 'Wedding',
    label: 'Wedding',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAiM3RG5OGFHbum6Gaw7-4foGfi0-Ubi-ZOkSg8t7LXaRrTEQ4FwrSMpzI6rpvb2gKMPRqDwLdYvKQRwK8hHtJ_S60QkBmEIHgiP6JMFaDGnRkpBXtR3n-8q1NFy4ggz43L7lyz7EpG9JKkl4d7d7LQrJAl_mT4axD0_RRysh81gAB8HvvHJPGs1ahEeM9GaG4NghKovVawZJUQMgejBxjj5Z2a_JN4Leg-56kLaADiIIWEj_TorR1bbOIAJ9a3LQ',
  },
  {
    id: 'Engagement',
    label: 'Engagement',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAszQy_dCoU2OftoHl9wCEwLBoZTbnfRk4WcSbwXOge5aojlIdHahFvNFIXTux5wwK9J8APPXwqRIYTt8iRrw01s4Rx0CYAIeRvOKqp4hdMaZAEC-f3Gx7S1IDu7E5ixSwEiCEnGYUf-78I2Tzip_toxMG5qPCKcCKkO_9LAn2_JpNg2FrEbnXPKt4Kz7dHVcBiiRLkhaQBMnld2qyT0eGn-qpSWacJLPW8pEKlVP-BfgsX46Q0xCLnJ-ySZgNm5w',
  },
  {
    id: 'Brides',
    label: 'Brides',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAQe6Tr3ziWXj6lbB5pELGQmi0EYoi2Rg-yuaYQJDD03EPIwzPZfmnafh4suwbl2yRKKe_fQFwt8zLpJWvbHLrNaanlxkqSXYSzwWqEI_XB7jXfpyEyOkZe4AhYRbSY3cDXF7U7YKJ68JaLaSZe6Wayv6JCuVftbYHLtqAnh_9xHGG3iNLvaLjPDWoong3TXcJvLhd-DDF4i1eBhMQ81SZWXplQFpDoXmqb6KnIB1VPKUhDtSuZQUTMiZTjZVVbaw',
  },
  {
    id: 'Kanku Pagla',
    label: 'Kanku Pagla',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuB_j8dvF9fuW7csEaeM-I5Gv9MDwZmqhc8twZE2JGXTa7ZAf8A6AK088RPrTv7EnjuXa7BoeGzQr9whf2VE5pzh1gH2uyMoWWSFNAKsIw7Cz-aB_TRJBbGg3UKevHfezN7WYa4-KgnoB6ebsdwCQjPEqBSOuQ5ezXmkA0uEfTcHdzRqySg-XhR6QWU0yOg4kuq9wDFUhqpdssOdIjqcjP7O6wjZT0QgmHQdTrDo7YPl8aUDlsBeAP_87wS15VyOaw',
  },
  {
    id: 'Baby Shower',
    label: 'Baby Shower',
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDNEqWwtE70KUjMvSWKt2eQBwCQK6tlRHT3hLgnCf6uY_ABqCkmbsc56GY03G-qwSwfyOErw0u8ZHGhOV6fKB68DjX9oFW74bdpHYnzXC9o6v8jR7Rw4FPC11p_Jn_TrGUjpCJvLw9eAIlAvXNs9R_cCwbpS60FeNrbOeOhoh_hKHrim9sn4MiLlkufG_l5RV1QvEyJvLM9VgyUXj97PYgiZeaVKYNL1wNopf_tyeA3mRkQry5JIUGjR4ODLZP-Mg',
  },
];

export const INITIAL_EVENTS: StudioEvent[] = [
  {
    id: 'vidhi-raj',
    code: 'OXSUB0',
    title: 'Vidhi & Raj',
    date: '10 Dec 2025',
    category: 'Wedding',
    photoCount: 108,
    accessLabel: 'Guest Access',
    newPhotosCount: 74,
    lastUpdated: 'Last updated 12 Dec',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBz-C2kYKaViwKgnd21DARq9ga7Cdb8O4ryH5s28WWAt7gyTPJZNytB881DeJqd5rqA1KhFmGtZyoIh2IGqNL6m_XdY2OB9C2g9PGG6N5AM_swju3_gFE2RLdmd4ZdFecRzhhDi8VvFEpcgC7Y3066xs9eP92wSb4py5vFpb2-c6P71M6jusU5LLGMaWfQqIxUQYb48zDRYT9zar4RxCYarSfTtfHGqm6hQ0-bhRJlouoQ_bNtQXppcjcw8ChKldg',
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDaKkm11oayndvdOzXbDOJIjDG2pXrBftA_1SazOvY0wRoyOZSvX0hDwnbpWpxIuNlzL4L66t9_5H8UdCJTLtxDjQBdGQ5IqV_XF4i6Ng_3HfCwnEolMufeV8nCai39-4qN8uth1JsJ-poK7_JEVXD-LrvcCmL3WvLWFHAKxmsC62LKWOT39LT_CaVXf50-JJfzv6c2UZjMBdaF4QrE3j0R6Q7Sq1d62-hbAaNDtQV_baN0VNpl78nlUeAzWMrxgA',
    matchedCount: 12,
    allowGuestUploads: true,
    destination: 'Both',
    nasStatus: 'Online',
    isPublic: false,
  },
  {
    id: 'parth-prashansha',
    code: 'PRTH25',
    title: 'Parth & Prashansha',
    date: '22 Nov 2025',
    category: 'Engagement',
    photoCount: 240,
    accessLabel: 'Full Access',
    lastUpdated: 'Last updated 24 Nov',
    coverUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDM4dhx9uF5cruFb1FIzoaEKT-x-4LU8Ws6vYUcNDbehtSdE4GX8G4OBR_0NSimS3JGE9bO4eet4_W-2Fs8MyX8Mx-20wk1iuyYoJfDIDqTJsz8ZIv-gpK_gXkXWbwxQ0oPnClVKnwDS_YHWzqKkF8zLgQUyICkZTCRvnDAzUhMp9i3pnFp9heQBn0R_jz7uwAXTBYUhu9lyXFrQ67QnpTTpd0CLbIqhcH5SS1-QlV4D7joeQ_s4uT-N0k3KKDoZw',
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDM4dhx9uF5cruFb1FIzoaEKT-x-4LU8Ws6vYUcNDbehtSdE4GX8G4OBR_0NSimS3JGE9bO4eet4_W-2Fs8MyX8Mx-20wk1iuyYoJfDIDqTJsz8ZIv-gpK_gXkXWbwxQ0oPnClVKnwDS_YHWzqKkF8zLgQUyICkZTCRvnDAzUhMp9i3pnFp9heQBn0R_jz7uwAXTBYUhu9lyXFrQ67QnpTTpd0CLbIqhcH5SS1-QlV4D7joeQ_s4uT-N0k3KKDoZw',
    matchedCount: 8,
    allowGuestUploads: true,
    destination: 'Cloud R2',
    nasStatus: 'Idle',
    isPublic: true,
  },
];

export const JOINABLE_EVENT: StudioEvent = {
  id: 'patel-kanku-pagla',
  code: 'KANKU9',
  title: 'Kanku Pagla — Patel Family',
  date: '02 Dec 2025',
  category: 'Kanku Pagla',
  photoCount: 64,
  accessLabel: 'Guest Access',
  newPhotosCount: 18,
  lastUpdated: 'Last updated 05 Dec',
  coverUrl:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuB_j8dvF9fuW7csEaeM-I5Gv9MDwZmqhc8twZE2JGXTa7ZAf8A6AK088RPrTv7EnjuXa7BoeGzQr9whf2VE5pzh1gH2uyMoWWSFNAKsIw7Cz-aB_TRJBbGg3UKevHfezN7WYa4-KgnoB6ebsdwCQjPEqBSOuQ5ezXmkA0uEfTcHdzRqySg-XhR6QWU0yOg4kuq9wDFUhqpdssOdIjqcjP7O6wjZT0QgmHQdTrDo7YPl8aUDlsBeAP_87wS15VyOaw',
  avatarUrl:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuB_j8dvF9fuW7csEaeM-I5Gv9MDwZmqhc8twZE2JGXTa7ZAf8A6AK088RPrTv7EnjuXa7BoeGzQr9whf2VE5pzh1gH2uyMoWWSFNAKsIw7Cz-aB_TRJBbGg3UKevHfezN7WYa4-KgnoB6ebsdwCQjPEqBSOuQ5ezXmkA0uEfTcHdzRqySg-XhR6QWU0yOg4kuq9wDFUhqpdssOdIjqcjP7O6wjZT0QgmHQdTrDo7YPl8aUDlsBeAP_87wS15VyOaw',
  matchedCount: 5,
  allowGuestUploads: false,
  destination: 'Studio NAS Sync',
  nasStatus: 'Syncing',
};

const rawApproved = (
  id: string,
  eventId: string,
  url: string,
  caption: string,
  category: string,
  dateGroup: string,
  extra: Partial<EventPhoto> = {}
): EventPhoto => ({
  id,
  eventId,
  url,
  caption,
  category,
  dateGroup,
  moderationStatus: 'approved',
  uploadedBy: 'Purusharth Studio',
  countsTowardUserQuota: false,
  sizeMb: 4.8,
  ...extra,
});

export const INITIAL_PHOTOS: EventPhoto[] = [
  rawApproved(
    'p1',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCWTtr3CEna41pmbOxnSUkXQthEuepvmXi7yy7KisEnvgx-aZsiJQ7C_zhCnSQnlOMH_HxpXAeaYmx1KNGqrrLiRg1vqTnvR3u8kba5_o6Wevg5OKXTkpHF7cYRk92yHekhUDKp5kIUxYdWKtmPF0SB-r43cHzPgbzodrdwyOa90Json6k7iNcPoVUMApupM3P9M2OxYxPdRswpC1aG_Z5i5cBv3WMVHh-czuKUsh8yGUhDLPqjoU9eSWSgdxGTHA',
    'Vidhi & Raj · Sacred Mandap',
    'Wedding',
    '12 December 2025',
    { matchedFace: true, albumPick: true }
  ),
  rawApproved(
    'p2',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDut48-ftGvi0Osp5KO9snGVXu6Gu1d7f4_yn7wUeu61up6fMFtHTBC-1iQ_amfIfJ65fkMU-8y02hwpFs2B0dGCr52JOiUnoRop8G1Nk2UnEjMdmzvF-S7oIiKZBsSjJiksNWBZ1sLl3GilLHc7dzCF6xMtcbNeyFqcA1p-rqqpj1J48l_QVBIJJvI57kTmtDtKsBkcsxlyFgl0dEfjrjgC2S8MsGmOY-insRVryJ0DnHman4gUGKTF0GlKyut9g',
    'Bridal Portrait · Golden Veil',
    'Highlights',
    '12 December 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'p3',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBTXDJJmK_wKF9zSdL79CakRr-EI7s4pFtFf_0LYRkm80hkT4dPs4prq8U51J2ixVUUuB9IIEmqVZuoF0tCX1Inu75MRkOz57L78XvY52IS5n5-kzsmhzAAiGddL9W7Ctb9ZqN8x530rWK_LQE8bl7j_gdv7rQzg9CzXtdgLPc74wYqVWYfG6L53TR_2AzcxU4IVUMcaxPTvydBlzOKeufhSMG8y0lfrDgrqsq5ju0F3iYntFvq6w_sFON6MjHwUA',
    'Vidhi & Raj · Twilight Vows',
    'Wedding',
    '12 December 2025',
    { matchedFace: true, albumPick: true }
  ),
  rawApproved(
    'p4',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBy5iGGynIfTxIjeQZZWwy7cB7SExia5SadJrScwKQxWzjVatSIMvPnQDb1C3BX0ONQHUNxKpz7BV6ADYIpombJ1ZUIaqRcIee2V6FnOL3wjPnuUpmu3fKMbo0U_CSbAXRQq-MyAm3s1uZWkMPZL09_g90GoCRG9zZnABZp3lVlUxeyResaK3cpR7jYNNP8zdNe3fdcsKQgwENHHgmRsGwvCMco9ZhXK51dEVTACUxF_sRPwLgZCFK0tJnF7rTC6Q',
    'Heirloom Mehendi & Bangles',
    'Highlights',
    '12 December 2025'
  ),
  rawApproved(
    'p5',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAsTED8jENfWMI1SJYFuBkMK0JWIaktKfRULEgKrJcviXZgSVgI5tXyU0r-kagf3FYTbpJD2gWsnUfAz8PxCjaBMrKWS_OUn0cgvpl6W7PotdHDZJsOkosmFJQKFUbSj4mcp_S8spcqYRR4GczM_mwxVgY6ZKi6Inqc7fFtkcN3IFM-INUpPNmt2lBUpgeIRbUsUKIGVmDtbS_KhPFzE6T8FMbflsjB4P3cCkObliJp-h9HE7ywlfWo6a3-s8DYgA',
    'Family Blessings at the Altar',
    'Wedding',
    '12 December 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'p6',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDsHEA9YLvQgKYf6Fo7-8_I8wyR--_9ox6dpP1wX__E8Y8c7MTMZmPGnNFkx8NPL0yvwz1_Pk_41UCVIdQwWXGyQWDXz6oAIC7Mdu2X8RmIDsIfrgPgjfVRWZoeTMMPmxMOH1AKyqq1oOFuZZG6ox8Gif4ndKP1-qzJK-cvQbmKKP7AIi2Z8AgfdVDvMTapg4TjP-kpHc6QeCuggNfShqkzoStGppls4gGb7YTEqXCYHuOvxCFYJbRiMuZArurijA',
    'Royal Baraat Arrival',
    'Wedding',
    '12 December 2025'
  ),
  rawApproved(
    'p7',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCQEF_KPyRxwp--Eqoswza75Dakbo2rzDRCPvgpZ44M3esshq3D_bszzgmG4S6_ZeX7KQ-91K6-e_d-esrVt1RZuh7hpXTbGa43E_h1AYcwhnslRq6ExQUTn4Swnt32mGxk5sgqYw10usgMTyotpTHTBkjx76KK2efZ9U6GQJwbaTybyubiFlNX5GUFCl9C_4iNZA8pTUHMORZ0QwtVdt8SrUg-3qV_cvpH7O0qFUAfnhBdOpRjcX_XBBBDaPVseA',
    'Haldi Laughter & Marigolds',
    'Highlights',
    '10 December 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'p8',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAi0PKK5hxAjbDdSmIxQtA6QvYk1t_GBhMiXrB4Pr0Mdq55z8ZQz-anDJP5UDxgLSxaS_ORq9i0BceLy8P_2z52VPx79MN4pASU68UbSenKhoDJZqrn1OOLh-tu5wA_eaOrmRWEYClqNAhU41vgJG1YB33bIreDno8EVw1-HfmrWsQoc8bIKHw91dCcXU0RJDSNa5CIvKl1Dt0Fevz3ANFm9hg-Q8JXyWu7mb6SK-eSmuA08kzF36_C4fK7hsBmHw',
    'Sandstone Arch Sunset Portrait',
    'Engagement',
    '10 December 2025',
    { matchedFace: true, albumPick: true }
  ),
  rawApproved(
    'p9',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuD52RJYfJe9CMGmkCzIPIfBuAeibVi9zkBrJrTmHYOiyB2ZlqvNHrAjuMteF8vbQ1ycQWJ1Wytlehy8WMuvGZVQlBTBYJa30LdLlwFJRSn6XyWu5c8w6TcWIuNKjigFfBqWxBInQ3_DWw-yH8D-PkXsI7pr1EkpHjkXfapcdAie_p5GOprSNWepORhgLHDWssLxrixRqiDchLFehHS_iGuiFam1Le9kT9ZcabwaJq5LH-Tv6MXdAK-kLrd29BNOZA',
    'Traditional Kanku Pagla',
    'Highlights',
    '10 December 2025'
  ),
  rawApproved(
    'p10',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAB4YU19yo29A-FCHWtlFiOJy7fYB15sv9Hn2sdIunnqGf5eqSJt-djx9k_j-vNgFAp3VHIMW8d6uGNQh0fUYAeEer4hiBVsiAyH6gwO2iJB4szk-TVavzsMVh20f9TaIfDKysWenQc1Nr_BmlIHKsSsjVwk-iu0cdSiPrgQGL6Z5xumtUDwaweltMzbliz5XIvJDafoZZbkOhM5FQxtdRMDuhxGYBEa42bhn0733xoKmYgXnKmbo7yL-3WeVGBog',
    'Garba Courtyard Dance',
    'Engagement',
    '10 December 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'p11',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCOVbnBWlktN064Y0RL4JADyxJdYRvmREqY5EhwzCHh1-QzzIZTPNvP-MayMnzxKG2Y0DedIYZEReoDIqY-qJb7DqNnDhOLTzCym_7saoMfon3Q6suqu5t0gR2QFckqhsRTkuAc2QLARapop4PV7JPo69FfJvOIvWA-WRzm4zYePQ04dYMPcB40O0vsXTszPLFFW9Y_DOBNQnsTV0-niaFGW56yDrT-8Ht0mZLBiWHWqRsbTfB1m7B7FmFuVq-tqA',
    'Sangeet Spotlight Twirl',
    'Engagement',
    '10 December 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'p12',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuA5sAhC0wj3ZELqh6YrYtHaMSJQKAhdrvbpi4oueosB2kBnmGNXbP1hHLAhnsigVg7QJtJRP61M0ZLKtKo-WinR7TyLtzSOEIaQWkzVpL3VWVwQH3YLdSROv7gPor2VvW0D-QNL_CMagKlqwyQDGK3Ko5MYC3dY_tVBo7umY1GM82lSp_1V-JSNn_ADlL5aAXEJfnvFp40MoozEJX-Nrd9dQO8IHdt0VPTHPoc8KOClQbBZLmAPSEYLxxVArADttA',
    'Custom Gold Foil Invitation',
    'Highlights',
    '10 December 2025'
  ),
  rawApproved(
    'p13',
    'parth-prashansha',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDM4dhx9uF5cruFb1FIzoaEKT-x-4LU8Ws6vYUcNDbehtSdE4GX8G4OBR_0NSimS3JGE9bO4eet4_W-2Fs8MyX8Mx-20wk1iuyYoJfDIDqTJsz8ZIv-gpK_gXkXWbwxQ0oPnClVKnwDS_YHWzqKkF8zLgQUyICkZTCRvnDAzUhMp9i3pnFp9heQBn0R_jz7uwAXTBYUhu9lyXFrQ67QnpTTpd0CLbIqhcH5SS1-QlV4D7joeQ_s4uT-N0k3KKDoZw',
    'Candlelit Floral Pavilion',
    'Engagement',
    '22 November 2025',
    { matchedFace: true, albumPick: true }
  ),
  rawApproved(
    'p14',
    'parth-prashansha',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAszQy_dCoU2OftoHl9wCEwLBoZTbnfRk4WcSbwXOge5aojlIdHahFvNFIXTux5wwK9J8APPXwqRIYTt8iRrw01s4Rx0CYAIeRvOKqp4hdMaZAEC-f3Gx7S1IDu7E5ixSwEiCEnGYUf-78I2Tzip_toxMG5qPCKcCKkO_9LAn2_JpNg2FrEbnXPKt4Kz7dHVcBiiRLkhaQBMnld2qyT0eGn-qpSWacJLPW8pEKlVP-BfgsX46Q0xCLnJ-ySZgNm5w',
    'Heritage Courtyard Ring Exchange',
    'Engagement',
    '22 November 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'p15',
    'parth-prashansha',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAQe6Tr3ziWXj6lbB5pELGQmi0EYoi2Rg-yuaYQJDD03EPIwzPZfmnafh4suwbl2yRKKe_fQFwt8zLpJWvbHLrNaanlxkqSXYSzwWqEI_XB7jXfpyEyOkZe4AhYRbSY3cDXF7U7YKJ68JaLaSZe6Wayv6JCuVftbYHLtqAnh_9xHGG3iNLvaLjPDWoong3TXcJvLhd-DDF4i1eBhMQ81SZWXplQFpDoXmqb6KnIB1VPKUhDtSuZQUTMiZTjZVVbaw',
    'Editorial Portrait by Window',
    'Highlights',
    '22 November 2025',
    { matchedFace: true }
  ),
  // Quarantined pending guest uploads (hidden from gallery until Studio Console approves!)
  {
    id: 'pend-1',
    eventId: 'vidhi-raj',
    url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC9zaZzImFvRcKy4vukHS2hmISC8dkJ5w8kC3DEXFyKAofG28TjBFEhmQmtXpApCDJEC3bLn8jlEVdwUFHdtLCUgY6maT_yy-iNnYcsbi0aV7tOLsdoOEU4Wm-uV_TsqocXkGdRYM_3R25oKtZYMznqy_luqv7JDfAZfGWmfJbKGp1wxU-VCdOnwl1M6lxneGHFGCE-PJmNsTSmgqSEL_jK7AgGVQot0u-Njqrx26HhY4g8_408SU_EcJYHTlOSOQ',
    caption: 'Guest Candid · Baraat Smile',
    category: 'Wedding',
    dateGroup: '12 December 2025',
    moderationStatus: 'pending',
    uploadedBy: 'Jisha Shah (Guest)',
    countsTowardUserQuota: true,
    sizeMb: 6.4,
  },
  {
    id: 'pend-2',
    eventId: 'vidhi-raj',
    url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBMFJD7-BmLazFNtZAM5Qlw6KmVdYejcRUJpcSuTZKCsTkSTsCa-SHSwAmdghjQuymZRJfkc5U2v2D3qtySFRPnLN1d5pZsIohxdkIhCkjSTzoEIU4hSramIWkN_NtvrQdgZe0tg62eKXmBmwlt6hQ9wEsHhcChqLImmuY1kmljM1up6eMUCzCsJz_dbmWqAf-PFPZkSuKZU63zxMd9RZqfW58gLZwWvHCw1-8_9fZerb4OGEDNUGzHseKIQ_hgBg',
    caption: 'Guest Phone · Flower Shower',
    category: 'Highlights',
    dateGroup: '12 December 2025',
    moderationStatus: 'pending',
    uploadedBy: 'Rohan Mehta (Full Access)',
    countsTowardUserQuota: true,
    sizeMb: 5.2,
  },
];

export const FACE_MATCH_PHOTOS: EventPhoto[] = [
  rawApproved(
    'fm1',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuC9zaZzImFvRcKy4vukHS2hmISC8dkJ5w8kC3DEXFyKAofG28TjBFEhmQmtXpApCDJEC3bLn8jlEVdwUFHdtLCUgY6maT_yy-iNnYcsbi0aV7tOLsdoOEU4Wm-uV_TsqocXkGdRYM_3R25oKtZYMznqy_luqv7JDfAZfGWmfJbKGp1wxU-VCdOnwl1M6lxneGHFGCE-PJmNsTSmgqSEL_jK7AgGVQot0u-Njqrx26HhY4g8_408SU_EcJYHTlOSOQ',
    'Morning Ceremony Candid',
    'Wedding',
    '12 December 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'fm2',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBMFJD7-BmLazFNtZAM5Qlw6KmVdYejcRUJpcSuTZKCsTkSTsCa-SHSwAmdghjQuymZRJfkc5U2v2D3qtySFRPnLN1d5pZsIohxdkIhCkjSTzoEIU4hSramIWkN_NtvrQdgZe0tg62eKXmBmwlt6hQ9wEsHhcChqLImmuY1kmljM1up6eMUCzCsJz_dbmWqAf-PFPZkSuKZU63zxMd9RZqfW58gLZwWvHCw1-8_9fZerb4OGEDNUGzHseKIQ_hgBg',
    'Blessings Shower',
    'Wedding',
    '12 December 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'fm3',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuBVv3u6SSHxYLvs-uVuIKpCTCzl11hpajKpNdf6ObUHAvgbLjJpM56qotfstFG10Fzix4bb5Qe75J1JK83ghoYBTlrZPyfA0BoIQina88hLJOejErfr_qxn8VjyuQVZBHIZqwNl9r6sDmMslkZh9qzk5LwvUnFzLFlTFVM-hqMCJ-CmqVWrAs_L3gU-HjVX8Tp-PUTWRPd2UPQLcvMcuFAT0MyTc3uTaQaxjCiiqrEIvKltmilfD8LMiCZX4cBe2A',
    'Evening Toast with Friends',
    'Engagement',
    '12 December 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'fm4',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCgyGOMOE8s9QyzmPHKLwwt7EJ5PYc1aWyHu2WeZ6SHlFn1pmhSiNDAhUbh0meOV24QKOu9emkAES2137eeGuHySovVOqpLnY0aYvrKNKZrm-2IQBIOnk8e8ZBjjuzzlJwjku1Rz8Wy7p2oRYsCvQe5GgVyjyIYIjMfmQ5n5V1GKG7b1wA_woSPH4Y_OZGVfrDP1EDjvF6Y903xT-phIcNXvXdIVYoHBMRhjXwZ7uBxKXXI7t5IWeuxuGwOQBnHvQ',
    'Family Hugs',
    'Wedding',
    '12 December 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'fm5',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAeJ3tbtQdgHLehyCKe_9RjMOa6A58pnpcHisMKnwZERNKIrBDRZLMiZ99gMpr_fHSCUB9mmpW0aGQ5746jDmLh70bXyyifEgMWA1pP_1ATuDJoWm21ifQiDPsD9DKlMz2SB2oWksyj49qZiOOsmmb7VOF8UY8G8CgKHHflYSbl30KypMbVfinshzRNH8dnnlunuAy5ZKw-MnFFYqCxb8oxHmA-kxNtrp-U_usSEJu5B-mGD9BHiTFF5dKoz-jgWg',
    'Sangeet Circle Dance',
    'Engagement',
    '10 December 2025',
    { matchedFace: true }
  ),
  rawApproved(
    'fm6',
    'vidhi-raj',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDP2_2MRsMpb-6E3UK4idqJg5Mcx7g0hT2klKU-lB9MbImchhetPh7QM87rdEfmtLBANlCwKd4TJhV2CTh1O6itk4sWGUfz6go07kIH7LBmZV7kRQWDYH4acojncm88TYqN9JaOSjCZRimjtakigg0r0m9AadL98bNKQ_fzn4dUnEZIzdRFloWgg_zUJR1WpIS_yIReeG_f2x4qgP3dg21U3jib3aiNl1-aEsPgu69JZyjnxE13DnTj-5GHGM5dBA',
    'Mother & Bride Moment',
    'Highlights',
    '10 December 2025',
    { matchedFace: true }
  ),
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    eventId: 'vidhi-raj',
    eventTitle: 'Vidhi & Raj',
    title: '12 new photos of you found',
    timeAgo: '2h ago',
    section: 'RECENT',
    unread: true,
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDJm4NAI-YA298eHguiA9ZMtoDnpiS2ARAFGjKmg_w3joVcGJoFB_88U_MjPwX5D__W0wdVPu84tQxAuRqsT_-t4NGv2KmgvHwta2HaWPxHIyiP4XiBkeLp66n_HwF1b0BtxHghW9_hkBnrcyMdX8h7wRAnOOugzFCl6ioT_fgkO-swhrOuj0dRp_9J_aDyyn1DlJss4ZJIgTMYp0OQuRQli2zZWyxzfJ0M5vG3NuWPNwuSIqUixLGX-KsbSWDjwA',
    badgeType: 'ai',
  },
  {
    id: 'n2',
    eventId: 'vidhi-raj',
    eventTitle: 'Vidhi & Raj',
    title: '74 wedding photos uploaded by Purusharth Studio',
    timeAgo: 'Yesterday',
    section: 'RECENT',
    unread: true,
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDjrbghX54eiK_xaBZBRFvlj9prYxAp7VF8ivBX5AmZB3RVVUheUx6C_Onamy9t3hwE_ArQgSscnh89-zZiB_nJMzvvPQirjbMOfHivlCXcODf8UzrGjnX6SoYtGXbCpiAje89ZD-T55SF65L1BmaDweLpujNZW6F0UpYd1m-pMWRnCmrsZNVhwfV7iZY7GlEXlVm2WO8GL411AnhSFnDp1aqrpGwCFHucBGZUlqwaGuoe-U3Cw6e3XGUmjaOp5Kg',
    badgeType: 'upload',
  },
  {
    id: 'n3',
    eventId: 'parth-prashansha',
    eventTitle: 'Parth & Prashansha',
    title: 'You were granted Full Access',
    timeAgo: '3d ago',
    section: 'EARLIER',
    unread: true,
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBjrzPS1t4d8vV9m40INqR0VtsE3iBT3KegrrRCRJtsJiecpORmqa6v_IwrXPK95ryTg1Lofc0yAJYb88iRNqYVLsI3RRvvaoxxHB6VUSjaaKNj6dqF9V47vXUivx1yRIvQDij3HjJlWBlan4dsTqDvxGPgs1BSsU7fRlqtRmqNj2hlDWFGi6rx57_jSBSvZXz-lxV9qD9fSRTq9GiNdKx_odcCq6UqulwhJbKDQZaMA8pUtMJMo19qyukXAUe1zA',
  },
  {
    id: 'n4',
    eventId: 'patel-kanku-pagla',
    eventTitle: 'Kanku Pagla — Patel Family',
    title: 'Highlights folder is ready to view',
    timeAgo: '5d ago',
    section: 'EARLIER',
    unread: true,
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBL3FukVDyDOXkgzOZlMEB2yWR11sCWPw8vaSh-5GDeVhNIiXSFRiUIT1A3nMpkzJE3tHNiLPbcylJJiN7j06wg2JSJMXKhczQG1rzTDHkquyzFb2LAsIimPesgxZGObkNcQhtbXXVSsoUG4fKh5PrD69II0zRwYnApJBWmbmacXc8WvqNjkKVdhdy_s9xuPPtMSILBqBVqJTQmtvFSz3alx_M-aoP0MYBTg1CiJybAHTM5oc-YQ5sj-d18ZvFiIQ',
  },
  {
    id: 'n5',
    eventId: 'vidhi-raj',
    eventTitle: 'Vidhi & Raj',
    title: 'Dhaval Kakadiya updated the event cover',
    timeAgo: '1w ago',
    section: 'EARLIER',
    unread: false,
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCN1VYEABVss5O7zJrDsvIXoaegklNqSsglLOBrPOFUf7s8_afacN6Ee8TjNMRsTSxswtHJeVupX8Bjdndk8Zb5t58ViSJWqJE7Rwdjw83J1xqXfYOgmuFS-ki6orf8etcb3ZA_S5HjW4xmjDqz47KxRgsvrUhli2a6Xb5_yek19kU7I2J1peVGwjP-O39Czll0bpe1ZLt6vMP-TZi3XAcftIv2qW4nxnWPqusrr4Ny1g-t5cQmmt-B0feN7W9Txw',
  },
];

export const INITIAL_FAMILY_FACES: FamilyFace[] = [
  {
    id: 'ff-self',
    name: 'You',
    relation: 'PRIMARY',
    matchedPhotos: 24,
    subtitle: '24 matched photos across 2 events',
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAME2J-Heqpnbd3nb8Vu4Dsl_Ifq0Waz_TS1fBCZardjwtqVCstrN9P3q57Qb8LsoNrxM22T0jVfHRoUvxP9YAaUvDUjT36J6iJnobGtwa2vn4C-zo_66wvBBGNKLytARxchVLTOKtF4-uSjH5bjZgzaOXTeLtlfm2RKFJFkNPy0R8YfrQ5-nYn1fiWYQOVa_Zks0wC0cRkPgsgNI0tZ97cXC6i-2pf8FgnuP1zmaQ',
    autoMatch: true,
  },
  {
    id: 'ff-parent',
    name: 'Kiran Pancholi',
    relation: 'PARENT',
    matchedPhotos: 18,
    subtitle: '18 matched photos · Last scanned today',
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCF8ve7EMU2so_VJQmt-fMqqBfcuO4oqjNuvvuGmWUnK37AI-lWJeUbh18PnMqpcgiwDI-YwQvVtfNRMhG_QfOe126DRZpszOz34ny-R8v4c3TZXXkap1DpMpWpceujM8-wq71TOoPuMzc_ZaDrcpniXTzO_zBcOHRg9o3p1Fwo8yAasMkWKvvspq0VlqaDi9QCNxdpMCuBny33U7wv9_WuSV9wq3oOrJWMYs1m4Js',
    autoMatch: true,
  },
];

export const INITIAL_PARTICIPANTS: EventParticipant[] = [
  {
    id: 'u1',
    eventId: 'vidhi-raj',
    name: 'Vidhi Patel',
    email: 'vidhi.patel@gmail.com',
    role: 'Event Admin',
    avatarUrl: INITIAL_EVENTS[0].avatarUrl,
    joinedDate: '01 Dec 2025',
    photosUploaded: 14,
    usedMb: 1240,
    quotaMb: 5120,
  },
  {
    id: 'u2',
    eventId: 'vidhi-raj',
    name: 'Jisha Shah',
    email: 'jisha.shah@gmail.com',
    role: 'Guest Access',
    avatarUrl: INITIAL_FAMILY_FACES[0].avatarUrl,
    joinedDate: '10 Dec 2025',
    photosUploaded: 6,
    usedMb: 1740,
    quotaMb: 2048,
  },
  {
    id: 'u3',
    eventId: 'vidhi-raj',
    name: 'Rohan Mehta',
    email: 'rohan.mehta@gmail.com',
    role: 'Full Access',
    avatarUrl: INITIAL_EVENTS[1].avatarUrl,
    joinedDate: '11 Dec 2025',
    photosUploaded: 9,
    usedMb: 860,
    quotaMb: 5120,
  },
  {
    id: 'u4',
    eventId: 'parth-prashansha',
    name: 'Prashansha Desai',
    email: 'prashansha@gmail.com',
    role: 'Event Admin',
    avatarUrl: INITIAL_FAMILY_FACES[1].avatarUrl,
    joinedDate: '20 Nov 2025',
    photosUploaded: 4,
    usedMb: 320,
    quotaMb: null,
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-1',
    actor: 'Dhaval Kakadiya',
    action: 'approve',
    targetType: 'photo',
    targetId: 'p1',
    summary: 'Published 74 studio originals to Vidhi & Raj',
    createdAt: 'Today, 10:15 AM',
  },
  {
    id: 'log-2',
    actor: 'Dhaval Kakadiya',
    action: 'role_change',
    targetType: 'participant',
    targetId: 'u3',
    summary: 'Upgraded Rohan Mehta to Full Access',
    createdAt: 'Yesterday, 6:40 PM',
  },
];

export const INITIAL_UPLOAD_QUEUE: UploadQueueItem[] = [
  {
    id: 'q1',
    fileName: 'PS_WED_0482.CR3',
    eventId: 'vidhi-raj',
    eventTitle: 'Vidhi & Raj',
    folder: 'Wedding',
    sizeMb: 28.4,
    progress: 72,
    status: 'uploading',
  },
  {
    id: 'q2',
    fileName: 'PS_WED_0483.CR3',
    eventId: 'vidhi-raj',
    eventTitle: 'Vidhi & Raj',
    folder: 'Wedding',
    sizeMb: 27.9,
    progress: 0,
    status: 'queued',
  },
  {
    id: 'q3',
    fileName: 'PS_KANKU_0119.JPG',
    eventId: 'patel-kanku-pagla',
    eventTitle: 'Kanku Pagla — Patel Family',
    folder: 'Highlights',
    sizeMb: 8.6,
    progress: 100,
    status: 'done',
  },
];
