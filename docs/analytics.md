# Analytics

Off by default. Without it, no statistics are collected.

To count page views on Vercel, turn on **Web Analytics** in the project and set
`NEXT_PUBLIC_ANALYTICS=vercel`. Then build again.

Only the path of a page is sent. `withoutDetails` in `src/components/app/analytics.tsx` removes the query and
the fragment, so a shared input never reaches the statistics. A test checks this. Vercel Web Analytics uses no
cookies. The privacy page describes what is active.

To use another service, replace `PageViews` in that file, add its address to the content security policy in
`src/security-headers.ts`, and update the privacy page.
