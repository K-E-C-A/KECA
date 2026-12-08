-- KECA 홈페이지 D1 스키마 (keca-web)
-- 규칙: id 는 앱이 만드는 UUID 문자열, 시각은 UTC ISO 문자열, 참/거짓은 0/1, 배열·객체는 JSON 문자열.
-- 관리자 계정은 여기 없다. cert 의 keca-cert D1(admin, session 표)을 같이 쓴다.
-- 그래서 관리자가 한 작업을 가리키는 컬럼(created_by, changed_by 등)은 profiles 를 참조하지 않는다.

-- ── 회원 ─────────────────────────────────────────────
CREATE TABLE profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'pending' CHECK (role IN ('pending','approved','associate','member')),
  is_instructor INTEGER NOT NULL DEFAULT 0,
  profile_image_url TEXT,
  profile_card_url TEXT,
  profile_pdf_url TEXT,
  bio TEXT,
  career_summary TEXT,
  specialties TEXT,
  video_url TEXT,
  is_profile_public INTEGER DEFAULT 0,
  profile_status TEXT NOT NULL DEFAULT 'none' CHECK (profile_status IN ('none','draft','submitted','approved','rejected')),
  profile_reject_reason TEXT,
  approved_at TEXT,
  membership_paid_at TEXT,
  membership_expires_at TEXT,
  marketing_email_agreed INTEGER DEFAULT 0,
  marketing_sms_agreed INTEGER DEFAULT 0,
  marketing_kakao_agreed INTEGER DEFAULT 0,
  marketing_agreed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_profiles_role ON profiles(role);

-- 비밀번호는 profiles 와 떼어 둔다 (profiles 를 통째로 읽는 화면에 해시가 섞이지 않게)
CREATE TABLE user_auth (
  user_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  pw_hash TEXT,                               -- pbkdf2$반복$salt$hash. 관리자가 만든 계정은 NULL(재설정 링크로 정함)
  email_verified_at TEXT
);

-- 회원 로그인 세션. 토큰 원문은 쿠키에만 있고 여기엔 SHA-256 만 둔다
CREATE TABLE session (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_session_user ON session(user_id);

-- 일회용 토큰: 이메일 인증(verify), 비밀번호 재설정(reset)
CREATE TABLE token (
  hash TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('verify','reset')),
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- ── 교육 콘텐츠 ───────────────────────────────────────
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  icon_name TEXT,
  image_url TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE category_images (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE programs (
  id TEXT PRIMARY KEY,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  program_type TEXT NOT NULL DEFAULT 'education' CHECK (program_type IN ('education','expert','certification')),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  subtitle TEXT,
  description TEXT,
  target_audience TEXT,
  duration TEXT,
  curriculum TEXT,
  learning_outcomes TEXT,
  methodology TEXT,
  features TEXT,
  thumbnail_url TEXT,
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  is_featured INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_programs_category ON programs(category_id);
CREATE INDEX idx_programs_type ON programs(program_type);
CREATE INDEX idx_programs_status ON programs(status);

CREATE TABLE program_images (
  id TEXT PRIMARY KEY,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE program_instructors (
  id TEXT PRIMARY KEY,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  instructor_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  is_primary INTEGER DEFAULT 0,
  assigned_by TEXT,
  assigned_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(program_id, instructor_id)
);

CREATE TABLE instructor_categories (
  id TEXT PRIMARY KEY,
  instructor_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  UNIQUE(instructor_id, category_id)
);

CREATE TABLE schedules (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  program_id TEXT REFERENCES programs(id) ON DELETE SET NULL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  start_time TEXT,
  end_time TEXT,
  location TEXT,
  is_online INTEGER DEFAULT 0,
  status TEXT DEFAULT 'scheduled' CHECK (status IN ('scheduled','ongoing','completed','cancelled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_schedules_date ON schedules(start_date);

CREATE TABLE posts (
  id TEXT PRIMARY KEY,
  board_type TEXT NOT NULL CHECK (board_type IN ('notice','review','photo_gallery','video_gallery','resource','lecture')),
  title TEXT NOT NULL,
  content TEXT,
  thumbnail_url TEXT,
  video_url TEXT,
  file_url TEXT,
  is_pinned INTEGER DEFAULT 0,
  view_count INTEGER DEFAULT 0,
  author_id TEXT,
  status TEXT DEFAULT 'published' CHECK (status IN ('draft','published','archived')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_posts_board ON posts(board_type, status);

CREATE TABLE post_images (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption TEXT,
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE partners (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  logo_url TEXT NOT NULL DEFAULT '',
  website_url TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE site_settings (
  key TEXT PRIMARY KEY,
  value TEXT,                                 -- JSON
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- ── 문의·수강·결제 ────────────────────────────────────
CREATE TABLE inquiries (
  id TEXT PRIMARY KEY,
  inquiry_type TEXT NOT NULL CHECK (inquiry_type IN ('corporate','institution','school','government','other')),
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  preferred_category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  preferred_program_id TEXT REFERENCES programs(id) ON DELETE SET NULL,
  estimated_participants TEXT,
  preferred_date TEXT,
  budget_range TEXT,
  message TEXT NOT NULL,
  user_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'new' CHECK (status IN ('new','in_progress','completed','cancelled')),
  admin_note TEXT,
  responded_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_inquiries_status ON inquiries(status);

CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  payment_type TEXT NOT NULL CHECK (payment_type IN ('annual_membership','certification_fee','program_fee','deposit')),
  amount INTEGER NOT NULL,
  currency TEXT DEFAULT 'KRW',
  toss_order_id TEXT UNIQUE,
  toss_payment_key TEXT,
  toss_method TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','completed','failed','cancelled','refunded')),
  paid_at TEXT,
  period_start TEXT,
  period_end TEXT,
  receipt_url TEXT,
  metadata TEXT DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_payments_user ON payments(user_id);

CREATE TABLE enrollments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  program_id TEXT NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  inquiry_id TEXT REFERENCES inquiries(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','paid','completed','cancelled')),
  fee INTEGER,
  payment_id TEXT REFERENCES payments(id) ON DELETE SET NULL,
  admin_note TEXT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_enrollments_user ON enrollments(user_id);
CREATE INDEX idx_enrollments_program ON enrollments(program_id);

-- ── 강의공고·강사 지원 ─────────────────────────────────
CREATE TABLE lectures (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  location TEXT,
  lecture_date TEXT,
  lecture_time TEXT,
  duration TEXT,
  target TEXT,
  required_count INTEGER NOT NULL DEFAULT 1,
  max_applicants INTEGER,
  fee TEXT,
  requirements TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','completed')),
  deadline TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE applications (
  id TEXT PRIMARY KEY,
  lecture_id TEXT NOT NULL REFERENCES lectures(id) ON DELETE CASCADE,
  applicant_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  portfolio_url TEXT,
  document_urls TEXT DEFAULT '[]',
  cover_letter TEXT,
  deposit_payment_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','deposit_pending','submitted','reviewing','selected','confirmed','standby','rejected','cancelled')),
  selected_at TEXT,
  rejected_at TEXT,
  admin_note TEXT,
  standby_rank INTEGER,
  rejection_reason TEXT,
  status_changed_at TEXT,
  status_changed_by TEXT,
  is_result_read INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(lecture_id, applicant_id)
);
CREATE INDEX idx_applications_applicant ON applications(applicant_id);

CREATE TABLE application_status_history (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by TEXT,                            -- 회원 본인이면 profiles.id, 관리자면 NULL
  changed_by_name TEXT,                       -- 화면에 보일 이름 ("관리자 홍길동" 등)
  changed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  memo TEXT
);
CREATE INDEX idx_status_history_app ON application_status_history(application_id);

CREATE TABLE notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  reference_id TEXT,
  reference_url TEXT,
  is_read INTEGER DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);

-- ── 마케팅 ───────────────────────────────────────────
CREATE TABLE marketing_campaigns (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email','kakao_alimtalk','kakao_brand_message')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','scheduled','sending','sent','failed','cancelled')),
  subject TEXT,
  body TEXT,
  template_id TEXT,
  sender_name TEXT DEFAULT 'KECA 한국교육컨설팅협회',
  sender_email TEXT DEFAULT 'no-reply@keca.ai.kr',
  scheduled_at TEXT,
  sent_at TEXT,
  total_recipients INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  fail_count INTEGER DEFAULT 0,
  deleted_at TEXT,
  kakao_buttons TEXT,
  image_url TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_campaigns_status ON marketing_campaigns(status);

CREATE TABLE marketing_send_logs (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES marketing_campaigns(id) ON DELETE CASCADE,
  recipient_id TEXT,
  recipient_email TEXT,
  recipient_phone TEXT,
  channel TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','delivered','opened','clicked','bounced','failed')),
  error_message TEXT,
  fallback_channel TEXT,
  provider_message_id TEXT,
  sent_at TEXT,
  opened_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX idx_send_logs_campaign ON marketing_send_logs(campaign_id);
CREATE INDEX idx_send_logs_phone_pending ON marketing_send_logs(recipient_phone) WHERE status = 'pending';
CREATE INDEX idx_send_logs_provider_msg_id ON marketing_send_logs(provider_message_id) WHERE provider_message_id IS NOT NULL;

CREATE TABLE marketing_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email','kakao')),
  type TEXT DEFAULT 'email',
  subject TEXT,
  body TEXT NOT NULL,
  variables TEXT,
  kakao_template_code TEXT,
  kakao_status TEXT DEFAULT 'draft',
  kakao_buttons TEXT,
  is_active INTEGER DEFAULT 1,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE marketing_groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  group_type TEXT DEFAULT 'static',
  filter_criteria TEXT,
  member_ids TEXT,
  member_count INTEGER DEFAULT 0,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE apply_redirects (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  target_url TEXT NOT NULL,
  label TEXT,
  click_count INTEGER NOT NULL DEFAULT 0,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- ── 작업 로그 (cert 의 audit_log 와 같은 모양) ──────────
-- 관리자가 한 일, 개인정보 상세 열람(view), 내려받기(export)가 모두 여기 남는다. 고치거나 지우는 코드는 없다.
CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  actor_kind TEXT NOT NULL CHECK (actor_kind IN ('admin','member','system')),
  actor_id TEXT,
  actor_name TEXT,
  action TEXT NOT NULL,
  target TEXT,
  detail TEXT,
  ip TEXT,
  device TEXT
);
CREATE INDEX idx_audit_at ON audit_log(at);
CREATE INDEX idx_audit_actor ON audit_log(actor_kind, actor_id, at);
CREATE INDEX idx_audit_action ON audit_log(action, target, at);
