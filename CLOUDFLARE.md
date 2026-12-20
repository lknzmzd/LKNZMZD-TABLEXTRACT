# Publish TableXtract with Cloudflare Pages

The website is ready for Cloudflare Pages. **Version 1.4.0 opens the bundled site** when someone clicks **Website** in the extension. You can try it before configuring DNS. The proposed public address is `https://tablextract.lknzmzd.com`. This repository has no production deployment credentials and makes no DNS changes.

## Deploy the complete website

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/tree/main/website)

For a new standalone Worker, use the button above. It creates a separate repository from the website folder. For automatic updates from this repository, follow Option A or use the [prebuilt Git settings](website/README.md). Both routes serve the same files. The hosted site includes a file converter, full exporter, documentation and Cloudflare setup page. The bundled offline tab remains unchanged.

## Choose a deployment method

Use **GitHub integration** for ongoing updates to this repository. Use **Direct Upload** for a one-time manual deployment or a separate test project. Cloudflare treats them as different project types. Switching methods can require a new project.

| File | Destination |
| --- | --- |
| [TableXtract-Cloudflare.zip](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-Cloudflare.zip) | Cloudflare Pages Direct Upload. Contains `index.html` at the root and a copy of the tested Chrome ZIP. |
| [TableXtract-1.4.0-Chrome.zip](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-1.4.0-Chrome.zip) | The Chrome Web Store Developer Dashboard, or extract it locally for desktop Chrome. |
| [TableXtract-1.4.0-Store-Kit.zip](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-1.4.0-Store-Kit.zip) | Publisher materials. Keep this archive out of both upload forms. |

## Option A · Connect GitHub

1. Open [Workers & Pages](https://dash.cloudflare.com/). Choose **Create application**, follow the **Pages** link, then import an existing Git repository.
2. Connect GitHub. Give Cloudflare access to **lknzmzd/LKNZMZD-TABLEXTRACT** and select that repository.
3. Apply the settings below and deploy. Cloudflare installs the locked dependencies. If you have disabled automatic dependency installation, use `npm ci && npm run site:build` for the build command.
4. Save the exact `pages.dev` address shown by Cloudflare. Project names can receive a suffix. Check the deployment before adding a custom domain.

| Setting | Value |
| --- | --- |
| Suggested project name | `lknzmzd-tablextract` |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Leave blank for the repository root |
| Build command | `npm run site:build` |
| **Build output directory** | **`cloudflare`** |
| Node version | Set `NODE_VERSION` to `24` in production and preview builds |
| Secrets, API tokens, bindings | None |

The output directory contains only the public website and verified Chrome installer. The `dist` directory holds the browser extension. The `website` directory holds templates and prebuilt assets. Use `cloudflare` for the build described above or `website/public` for a prebuilt static site.

A push to the production branch can update the public site automatically. Check preview deployments before merging. The repository's GitHub Actions verify archives and run Chrome tests independently of Cloudflare builds.

## Option B · Upload the ZIP

1. Download the **Cloudflare ZIP** above and verify its SHA-256 against [downloads/SHA256SUMS](downloads/SHA256SUMS).
2. In [Workers & Pages](https://dash.cloudflare.com/), create a Pages application using the drag-and-drop upload option. Choose a project name.
3. Drop the ZIP directly into the dashboard and deploy. If you extract it first, upload the directory containing `index.html` and `_headers`. Keep the nested Chrome ZIP intact.
4. For later uploads use **Create deployment** on this Pages project. Confirm the production or preview target before deploying.

## Check the site

Open the assigned HTTPS address in a signed-out browser. The paths below should work directly, including after refresh.

| Path | Check |
| --- | --- |
| `/` | Choose Excel, CSV, JSON and TSV in the sample. Open the downloads. Try **Paste a table** with invented rows, then **Reset sample**. |
| `/convert/` | Import UTF-8 CSV or TSV and choose **Open in web app** to pass it directly to another tab. |
| `/app/` | Select a sample, filter rows and download a workbook. |
| `/docs/` and `/cloudflare/` | Check user and hosting guides and the deployment buttons. |
| `/install` | Download the Chrome ZIP. Verify the version and compare it with the repository checksum. |
| `/support` | Confirm the troubleshooting guide and GitHub issue link. Never put sensitive data in a public issue. |
| `/privacy` | Verify that the policy is readable without a login or JavaScript. |
| `/missing/tablextract-page` | Expect the custom 404 with a working return link. |

For a repeatable check from the repository root, use Node 24 and substitute the actual deployment URL for the example below. The checker verifies the version, pages, security headers, script, stylesheet, font, mark, installer bytes, checksums and 404. It rejects redirects, so pass the final origin.

```sh
npm ci
npm run site:build
npm run site:verify -- https://tablextract.lknzmzd.com
```

For a local test before publishing, run the following in one terminal after building. Wrangler 4.176.0 was used for the 1.4.0 checks.

```sh
npx wrangler@4.176.0 pages dev cloudflare --ip 127.0.0.1 --port 8788
```

In another terminal, run the deployment check and the browser tests. Without `SITE_TEST_ORIGIN`, the tests serve the ZIP locally.

```sh
npm run site:verify -- http://127.0.0.1:8788
npx playwright install chromium
SITE_TEST_ORIGIN=http://127.0.0.1:8788 npm run test:site
```

## Connect the custom domain

1. Verify control of `lknzmzd.com` and confirm that `tablextract` is available. If an existing DNS record serves another application, leave it in place until the owner decides how to proceed.
2. Open the deployed Pages project, select **Custom domains** and start setup for `tablextract.lknzmzd.com`. Associate the hostname with this project before configuring a CNAME.
3. If the zone is managed by Cloudflare, review the proposed DNS change in the setup flow. For external DNS, create a CNAME with name `tablextract` and target the exact project hostname assigned by Pages, without a scheme or path. The apex and other subdomains can stay unchanged.
4. Wait for the custom domain to become active with a valid certificate. Repeat the checks above over HTTPS. Public help and policy pages must remain reachable without an account.

## Activate the online Website button

The [link settings](website/links.json) are compiled into the product. They are never downloaded at runtime. The toolbar still opens the picker. The **Website** button in the panel opens just one new tab and preserves the preview. Neither mode sends a source URL, table, filter or file name. The extension adds no site permissions. Only the public site receives a normal browser visit in hosted mode.

1. Once the custom domain passes the checks, set `useHostedSite` to `true`. The current origin is pinned to `https://tablextract.lknzmzd.com` in [the build](scripts/site.mjs). If you choose a different domain, review the allowed origin and the link settings together.
2. Update the version in the manifest, package and lockfile. Update the privacy policy, support text and store disclosures to describe the hosted navigation. Build a new extension, test the Website button, refresh the store kit and release it following the [release checks](README.md#rebuild-the-store-kit). Existing 1.4.0 installations keep the offline button until updated.
3. After the site is public, set the Chrome Web Store homepage to the verified root, support to `/support` and privacy policy to `/privacy`, using full HTTPS URLs. Keep the GitHub policy accessible for older listings.
4. When a Chrome Web Store listing is live, set `storeId` to the 32-character item ID from its public URL. Leave it empty before publication. This changes **Get for Chrome** on the hosted site to the store listing. The install guide keeps the manual download available. Rebuild the Pages ZIP, replace its checked copy in `downloads/`, update the checksum inventory and deploy. A change to this hosted link alone requires no extension update.

For a new version, run `npm run package` first. Copy the Chrome ZIP into `downloads/` under its versioned name and update `downloads/SHA256SUMS` before `npm run site:build`. The site build rejects a missing, mismatched or unverified installer. Copy the complete `release/TableXtract-Cloudflare.zip` and the versioned base archive to `downloads/` and refresh the checksums again. Include the rebuilt `website/public/` tree for Workers and prebuilt deployments. Keep the build, QA evidence, versioned archives and checksums in the same commit.

## Privacy and recovery

The website uses static HTML, local assets and the same export code as the extension. Pasted cells are handled as text. No API, remote scripts, analytics or file uploads are required. The [headers](website/_headers) block script connections, framing and referrers. Leave third-party script injection and analytics disabled unless the implementation and privacy disclosures are reviewed. The hosting provider still handles ordinary web requests.

- **Blank page or missing styling** — Verify the output directory, root-level `index.html`, `site.js`, `site.css` and `_headers`. Check the build logs for the correct release.
- **ZIP mismatch** — Stop distribution. Compare the public download with the GitHub checksum, check the deployed commit and rebuild from the tested files.
- **Custom domain error** — Test the assigned Pages URL, confirm the Pages hostname association, DNS target and certificate status.
- **Rollback** — In the Pages project's **Deployments** list, choose a previous working production deployment and **Rollback to this deployment**. Verify that version against its original commit. Correct the Git branch before the next automatic deployment. A site rollback leaves installed extensions unchanged.

## Official references

[Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Node version](https://developers.cloudflare.com/pages/configuration/build-image/) · [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [Headers](https://developers.cloudflare.com/pages/configuration/headers/) · [Route behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/) · [Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/) · [Chrome tabs](https://developer.chrome.com/docs/extensions/reference/api/tabs)
