// 개인정보 가리기. cert.keca.ai.kr(Cert-System web/src/privacy.ts)과 같은 규칙이다.
// 목록 화면에서는 가린 값만 내려보내고, 전체 값은 상세 화면에서만 보여 주며 열람 기록을 남긴다.

/**
 * hotelkingkim@naver.com → hot*********@naver.com
 * 아이디 앞쪽을 최대 3자(아이디의 1/3 이하)만 보이고 나머지는 * 로. 아이디가 1~3자면 모두 가린다.
 * 어떤 길이든 최소 3자는 가려진다. 도메인은 그대로.
 */
export const maskEmail = <T extends string | null | undefined>(email: T): T => {
  if (!email) return email;
  const at = email.lastIndexOf("@");
  const id = Array.from(at < 0 ? email : email.slice(0, at));
  const keep = Math.min(3, Math.floor((id.length - 1) / 3));
  return (id.slice(0, keep).join("") + "*".repeat(Math.max(3, id.length - keep)) + (at < 0 ? "" : email.slice(at))) as T;
};

/** 문장 안에 들어간 이메일을 모두 가린다 */
export const maskEmails = (text: string | null | undefined) =>
  (text ?? "").replace(/[^\s@(),<>"']+@[^\s@(),<>"']+/g, (m) => maskEmail(m));

/** 1990-01-02 → 1990-**-** (연도만 남김) */
export const maskBirth = <T extends string | null | undefined>(birth: T): T => {
  if (!birth) return birth;
  const keep = /^\d{4}/.test(birth) ? 4 : 0;
  return (birth.slice(0, keep) + birth.slice(keep).replace(/\d/g, "*")) as T;
};

/** 010-1234-5678 → 010-****-5678. 뒤 4자리만 남긴다 */
export const maskPhone = <T extends string | null | undefined>(phone: T): T => {
  if (!phone) return phone;
  const digits = phone.replace(/\D/g, "").length;
  let seen = 0;
  return phone.replace(/\d/g, (d) => {
    seen++;
    return seen <= 3 || seen > digits - 4 ? d : "*";
  }) as T;
};

/** 목록에 내려보낼 회원 정보: 이메일·전화번호를 가린다 */
export const maskMember = <T extends { email?: string | null; phone?: string | null }>(m: T): T => ({
  ...m,
  email: maskEmail(m.email),
  phone: maskPhone(m.phone),
});
