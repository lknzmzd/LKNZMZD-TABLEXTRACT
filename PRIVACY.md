# LKNZMZD TableXtract privacy policy

Effective 20 December 2026 · Chrome extension 1.4.0

TableXtract turns web tables into files or clipboard text on your device. It runs on a page when you click the extension. It does not send your data to LKNZMZD or any other service. No account is needed.

## Information the extension handles

- **Website content.** Opening the panel scans the active page for supported tables and reads their captions, nearby headings or accessible labels. It reads the first table for the initial preview. Selecting a different table, rescanning or adding Excel worksheets reads the corresponding table data. This can include visible text, alternative text, cell labels, column headings and merged cell positions. Supported tables in open web components are included.
- **Your choices.** Row filters and ranges, header depth, duplicate removal, column searches and selections, file names and format settings determine the preview and export. The table picker uses pointer positions and navigation keys to highlight and select a table. It does not record an activity history.
- **Named presets.** If you save a preset, its name, format, cleanup options, header inclusion, CSV separator and JSON layout are saved in this Chrome profile using local extension storage. The extension does not add table rows, URLs, search text, ranges, header overrides, duplicate removal settings, selected columns or export file names to presets. Choose a name without sensitive information.
- **Files and clipboard.** Download creates a file locally. Copy TSV writes the selected values to your clipboard. TableXtract does not read the clipboard.

A table may contain sensitive information. The extension skips standard input fields, text areas, select controls and editable content when reading cells. It cannot recognize every kind of sensitive text. Review the preview before exporting and use TableXtract only on pages and data you are authorized to process.

## Retention and deletion

The panel keeps table snapshots and unsaved choices in memory. Closing it releases those snapshots and choices. The extension keeps no extraction or browsing history. A temporary download URL is revoked after about 30 seconds or released when the document is unloaded.

Saved presets remain until you delete them using the trash button under **Presets**, remove the extension or clear its local data. TableXtract does not sync them. Delete downloaded files or clear your clipboard through your browser or operating system. Your own backup, file sync and clipboard settings can affect those copies independently of the extension.

## Sharing and limited use

TableXtract has no analytics, advertising, tracking pixels, remote processing service or remote executable code. The extension does not sell, transfer or disclose the information it handles to the developer or third parties. It does not use it to create profiles, assess creditworthiness or make lending decisions. The developer cannot review your tables through this extension.

TableXtract uses information obtained through Chrome APIs only for the local table export features described here. This use complies with the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/policies), including its Limited Use requirements.

## Chrome permissions

| Permission | What it enables |
| --- | --- |
| `activeTab` | Temporary access to the page on which you invoke TableXtract. |
| `scripting` | Run the bundled picker, preview and export panel in that tab. |
| `storage` | Save and manage named presets in this browser profile. |

There is no standing permission to read all websites. TableXtract runs inside the active page, so use it on sites you trust.

## Website button and demo

In version 1.4.0, **Website** opens a page included in the extension in a new tab. It passes no table content, file name, settings or source URL. Opening that page, reading its guides and trying an export require no internet connection. Following an external link, such as a package download from GitHub, opens a separate web request.

The equivalent public website is designed for Cloudflare hosting. Visiting that website or downloading a ZIP from it sends normal browser requests to the host, which may process network information such as an IP address, requested path and browser details. The site includes no analytics scripts, advertising or account system. The site and bundled demo generate files locally. They do not upload pasted tables or save them to browser storage. Reset the sample or reload the page to clear the preview. Your browser may keep a history of visits and downloads.

## Offline demo and support

The separate offline demo keeps pasted tables on the demo page until you remove them or reload it. It saves named presets in the demo's browser local storage where available.

For questions, use [TableXtract support](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/blob/main/SUPPORT.md). GitHub processes visits and posts on its own site under its own privacy policy. Issues are public. Do not post personal details, credentials, private links or confidential table data.
