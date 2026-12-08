// 로그인과 권한. 예전 Supabase Auth + RLS 가 하던 일을 여기서 한다.
//
// 회원: 홈페이지 D1(keca-web)의 profiles / user_auth / session 표, 쿠키 __Host-msid
// 관리자: cert.keca.ai.kr 과 같은 계정. keca-cert D1 의 admin / session 표를 읽는다.
//         로그인 화면은 cert 에만 있고, 쿠키 __Secure-ksid 가 keca.ai.kr 범위로 심겨 양쪽에서 통한다.
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { env } from "cloudflare:workers";
import { randomToken, sha256 } from "./crypto";
import { getDb, nowIso, rawDb } from "./db";
import type { Profile } from "@/types";

const MEMBER_COOKIE = "__Host-msid";
const ADMIN_COOKIE = "__Secure-ksid";
const HOUR = 3600_000;
const CERT_ORIGIN = "https://cert.keca.ai.kr";

export type Admin = { id: number; name: string; email: string; role: "super" | "admin" };

const adminDb = () => (env as unknown as { ADMIN_DB: D1Database }).ADMIN_DB;
/** keca-cert 는 시각을 'YYYY-MM-DD HH:MM:SS'(UTC)로 저장한다 */
const certNow = () => new Date().toISOString().slice(0, 19).replace("T", " ");

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://keca.ai.kr").replace(/\/$/, "");

// ── 회원 세션 ─────────────────────────────────────────
export const startSession = async (userId: string, remember: boolean) => {
  const token = randomToken();
  const ms = remember ? 14 * 24 * HOUR : 12 * HOUR;
  await rawDb().prepare("INSERT INTO session (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(await sha256(token), userId, new Date(Date.now() + ms).toISOString()).run();
  (await cookies()).set(MEMBER_COOKIE, token, {
    path: "/", secure: true, httpOnly: true, sameSite: "lax", ...(remember ? { maxAge: ms / 1000 } : {}),
  });
};

export const endSession = async () => {
  const jar = await cookies();
  const token = jar.get(MEMBER_COOKIE)?.value;
  if (token) await rawDb().prepare("DELETE FROM session WHERE token_hash = ?").bind(await sha256(token)).run();
  jar.set(MEMBER_COOKIE, "", { path: "/", secure: true, httpOnly: true, sameSite: "lax", maxAge: 0 });
};

/** 비밀번호를 바꾸면 그 회원의 로그인을 모두 끊는다 */
export const endAllSessions = (userId: string) =>
  rawDb().prepare("DELETE FROM session WHERE user_id = ?").bind(userId).run();

/** 지금 로그인한 회원. 한 요청 안에서는 한 번만 읽는다 */
export const getUser = cache(async (): Promise<Profile | null> => {
  const token = (await cookies()).get(MEMBER_COOKIE)?.value;
  if (!token) return null;
  const row = await rawDb().prepare("SELECT user_id FROM session WHERE token_hash = ? AND expires_at > ?")
    .bind(await sha256(token), nowIso()).first<{ user_id: string }>();
  if (!row) return null;
  const { data } = await getDb().from("profiles").select("*").eq("id", row.user_id).single();
  return data as Profile | null;
});

export const requireUser = async (): Promise<Profile> => {
  const me = await getUser();
  if (!me) throw new Error("로그인이 필요합니다.");
  return me;
};

/** 서버 액션이 받은 userId 가 로그인한 본인인지 확인한다 (남의 id 를 넣어 보내는 것을 막는다) */
export const requireSelf = async (userId: string): Promise<Profile> => {
  const me = await requireUser();
  if (me.id !== userId) throw new Error("본인만 할 수 있습니다.");
  return me;
};

// ── 관리자 (cert 와 같은 계정) ──────────────────────────
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  return adminDb().prepare(
    "SELECT a.id, a.name, a.email, a.role FROM session s JOIN admin a ON a.id = s.subject_id " +
    "WHERE s.token_hash = ? AND s.kind = 'admin' AND s.expires_at > ? AND a.status = 'active'",
  ).bind(await sha256(token), certNow()).first<Admin>();
});

export const requireAdmin = async (): Promise<Admin> => {
  const me = await getAdmin();
  if (!me) throw new Error("관리자 로그인이 필요합니다.");
  return me;
};

/** cert 의 로그인 화면. 로그인하면 next 로 돌아온다 */
export const adminLoginUrl = (path = "/admin") =>
  `${CERT_ORIGIN}/login?next=${encodeURIComponent(siteUrl() + path)}`;
/** 관리자 추가·초대·비밀번호·패스키 관리는 cert 화면에서 한다 */
export const adminAccountsUrl = `${CERT_ORIGIN}/admins`;

/** 홈페이지에서 로그아웃: 공유 세션 행을 지우고 쿠키를 지운다. cert 에서도 로그아웃된다 */
export const endAdminSession = async () => {
  const jar = await cookies();
  const token = jar.get(ADMIN_COOKIE)?.value;
  if (token) await adminDb().prepare("DELETE FROM session WHERE token_hash = ? AND kind = 'admin'").bind(await sha256(token)).run();
  const host = (await headers()).get("host") ?? "";
  jar.set(ADMIN_COOKIE, "", {
    path: "/", secure: true, httpOnly: true, sameSite: "lax", maxAge: 0,
    ...(host.endsWith("keca.ai.kr") ? { domain: "keca.ai.kr" } : {}),
  });
};

// ── 작업 로그 ─────────────────────────────────────────
/** User-Agent → "iPhone · Safari" 정도로 짧게 */
const device = (ua = "") => {
  const os = /iPhone|iPad/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows" : "기타";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "기타";
  return `${os} · ${br}`;
};

export type Actor = { kind: "admin" | "member" | "system"; id?: string | number | null; name?: string | null };

export const audit = async (actor: Actor, action: string, target = "", detail = "") => {
  const h = await headers();
  await rawDb().prepare(
    "INSERT INTO audit_log (actor_kind, actor_id, actor_name, action, target, detail, ip, device) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(actor.kind, actor.id == null ? null : String(actor.id), actor.name ?? null, action, target, detail,
    h.get("cf-connecting-ip") ?? "", device(h.get("user-agent") ?? "")).run();
};

export const adminActor = (a: Admin): Actor => ({ kind: "admin", id: a.id, name: a.name });

/** 관리자 권한을 확인하고 한 일을 로그에 남긴다. 관리자 서버 액션의 첫 줄에서 부른다 */
export const adminDid = async (action: string, target = "", detail = "") => {
  const me = await requireAdmin();
  await audit(adminActor(me), action, target, detail);
  return me;
};

const VIEW_DEDUP_MS = 10 * 60_000;
/**
 * 관리자가 개인정보 전체가 보이는 상세 화면을 열었다는 기록. target 은 '회원 홍길동' 처럼 종류+이름.
 * 같은 관리자가 같은 대상을 10분 안에 다시 열면 한 건으로 친다.
 */
export const logView = async (me: Admin, target: string, detail = "") => {
  const since = new Date(Date.now() - VIEW_DEDUP_MS).toISOString().slice(0, 19).replace("T", " ");
  const recent = await rawDb().prepare(
    "SELECT 1 FROM audit_log WHERE actor_kind = 'admin' AND actor_id = ? AND action = 'view' AND target = ? AND at > ?",
  ).bind(String(me.id), target, since).first();
  if (!recent) await audit(adminActor(me), "view", target, detail);
};

export const ACTIONS: Record<string, string> = {
  view: "상세 열람", export: "내려받기", logout: "로그아웃",
  member_approve: "회원 승인", member_role: "회원 등급 변경", member_delete: "회원 삭제",
  instructor_edit: "강사 정보 변경", instructor_review: "강사 프로필 검토",
  content_add: "콘텐츠 등록", content_edit: "콘텐츠 수정", content_delete: "콘텐츠 삭제",
  inquiry_edit: "문의 처리", enrollment_edit: "수강 신청 처리",
  application_edit: "강사 지원 처리", payment_refund: "환불",
  marketing_send: "마케팅 발송", marketing_edit: "마케팅 설정 변경",
  settings_edit: "사이트 설정 변경", upload: "파일 올리기",
  signup: "회원가입", login: "로그인", login_fail: "로그인 실패", pw_reset_mail: "재설정 메일", pw_reset: "비밀번호 재설정", pw_change: "비밀번호 변경",
};
