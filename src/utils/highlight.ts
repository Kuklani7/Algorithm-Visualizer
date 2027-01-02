/** A small tokenizer for the reference code. It only has to be right for the files it is shown. */
export type TokenKind = "plain" | "keyword" | "comment" | "string" | "number";
export interface Token {
  readonly kind: TokenKind;
  readonly text: string;
}
export type CodeLanguage = "java" | "python" | "cpp" | "typescript";

const words = (text: string) => new Set(text.split(" "));
const C_LIKE =
  "break case class const continue default do else enum false for if int new null private public return static switch this throw true try catch void while final";
const KEYWORDS: Readonly<Record<CodeLanguage, ReadonlySet<string>>> = {
  java: words(
    `${C_LIKE} boolean byte char double extends implements import instanceof interface long record var package`,
  ),
  cpp: words(
    `${C_LIKE} auto bool char constexpr delete double explicit include long namespace nullptr operator size_t std struct template typename unsigned using`,
  ),
  typescript: words(
    `${C_LIKE} as export extends function implements import interface let number of readonly string boolean type undefined in typeof from`,
  ),
  python: words(
    "and as assert break class continue def del elif else except False finally for from if import in is lambda None nonlocal not or pass raise return self True try while with yield",
  ),
};
const PYTHON =
  /("""[\s\S]*?"""|'''[\s\S]*?'''|#.*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d[\w.]*)|([A-Za-z_]\w*)/g;
const OTHERS =
  /(\/\*[\s\S]*?\*\/|\/\/.*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d[\w.]*)|([A-Za-z_$][\w$]*)/g;

/** The tokens of every line. Joining their texts gives the code again. */
export function highlight(code: string, language: CodeLanguage): readonly (readonly Token[])[] {
  const lines: Token[][] = [[]];
  const push = (kind: TokenKind, text: string) =>
    text.split("\n").forEach((part, i) => {
      if (i > 0) lines.push([]);
      if (part) lines.at(-1)?.push({ kind, text: part });
    });
  let at = 0;
  for (const match of code.matchAll(language === "python" ? PYTHON : OTHERS)) {
    push("plain", code.slice(at, match.index));
    const [text, comment, string, number] = match;
    push(
      comment
        ? "comment"
        : string
          ? "string"
          : number
            ? "number"
            : KEYWORDS[language].has(text)
              ? "keyword"
              : "plain",
      text,
    );
    at = match.index + text.length;
  }
  push("plain", code.slice(at));
  return lines;
}
