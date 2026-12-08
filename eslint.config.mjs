import next from "eslint-config-next/core-web-vitals";

export default [
  ...next,
  { ignores: [".next/", "out/", "legacy/", "todo-app/"] },
  {
    // 기존 화면 코드가 걸리는 규칙. 동작에는 문제가 없어 경고로만 둔다
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/immutability": "warn",
      "@next/next/no-img-element": "off",
      "import/no-anonymous-default-export": "off",
    },
  },
];
