/** Response headers. Only pages below /embed may be shown inside other websites. */
interface Header {
  readonly key: string;
  readonly value: string;
}

/**
 * Inline scripts have to be allowed: pages are built ahead of time, so they cannot carry a
 * nonce. Scripts from other origins stay blocked.
 */
function contentSecurityPolicy(frameAncestors: string, isDevelopment: boolean): string {
  const connect = ["'self'"];
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabase && URL.canParse(supabase)) {
    const { host } = new URL(supabase);
    connect.push(`https://${host}`, `wss://${host}`);
  }
  if (isDevelopment) connect.push("ws:");
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${connect.join(" ")}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    `frame-ancestors ${frameAncestors}`,
  ].join("; ");
}

export function securityHeaders(isDevelopment: boolean) {
  const common: Header[] = [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  ];
  return [
    {
      source: "/((?!embed/).*)",
      headers: [
        ...common,
        { key: "X-Frame-Options", value: "DENY" },
        {
          key: "Content-Security-Policy",
          value: contentSecurityPolicy("'none'", isDevelopment),
        },
      ],
    },
    {
      source: "/embed/:algorithm",
      headers: [
        ...common,
        { key: "Content-Security-Policy", value: contentSecurityPolicy("*", isDevelopment) },
      ],
    },
  ];
}
