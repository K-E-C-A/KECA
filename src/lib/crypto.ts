// 비밀번호 해시·토큰. cert.keca.ai.kr(Cert-System web/src/crypto.ts)과 같은 방식이다.
const enc = new TextEncoder();
const ITER = 100_000; // Workers 의 PBKDF2 상한

export const b64u = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

const pbkdf2 = async (pw: string, salt: Uint8Array, iter: number) => {
  const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations: iter }, key, 256));
};

export const hashPassword = async (pw: string) => {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITER}$${b64u(salt)}$${b64u(await pbkdf2(pw, salt, ITER))}`;
};

export const verifyPassword = async (pw: string, stored: string | null | undefined) => {
  const [alg, iter, salt, hash] = (stored ?? "").split("$");
  if (alg !== "pbkdf2" || !hash) {
    await pbkdf2(pw, new Uint8Array(16), ITER); // 계정이 없어도 같은 시간이 걸리게
    return false;
  }
  const got = await pbkdf2(pw, unb64u(salt), Number(iter));
  const want = unb64u(hash);
  let diff = got.length ^ want.length;
  for (let i = 0; i < got.length; i++) diff |= got[i] ^ want[i];
  return diff === 0;
};

export const randomToken = () => b64u(crypto.getRandomValues(new Uint8Array(32)));

export const sha256 = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

/** HMAC-SHA256 서명(base64url). 수신거부 링크처럼 로그인 없이 여는 주소를 위조하지 못하게 한다 */
export const hmac = async (secret: string, msg: string) => {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(await crypto.subtle.sign("HMAC", key, enc.encode(msg)));
};

/** 길이가 달라도 걸리는 시간이 같게 비교한다 */
export const safeEqual = (a: string, b: string) => {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
};

/** 비밀번호 규칙. 문제가 없으면 null */
export const passwordProblem = (pw: string, email: string, name: string) => {
  if (pw.length < 10) return "비밀번호는 10자 이상이어야 합니다.";
  const low = pw.toLowerCase();
  const local = email.split("@")[0].toLowerCase();
  if ((local.length >= 3 && low.includes(local)) || (name.length >= 2 && pw.includes(name))) return "비밀번호에 이메일이나 이름이 들어가면 안 됩니다.";
  return null;
};
