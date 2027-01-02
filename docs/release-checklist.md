# Release checklist

| Area          | Requirement                                                 | Status                                     |
| ------------- | ----------------------------------------------------------- | ------------------------------------------ |
| Correctness   | Every entry agrees with an independent solution             | Done                                       |
| Correctness   | Reference code passes its tests in four languages           | Done                                       |
| Quality       | Types, lint, format, unit tests, build                      | Done                                       |
| Quality       | Browser tests, including ten journeys                       | Done, in Chrome                            |
| Interface     | No overflow from 320 to 1920 pixels                         | Done                                       |
| Accessibility | Automatic checks and a journey with the keyboard            | Done                                       |
| Accessibility | Test with a screen reader                                   | **Open**                                   |
| Browsers      | Firefox, Safari, real phones                                | **Open**                                   |
| Performance   | Measured on the production build                            | Done, locally                              |
| Security      | Headers, checked input, no secrets in the code, `npm audit` | Done                                       |
| Privacy       | Page describes what is active                               | Done                                       |
| Offline       | Opened pages work, others say so                            | Done                                       |
| Search        | Titles, descriptions, previews, sitemap, robots             | Done. Absolute addresses need the domain   |
| Documentation | README, setup guides, limits                                | Done                                       |
| Deployment    | Site on Vercel, checks in `vercel-deployment.md`            | **Open**, needs the owner's account        |
| Optional      | Supabase, classroom across devices, tutor, statistics       | Off. **Not tested with the real services** |
| Legal         | License                                                     | **Open**, the owner has to choose          |

## Before each release

1. `npm run format:check`, `npm run typecheck`, `npm run lint`, `npm test`
2. `npm run test:e2e`, which also builds
3. After visual changes: `node scripts/make-images.mjs` against the running site
4. Update `CHANGELOG.md` and the results in `PROGRESS.md`
5. Push, and wait for CI
6. Go through the list in [vercel-deployment.md](vercel-deployment.md)
