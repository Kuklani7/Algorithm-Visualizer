# Security and privacy

AlgoScope has no server state by default: pages are static, and inputs stay in the browser. The main risks
are data from links, files and other websites.

| Risk                              | Protection                                                                                                     |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Harmful links and files           | Limits on size, zod schemas, and the checks of every input field. See [session-sharing.md](session-sharing.md) |
| Script injection                  | React escapes all text. Exported SVG and HTML are escaped by `escapeXml`, and tested                           |
| Running foreign code              | There is none. Exercises are data, and reference code is only shown                                            |
| Formulas in CSV files             | Cells that start with a formula character are neutralized                                                      |
| Being framed by another site      | `X-Frame-Options: DENY` and `frame-ancestors 'none'`, except for `/embed/<algorithm>`                          |
| Messages between tabs and devices | Checked by a schema. Late and foreign messages are ignored                                                     |
| Secrets                           | Only the tutor has one. It is read on the server and never sent to the browser                                 |

`src/security-headers.ts` sets the headers, including the content security policy. Scripts may only come
from the site itself. Inline scripts have to be allowed, because pages are built ahead of time and cannot
carry a nonce; that makes the policy weaker than it could be.

## Optional parts

- **Supabase:** row level security limits every row to its owner. The browser only has the public key. See
  [supabase-setup.md](supabase-setup.md).
- **Classroom:** whoever knows the code of a room can send messages to it, and could pretend to be another
  student or the leader. Rooms hold no personal data apart from the names people choose. Do not use them for
  graded work.
- **Tutor:** see [ai-tutor-setup.md](ai-tutor-setup.md).
- **Analytics:** addresses are sent without the query and the fragment. See [analytics.md](analytics.md).

`npm audit` reported no known vulnerabilities on 2027-01-02. To report a problem, see
[SECURITY.md](../SECURITY.md).
