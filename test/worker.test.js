import assert from "node:assert/strict";
import { test } from "node:test";
import { canonicalUrl } from "../worker/index.js";

test("www 는 keca.ai.kr 로 넘기고 경로와 쿼리는 그대로 둔다", () => {
  assert.equal(canonicalUrl("https://www.keca.ai.kr/programs?category=career"), "https://keca.ai.kr/programs?category=career");
  assert.equal(canonicalUrl("http://www.keca.ai.kr/"), "https://keca.ai.kr/");
});

test("그 밖의 주소는 넘기지 않는다", () => {
  assert.equal(canonicalUrl("https://keca.ai.kr/about"), null);
  assert.equal(canonicalUrl("https://keca-web.irum.workers.dev/"), null);
  assert.equal(canonicalUrl("https://www.keca.ai.kr.evil.example/"), null);
});
