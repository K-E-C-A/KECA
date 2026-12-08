// D1 위에 얹은 작은 쿼리 빌더.
// 기존 화면 코드의 호출 문법(from().select().eq()… → { data, error, count })을 그대로 받도록 만들었다.
// 지원 범위는 이 저장소가 실제로 쓰는 것뿐이다. 새 문법이 필요하면 SQL 을 직접 쓰는 편이 낫다(rawDb()).
//
// 주의: 이 계층에는 권한 검사가 없다(예전 Supabase RLS 가 하던 일). 권한은 호출하는 쪽에서
// requireAdmin()/requireUser() (src/lib/auth.ts)로 먼저 확인해야 한다.
import { env } from "cloudflare:workers";

type Row = Record<string, unknown>;
export type DbError = { message: string; code?: string };
export type DbResult<T = any> = { data: T; error: DbError | null; count: number | null };

const BOOL_COLS = new Set([
  "is_profile_public", "is_instructor", "marketing_email_agreed", "marketing_sms_agreed", "marketing_kakao_agreed",
  "is_active", "is_featured", "is_primary", "is_pinned", "is_online", "is_read", "is_result_read",
]);
const JSON_COLS = new Set([
  "specialties", "curriculum", "learning_outcomes", "features", "document_urls", "metadata",
  "kakao_buttons", "variables", "filter_criteria", "member_ids",
]);
const isJsonCol = (table: string, col: string) => JSON_COLS.has(col) || (table === "site_settings" && col === "value");

/** 앱이 id 를 만들어 넣는 표 (site_settings 는 key 가 기본키, audit_log 는 자동 증가) */
const NO_UUID = new Set(["site_settings", "audit_log", "user_auth", "session", "token"]);

/** 끼워 읽기(embed)용 관계: REL[표][대상] = [외래키 컬럼, 부모 표] */
const REL: Record<string, Record<string, [string, string]>> = {
  programs: { categories: ["category_id", "categories"] },
  lectures: { categories: ["category_id", "categories"] },
  program_instructors: { profiles: ["instructor_id", "profiles"], programs: ["program_id", "programs"] },
  instructor_categories: { profiles: ["instructor_id", "profiles"] },
  payments: { profiles: ["user_id", "profiles"] },
  enrollments: { programs: ["program_id", "programs"], profiles: ["user_id", "profiles"] },
  applications: { profiles: ["applicant_id", "profiles"], applicant_id: ["applicant_id", "profiles"], lectures: ["lecture_id", "lectures"] },
  application_status_history: { profiles: ["changed_by", "profiles"] },
  marketing_send_logs: { recipient_id: ["recipient_id", "profiles"] },
};

const IDENT = /^[a-z_][a-z0-9_]*$/;
/** 컬럼·표 이름은 SQL 에 그대로 들어가므로 영문 소문자·숫자·밑줄만 허용한다 (서버 액션이 받은 키가 여기로 온다) */
const ident = (name: string) => {
  if (!IDENT.test(name)) throw new Error(`허용되지 않는 이름: ${name}`);
  return name;
};

const encode = (table: string, col: string, v: unknown) => {
  if (v === undefined || v === null) return null;
  if (isJsonCol(table, col)) return JSON.stringify(v);
  if (typeof v === "boolean") return v ? 1 : 0;
  if (typeof v === "object") return JSON.stringify(v);
  return v;
};

const decode = (table: string, row: Row | null) => {
  if (!row) return row;
  for (const k of Object.keys(row)) {
    const v = row[k];
    if (v === null) continue;
    if (BOOL_COLS.has(k)) row[k] = !!v;
    else if (isJsonCol(table, k) && typeof v === "string") {
      try { row[k] = JSON.parse(v); } catch { /* JSON 이 아니면 문자열 그대로 */ }
    }
  }
  return row;
};

type Embed = { key: string; target: string; cols: string; embeds: Embed[] };

/** "*, lecture:lectures(id, title), profiles(*)" → 컬럼 목록과 끼워 읽기 목록 */
const parseSelect = (sel: string): { cols: string; embeds: Embed[] } => {
  const parts: string[] = [];
  let depth = 0, cur = "";
  for (const ch of sel) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  const cols: string[] = [];
  const embeds: Embed[] = [];
  for (const raw of parts) {
    const p = raw.trim();
    const m = p.match(/^(?:([a-z_]+):)?([a-z_]+)\((.*)\)$/s);
    if (m) {
      const inner = parseSelect(m[3]);
      embeds.push({ key: m[1] ?? m[2], target: m[2], cols: inner.cols, embeds: inner.embeds });
    } else cols.push(p === "*" ? "*" : ident(p));
  }
  return { cols: cols.length ? cols.join(", ") : "*", embeds };
};

const db = () => (env as unknown as { DB: D1Database }).DB;

/** 부모 행을 한 번에 읽어 붙인다 (행마다 따로 읽지 않는다) */
const attach = async (table: string, rows: Row[], embeds: Embed[]) => {
  for (const e of embeds) {
    const rel = REL[table]?.[e.target];
    if (!rel) throw new Error(`관계를 모릅니다: ${table} → ${e.target}`);
    const [fk, parent] = rel;
    const ids = [...new Set(rows.map((r) => r[fk]).filter((v) => v != null))];
    const byId = new Map<unknown, Row>();
    if (ids.length) {
      const cols = e.cols === "*" || /(^|, )id(,|$)/.test(e.cols) ? e.cols : `id, ${e.cols}`;
      const res = await db().prepare(`SELECT ${cols} FROM ${ident(parent)} WHERE id IN (SELECT value FROM json_each(?))`)
        .bind(JSON.stringify(ids)).all<Row>();
      const parents = res.results.map((r) => decode(parent, r)!);
      if (e.embeds.length) await attach(parent, parents, e.embeds);
      for (const p of parents) byId.set(p.id, p);
    }
    for (const r of rows) r[e.key] = byId.get(r[fk]) ?? null;
  }
};

type Filter = { sql: string; args: unknown[] };

class Query implements PromiseLike<DbResult> {
  private op: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private sel = "*";
  private returning = false;
  private head = false;
  private wantCount = false;
  private filters: Filter[] = [];
  private embedFilters: { key: string; col: string; val: unknown }[] = [];
  private orders: string[] = [];
  private lim: number | null = null;
  private off: number | null = null;
  private one: "single" | "maybe" | null = null;
  private payload: Row[] = [];
  private conflict = "id";

  constructor(private table: string) { ident(table); }

  select(sel = "*", opts?: { count?: "exact"; head?: boolean }) {
    if (this.op === "select") {
      this.sel = sel;
      this.wantCount = !!opts?.count;
      this.head = !!opts?.head;
    } else {
      this.returning = true; // insert().select() / update().select()
      this.sel = sel;
    }
    return this;
  }
  insert(rows: Row | Row[]) { this.op = "insert"; this.payload = Array.isArray(rows) ? rows : [rows]; return this; }
  upsert(rows: Row | Row[], opts?: { onConflict?: string }) {
    this.op = "upsert"; this.payload = Array.isArray(rows) ? rows : [rows];
    if (opts?.onConflict) this.conflict = ident(opts.onConflict);
    return this;
  }
  update(row: Row) { this.op = "update"; this.payload = [row]; return this; }
  delete() { this.op = "delete"; return this; }

  private cmp(col: string, op: string, val: unknown) {
    if (col.includes(".")) { // 끼워 읽은 부모의 컬럼으로 거르기: 안 맞으면 부모를 null 로 만든다
      const [key, c] = col.split(".");
      this.embedFilters.push({ key, col: ident(c), val });
      return this;
    }
    this.filters.push({ sql: `${ident(col)} ${op} ?`, args: [encode(this.table, col, val)] });
    return this;
  }
  eq(col: string, val: unknown) { return this.cmp(col, "=", val); }
  neq(col: string, val: unknown) { return this.cmp(col, "!=", val); }
  gt(col: string, val: unknown) { return this.cmp(col, ">", val); }
  gte(col: string, val: unknown) { return this.cmp(col, ">=", val); }
  lt(col: string, val: unknown) { return this.cmp(col, "<", val); }
  lte(col: string, val: unknown) { return this.cmp(col, "<=", val); }
  /** SQLite 의 LIKE 는 영문 대소문자를 구분하지 않는다 */
  ilike(col: string, pattern: string) { return this.cmp(col, "LIKE", pattern); }
  like(col: string, pattern: string) { return this.cmp(col, "LIKE", pattern); }
  in(col: string, vals: unknown[]) {
    // 값이 많아도 바인딩 한 개로 끝나게 json_each 를 쓴다 (D1 은 쿼리당 바인딩 100개 제한)
    this.filters.push({ sql: `${ident(col)} IN (SELECT value FROM json_each(?))`, args: [JSON.stringify(vals)] });
    return this;
  }
  is(col: string, val: null) {
    if (val !== null) throw new Error("is() 는 null 만 지원합니다");
    this.filters.push({ sql: `${ident(col)} IS NULL`, args: [] });
    return this;
  }
  not(col: string, op: "is" | "in", val: null | string | unknown[]) {
    if (op === "is" && val === null) this.filters.push({ sql: `${ident(col)} IS NOT NULL`, args: [] });
    else if (op === "in") {
      const list = Array.isArray(val) ? val : String(val).replace(/^\(|\)$/g, "").split(",").filter(Boolean);
      this.filters.push({ sql: `${ident(col)} NOT IN (SELECT value FROM json_each(?))`, args: [JSON.stringify(list)] });
    } else throw new Error(`not(${op}) 는 지원하지 않습니다`);
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push(`${ident(col)} ${opts?.ascending === false ? "DESC" : "ASC"}`);
    return this;
  }
  limit(n: number) { this.lim = n; return this; }
  range(from: number, to: number) { this.off = from; this.lim = to - from + 1; return this; }
  single() { this.one = "single"; return this; }
  maybeSingle() { this.one = "maybe"; return this; }

  private where() {
    return {
      sql: this.filters.length ? ` WHERE ${this.filters.map((f) => f.sql).join(" AND ")}` : "",
      args: this.filters.flatMap((f) => f.args),
    };
  }

  private async run(): Promise<DbResult> {
    const t = this.table;
    const { cols, embeds } = parseSelect(this.sel);
    const w = this.where();
    let rows: Row[] = [];
    let count: number | null = null;

    if (this.op === "select") {
      if (this.wantCount) {
        count = (await db().prepare(`SELECT COUNT(*) n FROM ${t}${w.sql}`).bind(...w.args).first<number>("n")) ?? 0;
        if (this.head) return { data: null, error: null, count };
      }
      let sql = `SELECT ${cols === "*" ? "*" : cols + this.fkCols(embeds, cols)} FROM ${t}${w.sql}`;
      if (this.orders.length) sql += ` ORDER BY ${this.orders.join(", ")}`;
      if (this.lim != null) sql += ` LIMIT ${Number(this.lim)}`;
      if (this.off != null) sql += ` OFFSET ${Number(this.off)}`;
      rows = (await db().prepare(sql).bind(...w.args).all<Row>()).results;
    } else if (this.op === "insert" || this.op === "upsert") {
      if (!this.payload.length) return { data: this.returning ? [] : null, error: null, count: null };
      const stmts = this.payload.map((raw) => {
        const row: Row = { ...raw };
        if (!NO_UUID.has(t) && row.id == null) row.id = crypto.randomUUID();
        const keys = Object.keys(row).filter((k) => row[k] !== undefined).map(ident);
        let sql = `INSERT INTO ${t} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`;
        if (this.op === "upsert") {
          const set = keys.filter((k) => k !== this.conflict).map((k) => `${k} = excluded.${k}`).join(", ");
          sql += ` ON CONFLICT(${this.conflict}) DO ${set ? `UPDATE SET ${set}` : "NOTHING"}`;
        }
        return db().prepare(sql + " RETURNING *").bind(...keys.map((k) => encode(t, k, row[k])));
      });
      rows = (await db().batch<Row>(stmts)).flatMap((r) => r.results);
    } else if (this.op === "update") {
      const row = this.payload[0];
      const keys = Object.keys(row).filter((k) => row[k] !== undefined).map(ident);
      if (!keys.length) return { data: null, error: null, count: null };
      if (!w.sql) throw new Error("조건 없는 update 는 막았습니다");
      rows = (await db().prepare(`UPDATE ${t} SET ${keys.map((k) => `${k} = ?`).join(", ")}${w.sql} RETURNING *`)
        .bind(...keys.map((k) => encode(t, k, row[k])), ...w.args).all<Row>()).results;
    } else {
      if (!w.sql) throw new Error("조건 없는 delete 는 막았습니다");
      rows = (await db().prepare(`DELETE FROM ${t}${w.sql} RETURNING *`).bind(...w.args).all<Row>()).results;
    }

    const wantRows = this.op === "select" || this.returning;
    if (!wantRows) return { data: null, error: null, count };
    rows.forEach((r) => decode(t, r));
    if (embeds.length) await attach(t, rows, embeds);
    for (const f of this.embedFilters) {
      for (const r of rows) {
        const parent = r[f.key] as Row | null;
        if (parent && parent[f.col] !== f.val) r[f.key] = null;
      }
    }
    if (this.one) {
      if (rows.length === 1) return { data: rows[0], error: null, count };
      if (rows.length === 0 && this.one === "maybe") return { data: null, error: null, count };
      return { data: null, error: { message: rows.length ? "여러 행이 나왔습니다" : "행이 없습니다", code: "PGRST116" }, count };
    }
    return { data: rows, error: null, count };
  }

  /** 컬럼을 골라 읽을 때 끼워 읽기에 필요한 외래키가 빠지지 않게 덧붙인다 */
  private fkCols(embeds: Embed[], cols: string) {
    const have = new Set(cols.split(", "));
    const need = embeds.map((e) => REL[this.table]?.[e.target]?.[0]).filter((c): c is string => !!c && !have.has(c));
    return need.length ? ", " + [...new Set(need)].join(", ") : "";
  }

  then<A = DbResult, B = never>(ok?: ((v: DbResult) => A | PromiseLike<A>) | null, fail?: ((e: unknown) => B | PromiseLike<B>) | null): PromiseLike<A | B> {
    return this.run()
      .catch((e): DbResult => {
        console.error(`[db] ${this.table} ${this.op} 실패:`, e);
        return { data: null, error: { message: (e as Error).message ?? String(e) }, count: null };
      })
      .then(ok, fail);
  }
}

export const getDb = () => ({ from: (table: string) => new Query(table) });

/** SQL 을 직접 쓸 때 */
export const rawDb = db;

export const nowIso = () => new Date().toISOString();
