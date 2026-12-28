CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  category TEXT NOT NULL,
  photo_count INTEGER NOT NULL DEFAULT 0,
  access_label TEXT NOT NULL DEFAULT 'Guest Access',
  new_photos_count INTEGER NOT NULL DEFAULT 0,
  last_updated TEXT NOT NULL,
  cover_url TEXT NOT NULL,
  avatar_url TEXT NOT NULL,
  matched_count INTEGER NOT NULL DEFAULT 0,
  allow_guest_uploads INTEGER NOT NULL DEFAULT 1,
  destination TEXT NOT NULL DEFAULT 'Both',
  nas_status TEXT NOT NULL DEFAULT 'Online'
);

CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  r2_key TEXT,
  url TEXT NOT NULL,
  caption TEXT NOT NULL,
  category TEXT NOT NULL,
  date_group TEXT NOT NULL,
  matched_face INTEGER NOT NULL DEFAULT 0,
  album_pick INTEGER NOT NULL DEFAULT 0,
  moderation_status TEXT NOT NULL DEFAULT 'pending',
  rejection_reason TEXT,
  uploaded_by TEXT NOT NULL,
  counts_toward_user_quota INTEGER NOT NULL DEFAULT 1,
  size_mb REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS participants (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Guest Access',
  avatar_url TEXT NOT NULL,
  joined_date TEXT NOT NULL,
  photos_uploaded INTEGER NOT NULL DEFAULT 0,
  used_mb REAL NOT NULL DEFAULT 0,
  quota_mb INTEGER
);

CREATE TABLE IF NOT EXISTS favourites (
  photo_id TEXT NOT NULL,
  user_id TEXT NOT NULL DEFAULT 'demo-user',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (photo_id, user_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  event_title TEXT NOT NULL,
  title TEXT NOT NULL,
  time_ago TEXT NOT NULL,
  section TEXT NOT NULL DEFAULT 'RECENT',
  unread INTEGER NOT NULL DEFAULT 1,
  avatar_url TEXT NOT NULL,
  badge_type TEXT
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  summary TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS policies (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
