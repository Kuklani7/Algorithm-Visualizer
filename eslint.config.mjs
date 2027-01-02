import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const config = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      "next-env.d.ts",
      "test-results/**",
      "playwright-report/**",
    ],
  },
  ...nextVitals,
  ...nextTypescript,
  prettier,
  {
    // Everything that computes must stay free of React, the DOM and app state.
    files: [
      "src/{algorithms,engine,strategies,compare,benchmark,counterexamples,learning,session,exercises,export,tutor,classroom,sync}/**",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["react", "react-dom", "@/components/*", "@/store/*", "@/hooks/*"] },
      ],
      "no-restricted-globals": ["error", "window", "document"],
    },
  },
];

export default config;
