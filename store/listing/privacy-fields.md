# Privacy practices

Use these answers for the 1.4.0 package. The paragraphs below each permission heading are ready for the corresponding justification field.

## Single purpose

Let users select and export tables from the active webpage as local Excel, CSV, JSON or TSV files or clipboard text.

## activeTab

A click on the toolbar button grants temporary access to the active tab so TableXtract can find and preview tables there. It needs no persistent access to all sites and does not monitor browsing between activations.

## scripting

TableXtract runs the packaged table picker, preview and export interface in the active tab after the user clicks its toolbar button. This lets users select a rendered table and convert its cells and merged headings locally.

## storage

TableXtract stores up to 20 named export presets in chrome.storage.local for reuse in the same profile. A preset includes the user’s chosen name and format, header, separator, layout and cleanup settings. The extension excludes table rows, URLs, filters, row ranges, heading overrides, duplicate removal settings, column searches and selections, and file names from presets.

## Host access and remote code

- **Host permissions** — None declared. Access follows a user action through `activeTab`.
- **Remote code** — No. The ZIP contains all runtime JavaScript, libraries, icons and font data. The extension does not fetch or execute code from a server. Export downloads use local Blob URLs. The Website button opens a packaged extension page. It receives no table, source URL or settings. External links on that page open only when chosen by the user. The GitHub materials and the public test pages are separate from the runtime.
- **Privacy policy URL** — https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/blob/main/PRIVACY.md

## Data handling

**Website content** is the relevant category for local access and use. Activation reads table labels and the first table for preview. Selecting another table or adding worksheets reads those cells. Website content may include personal or sensitive text supplied by the page. The extension has no mechanism to send the data to the publisher.

**Off-device collection** is none. TableXtract sends no user information, technical identifiers, analytics, website content or history to an external service. Local presets remain in the browser. Downloading and copying occur at the user's request.

Use the definition shown beside the live dashboard field.

| Field scope | Answer for this build |
| --- | --- |
| Information accessed, processed or handled, including local use | Disclose Website content and the local handling explained above. Include the privacy policy URL. |
| Collection defined as data sent off the device | No categories are transmitted. Select the explicit no-collection option if shown for this definition. |
| Additional explanation | TableXtract reads table data on the active page only when invoked. It processes the data locally for preview, export and clipboard output. Only named settings are saved in local extension storage. |

Do not describe the extension as having no access to user data. The disclosure covers local use even when nothing leaves the device. If a form groups collection and use together without excluding local processing, disclose Website content. If the form changes, compare its definitions with the actual behavior before certifying.

## Publisher review

The extension does not sell or transfer user information, use it for purposes unrelated to table export, or use it for credit or lending decisions. Review the dashboard’s Limited Use declarations against this build and certify them personally when accurate. No certification is made by this document.

[Privacy fields](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy) · [User data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) · [Program policies](https://developer.chrome.com/docs/webstore/program-policies/policies) · [Dashboard changes announced in December 2026](https://developer.chrome.com/blog/cws-updates-dec-2026)
