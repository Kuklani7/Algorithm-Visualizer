# Deploying to Vercel

The site needs no environment variables, database or paid service.

1. Push the repository to GitHub.
2. Sign in at <https://vercel.com> and choose **Add New > Project**.
3. Import `Kuklani7/Algorithm-Visualizer`. Give the project its own name. It is separate from other
   projects in your account, such as a portfolio.
4. Keep the detected settings: framework **Next.js**, build command `npm run build`, default output. Choose
   Node.js 24 or 22 under **Settings > General** if another version is set.
5. Leave the environment variables empty for the first deployment. The optional ones are in
   [`.env.example`](../.env.example).
6. Choose **Deploy**. The build downloads the fonts and takes one to two minutes.
7. Open the address you are given and go through the list below.
8. Optional: add a domain under **Settings > Domains**. Canonical addresses, link previews and the sitemap
   use the production domain of the project. Set `NEXT_PUBLIC_SITE_URL` to use another one, and deploy
   again.
9. Every push to `main` is deployed. Other branches and pull requests get their own preview address.
10. To undo a deployment, open **Deployments**, choose an earlier one and use **Promote to Production** or
    **Instant Rollback**.

## After the first deployment

- [ ] The start page, the playground and one algorithm page work
- [ ] A shared link opens in a private window
- [ ] A benchmark finishes
- [ ] `/embed/bfs` can be shown in another page, and `/playground` cannot
- [ ] `/sitemap.xml` lists addresses with your domain
- [ ] The preview of a link looks right, for example in a message to yourself
- [ ] The site can be installed, and an opened page works without a connection

## Problems

| Symptom                              | Cause                                                                                                                   |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| The build fails while loading fonts  | No access to Google Fonts. Start the build again                                                                        |
| The sitemap is empty                 | The origin is unknown. System environment variables are turned off in the project, or `NEXT_PUBLIC_SITE_URL` is missing |
| A change of a variable has no effect | Variables with `NEXT_PUBLIC_` are read when building. Deploy again                                                      |
| An old version is shown              | The service worker offers the new version in a message. Choose **Reload**                                               |
