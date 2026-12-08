// 정적 사이트(out/)를 그대로 내보내는 Worker. 하는 일은 주소를 하나로 맞추는 것뿐이다.
// keca.ai.kr 로 들어오면 대표 주소 www.keca.ai.kr 로 넘긴다 (경로와 쿼리는 그대로).

/** 넘길 주소. 넘길 필요가 없으면 null */
export const canonicalUrl = (requestUrl) => {
  const url = new URL(requestUrl);
  if (url.hostname !== "keca.ai.kr") return null;
  url.hostname = "www.keca.ai.kr";
  url.protocol = "https:";
  return url.toString();
};

export default {
  fetch(request, env) {
    const to = canonicalUrl(request.url);
    return to ? Response.redirect(to, 301) : env.ASSETS.fetch(request);
  },
};
