# TableXtract on Cloudflare

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/tree/main/website)

[Open Cloudflare](https://dash.cloudflare.com/) · [Download the Pages ZIP](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-Cloudflare.zip) · [Verify checksums](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/blob/main/downloads/SHA256SUMS)

**For updates from the original repository, connect GitHub using the first option below.** The button starts a separate Worker and repository. For a one-time manual upload, use the ZIP. Choose one method per project.

The site includes the 1.4.0 homepage, install guide, privacy and support pages plus the file converter, full web app and documentation. It needs no database, upload endpoint, server code, API key or environment variables. Host at the root of a hostname. All paths start at `/`. For the source-build route and activation of the extension’s Website button, see the [launch guide](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/blob/main/CLOUDFLARE.md#activate-the-online-website-button).

## 1. Connect the existing repository for automatic updates

Open **Workers & Pages** in the [Cloudflare dashboard](https://dash.cloudflare.com/). Create a Worker from Git. Grant access to [lknzmzd/LKNZMZD-TABLEXTRACT](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT) and select it. Review these settings before deploying.

| Setting | Workers Builds | Pages with Git |
| --- | --- | --- |
| Production branch | `main` | `main` |
| Root directory | `website` | `website` |
| Name | `lknzmzd-tablextract` | Choose an available name |
| Build command | Leave empty | `exit 0` |
| Deploy command | `npx wrangler deploy` | Managed by Pages |
| Static output | `./public` from `wrangler.jsonc` | `public` |
| Framework preset | None | None |

For Workers, match the name in [wrangler.jsonc](wrangler.jsonc). The root must be **website**. The repository's top-level `public/` and `dist/` belong to the Chrome extension. If you use build watch paths, include `website/**`. Production deployments use the committed static files. The GitHub workflow verifies the package independently.

For Pages Git integration, create a Pages project and connect Git when you first create it. The Worker configuration only declares static assets. If Pages asks for an output folder, enter `public` relative to the selected root. Do not select an SPA fallback.

## 2. Deploy a standalone copy

Use the **Deploy to Cloudflare** button at the top. Cloudflare imports the public `website` directory as the root of a new repository. Sign in, review the target account, repository and Worker name, then approve deployment in Cloudflare. The repo contains everything needed to serve the prebuilt site. Future pushes to the original extension repository do not update a standalone copy. To refresh it, copy the new website files into the new repository or use the Git integration above for a separate project.

## 3. Upload the ZIP manually

Download [TableXtract-Cloudflare.zip](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-Cloudflare.zip). Open **Workers & Pages** and create a Pages project with Direct Upload. Drag the ZIP into the upload area, choose an available name and deploy. `index.html`, `404.html` and `_headers` are at the ZIP root. Use the website ZIP here. The Chrome ZIP is for extension installation only.

Repeat the upload for later versions. A Direct Upload Pages project cannot be converted to Git integration. Create a new Git-connected project if you want automatic deployments later.

## Connect a domain

1. Verify the default HTTPS address first. Use one available subdomain, for example `tablextract.lknzmzd.com` if you control that zone. This is a suggested name.
2. For Workers, open **Settings → Domains & Routes → Add → Custom Domain**. For Pages, open the project's **Custom domains** section and start setup there.
3. Review DNS records. Keep any existing service in place until you have a migration plan. Follow Cloudflare's instructions for the chosen hostname and wait for an active certificate.
4. Repeat the checks below on the final hostname. Only then use the public homepage, guide and privacy links in a store listing. The extension’s **Website** button still opens the bundled offline site until the hostname is verified and a new extension release enables hosted navigation. Do not use a private preview URL as the production address.

## Buttons and data flow

| Address or button | What happens |
| --- | --- |
| `/` | Paste spreadsheet rows or export sample sales to Excel, CSV, JSON or TSV. |
| `/convert/` | Open local UTF-8 CSV, TSV and TXT files, paste, copy TSV or export a sample. |
| **Open in web app** | After import, passes text and the header choice to a new tab on the same origin. Both pages verify the other window and exact origin. No table data enters a URL or server request. If blocked, open `/app/` and paste directly. |
| `/app/` | Full exporter with filtering, column selection, multiple worksheets, merge ranges and local presets. |
| **Get for Chrome** | Opens the install guide until a verified public Chrome Web Store ID is set. The ZIP is served locally. |
| `/install` and `/support` | Manual installation, checksums and troubleshooting. |
| `/docs/` | Installation, updates, limits and troubleshooting. |
| `/privacy` | Storage, deletion, permissions, hosting and the full extension policy. |
| `/cloudflare/` | Deployment, dashboard and ZIP buttons. |

The extension's toolbar button still starts capture on another webpage. The site has no standing access to browser tabs. The existing Chrome package and its permissions are unchanged. Table conversion works without a backend. Keep the included [headers](public/_headers) and avoid injecting analytics or third-party scripts into the exporter.

Edit [public/convert/links.js](public/convert/links.js) for support, repository, deployment and dashboard links. For a live Chrome Web Store listing, use the 32-character `storeId` in [links.json](links.json), then rebuild. Leave it empty before approval. The manual ZIP is always available at `/docs/#install`. Never place credentials in public files.

## Verify the deployment

- Visit all listed paths directly and reload each one. An unknown path should show the custom 404 page with HTTP status 404.
- Open **Convert a file** and paste the example below. Expect two data rows and two columns. Export all four formats and inspect the results. Click **Open in web app**, filter by Warsaw, then verify the preview and download. In the full workspace select **Shipments by hub** and check merged headings in Excel.
- Test the menu on a phone. Click **Get for Chrome** and verify the downloaded ZIP against the SHA-256 on the guide and the repository checksums.
- In browser developer tools, confirm that no table text goes into HTTP requests. Check that the home response has the intended content security policy, including `connect-src 'none'`. Browser extensions and hosting services can generate their own traffic.
- If a new release breaks the site, use the project's deployments view to restore a known-good deployment where available. Revert the corresponding website change in the connected repository so future builds retain the fix. For manual delivery, upload the previous verified ZIP.

```csv
City,Code
Bakı,001
Warsaw,012
```

## Maintain the release

These commands run in the **original repository root** with Node.js 24 and the lockfile. The standalone Worker already contains the output and needs no source build.

```sh
npm ci
npm run check
npm test
npm run site:build
npx playwright install chromium
npm run test:site
npm run test:website
```

The build verifies the existing Chrome ZIP against `downloads/SHA256SUMS`, generates the workspace from this release’s local demo and builds the site into both `website/public/` and `cloudflare/`. The unversioned `TableXtract-Cloudflare.zip` contains the complete site. The original versioned 1.4.0 Cloudflare archive remains available for reproducing the earlier release. For new releases, add the verified Chrome ZIP and its checksum first. Remove obsolete Chrome packages from `website/public/downloads/` before rebuilding.

After reviewing changes, refresh the Pages download and its checksum, then commit the site source, generated files and updated download together.

```sh
cp release/TableXtract-Cloudflare.zip downloads/
sed -i '/  downloads\/TableXtract-Cloudflare.zip$/d' downloads/SHA256SUMS
sha256sum downloads/TableXtract-Cloudflare.zip >> downloads/SHA256SUMS
sha256sum --check downloads/SHA256SUMS
```

For the shared extension and hosted templates, edit `website/home.html`, `layout.html`, `install.html`, `demo.ts` or `site.css`. The online additions live in `website/public/convert/`, `public/cloudflare/`, `public/docs/`, `public/navigation.css` and `public/app/connect.js`. The release scripts regenerate the other public assets, including the Chrome ZIP, workspace bundles and browser export engine. Use the original repository when editing source and rebuild before committing. A standalone copy created with the button needs only the public files and Wrangler configuration to deploy.

## Official references

[Deploy buttons](https://developers.cloudflare.com/workers/platform/deploy-buttons/) · [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [Static assets](https://developers.cloudflare.com/workers/static-assets/get-started/) · [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Worker domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) · [Pages domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [Chrome activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)
