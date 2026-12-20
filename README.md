# LKNZMZD TableXtract

Version 1.4.0 · Chrome Manifest V3 · Local processing

Select a table on a webpage, inspect its rows and columns, and export a snapshot to Excel, CSV, JSON or TSV. All runtime code, icons and fonts ship in the package.

[Download for Chrome](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-1.4.0-Chrome.zip) · [Download offline demo](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-1.3.0-Demo.html) · [Verification](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/actions) · [Chrome test report](CHROME-TESTS.md) · [Privacy](PRIVACY.md)

## Website and Cloudflare Pages

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/tree/main/website)

[Automatic deployments and Workers setup](website/README.md) · [Download the complete Pages ZIP](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-Cloudflare.zip)

On the hosted homepage, choose **Convert a file** to open CSV, TSV or TXT files locally. Use **Open in web app** to filter rows and customize an imported table without uploading it. **Read the guide** opens the user documentation.

For automatic updates, connect this GitHub repository in Cloudflare. The deploy button creates a separate copy. The complete ZIP includes the online tools. The original 1.4.0 package remains available below.

[Cloudflare setup and launch guide](CLOUDFLARE.md) · [Original 1.4.0 Pages ZIP](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-1.4.0-Cloudflare.zip) · [Website source](website/)

Version 1.4.0 adds **Website** to the panel. It opens a new tab with the working export demo, install guide, privacy policy and support. Download a sample or paste rows to try all four formats. Switch back to your original tab to keep working on the same table. The extension passes no URL or selected data to the demo.

Until a public domain is verified, the button opens the packaged site offline. The Cloudflare build uses the same templates and export code. It includes a verified copy of the Chrome installer. The [deployment guide](CLOUDFLARE.md) covers GitHub integration, ZIP upload, the proposed domain, checks and switching the button to the live site. No Cloudflare account or DNS settings are changed by this repository.

## Chrome Web Store package

[Publisher kit](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-1.4.0-Store-Kit.zip) · [Store listing and artwork](store/README.md) · [Support](SUPPORT.md) · [Checksums](downloads/SHA256SUMS)

Use the Chrome ZIP for the dashboard upload. The publisher kit also includes the listing, reviewer steps, privacy disclosures, five screenshots, both promotional tiles and test evidence.

![TableXtract preview, picker and export controls](store/screenshots/01-preview.png)

## Row and column controls

- **Data rows** accepts one-based ranges such as `2-4, 7`. The first row after the headings is row 1. Ranges refer to the captured table before search, whitespace cleanup or duplicate removal. Overlaps count once, and source order is preserved. The preview keeps the original row numbers.
- **Header rows** lets you override detection. Leave it empty for automatic detection, type `0` for no headings or enter the number of heading rows. The setting controls Excel freeze panes and JSON keys. When a range is active, change the heading count inside Customize to keep the numbering consistent.
- **Remove duplicate rows** keeps the first exact match across the selected columns after cleanup and filtering. Comparison is case sensitive. Check the removal count before applying changes. Omitting an ID column can make previously distinct records match.
- **Find columns** locates a heading or column letter on tables with five or more columns. Search changes only the list you see. Checkboxes still determine which columns you export.
- Long previews repeat ordinary column headings on later pages. Export files contain only one copy. Very tall headings and merges crossing into the data rows use continuous pagination.

Try **Equipment inventory → Customize** in the demo. Enter `2-4, 6`, keep only **Status**, and turn on **Remove duplicate rows**. The preview will keep Online, Service and Offline from rows 2, 3 and 6.

## Customize an export

Open **Customize** beside the preview to filter rows, choose columns and set the file name. For example, in the offline demo, select **Equipment inventory**, filter by `AGV-` and clear **Zone** and **Status**. Apply the changes to see the two matching rows with ID, equipment and units.

- The search matches literal text in selected data columns, ignores case and keeps column headings separate. **Only** selects one column. **Select all** brings all columns back.
- **Apply changes** updates the preview, all four download formats and **Copy TSV**. Merged cells shrink to fit the retained rows and columns. For multi-sheet Excel, the filter applies to the first sheet only.
- Leave the name blank for an automatic name. The extension adds the selected format suffix and replaces unsupported filename characters.
- **Cancel** or Escape discards edits. Cancelling the table picker also keeps the current settings and extra worksheets. Switch tables or rescan to start with a fresh selection. Use **Reset** under the preview heading to remove only the custom settings.
- Row and column choices, search text, heading depth, duplicate removal and file names stay in memory while the panel is open. Named presets never store them.

## Quick start

1. Download **TableXtract-1.4.0-Chrome.zip** from the link above and extract it to a folder you can leave in place.
2. Open `chrome://extensions` in desktop Chrome. Turn on **Developer mode**, click **Load unpacked** and select the extracted directory containing `manifest.json`.
3. Visit a regular webpage with a table. Click **LKNZMZD TableXtract** in the Extensions menu. Pin it for quicker access.
4. Choose a table from the list or click **Pick on page**. Click the table, or use arrow keys and Enter. Esc cancels the picker.
5. Check the preview and row count. The row count excludes header rows. Use the expand button for long cells. The refresh button repeats the scan after a page update.
6. Select a format and click **Download**. **Copy TSV** puts tab-separated values on the clipboard. The browser may prompt you for a save location.

To update a previously unpacked copy, replace the files in the original extension folder, click **Reload** for TableXtract in `chrome://extensions` and refresh the webpage.

For a quick trial, open the downloaded **TableXtract demo HTML** in a browser. It works offline and includes two sample tables and a paste box for tabs, commas or semicolons. Try **Shipments by hub** in Excel to see two levels of headings. Choose **JSON → Grid + merge ranges** to inspect the same structure as data. The demo can read only the content of its own page.

## Saving more than one table

Select **Excel → Add worksheets** when the page contains more than one supported table. The current table is always first. Check each extra table to capture its rows. The number of rows and columns appears beside it. Use **Download 2 sheets** (or the selected count) to export, or **Preview** to return to the main panel. The same cleanup and header inclusion choices apply across sheets. Custom ranges, header overrides, column selections and duplicate checks apply only to the main table. Each additional table uses its own detected headings.

The selection is temporary. Switching source tables or rescanning clears the additional worksheets. CSV, JSON, TSV and the clipboard always use only the table in the main preview. A workbook contains up to 25 sheets, subject to the combined table size limits below. Worksheet titles are shortened and disambiguated for Excel when needed.

## How to choose a format

| Output | How the table is represented |
| --- | --- |
| Excel (.xlsx) | A native workbook with real merged cells, frozen header rows, column widths and alternating row fills. Short integers in consistently numeric columns become numbers. Codes with leading zeros, long IDs, dates, decimals and formula-like text remain strings. |
| CSV and TSV | UTF-8 files with a byte order mark, CRLF record boundaries and double-quote escaping. Covered cells repeat the merged value so records stay aligned. For CSV, choose a comma or semicolon under **CSV delimiter**. A semicolon is helpful when values contain decimal commas. A spreadsheet may infer types when opening a text file. Import ID columns as text or use Excel output. |
| JSON records | One object per data row. Multi-level headings form keys such as `Inbound / Orders`. Duplicate keys get a numbered suffix. Blank headings get column numbers. Without headers, output is a list of row arrays. Values are strings. |
| JSON grid | `rows` preserves the rectangular layout. `headerRows` and `columns` are counts, and `merges` lists A1-style ranges. Covered coordinates use `null`. Empty cells use an empty string. |

CSV, TSV and clipboard text prefix likely formulas with an apostrophe to reduce unintended execution. Review unfamiliar input before opening it in a spreadsheet. Excel output writes text as literal cell content and creates no formulas, macros or external links.

## Settings

- **Include headers** keeps detected leading column headings. On an unmarked table, use **Use first row as header** to interpret the first row as column labels.
- **Clean whitespace** trims and collapses whitespace, including embedded line breaks. It starts off.
- **Remove empty rows** drops all-blank rows and recalculates affected ranges. It starts off.
- **Presets** saves up to 20 named combinations of export format, JSON layout, CSV separator, header inclusion and cleanup options. First-row interpretation stays specific to the current selection. Choose the trash icon to delete a preset.
- The panel previews one page of rows at a time. Export includes all captured rows that pass the selected options, even if they are outside the preview.

## Supported sources and limits

- The scan covers rendered HTML tables and common ARIA table, grid and treegrid structures in the current top-level document and in open web component shadow roots. The rows and cells must be in the same root as their table. It reads displayed text and span metadata. It skips nested table content within a parent cell and excludes input values and editable content. Cells hidden using CSS visibility keep a blank position when they still occupy space. A nested table can be selected separately.
- Load the rows you need first. Pagination, collapsed groups and virtual scrolling can leave rows outside the document. An incomplete-grid warning appears when the page supplies evidence of missing rows or columns. Compare the preview count with the source even if there is no warning.
- The panel exports a snapshot. Click refresh to capture changes. It does not navigate pages, scroll to collect rows, perform OCR or enter frames, closed shadow roots, PDF viewers or canvas-based grids.
- Chrome restricts access to some pages. If the toolbar shows an exclamation mark, open an ordinary web page and retry. A page may also block downloads or clipboard access. Download TSV if copying is unavailable.
- The workbook preserves table structure and applies its own formatting. Images, original page styling, hyperlink destinations, controls and scripts are outside the exported data.
- The grid is limited to 250,000 positions, 16,384 columns and 12 million expanded text characters. The cell and text limits also apply to the sum of all selected worksheets. Malformed overlapping spans raise an error. Excel cells exceeding 32,767 text units prompt a different format. The demo paste box has smaller limits of 30,000 positions, 500 columns, 10,000 rows and two million characters.

## Development

Use Node.js 24 and npm. The Chrome package is already built. The following commands are for developers rebuilding from source.

```sh
npm ci
npm test
npm run package
npx playwright install chromium
npm run test:browser
npm run test:extension
npm run site:build
npm run test:site
```

- `npm run package` checks types, builds the unpacked extension in `dist/`, generates the standalone demo, and writes verified ZIP archives into `release/`.
- `npm run site:build` reads the checked Chrome ZIP in `downloads/` and writes the Pages directory and ZIP. `npm run test:site` loads the site archive locally.
- `npm test` exercises grid layout, merged-cell transformations, exporters, clipboard text, input parsing and toolbar event handling with mocked Chrome APIs.
- The browser suite tests the standalone demo and production script on an isolated fixture. It reads back actual downloads, tests clipboard output, and checks panel behavior. Set `CHROMIUM_PATH` for an alternate test binary. Set `EXPORT_TEST_DIR` to retain example files.
- The separate extension smoke test requires a full Chromium build with unpacked extension support. It checks worker registration, permissions and packaged resources. Set `FULL_CHROMIUM_PATH` for a custom full build.
- For release sign-off, load the unpacked folder in desktop Chrome. Activate it on a normal HTML table, verify a download and the clipboard, then confirm a second toolbar click closes the panel. Check a restricted page for the badge. Review **PRIVACY.md** and bundled third-party notices before distribution.

The project uses React, TypeScript, Vite, fflate, Lucide, Inter, Marked, Vitest and Playwright. The XLSX writer builds a minimal Open XML package locally.

[Chrome's unpacked extension instructions](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked) · [Temporary tab access](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab)

## Repeat the live Chrome tests

After the build and browser installation above, use a Python environment with openpyxl for the independent workbook reader. The tests use public pages on The Internet, W3C WAI, IANA and Wikipedia. Changes to these pages or network restrictions can affect the results.

```sh
python3 -m pip install openpyxl==3.1.5
npm run test:live
```

Set `PYTHON` if Python is installed under another name. For a visible Chrome window, set `HEADED=1`. Set `FULL_CHROMIUM_PATH` to a recent Google Chrome for Testing executable to run against a specific version. The suite needs Chrome's `Extensions.triggerAction` support. If an outbound proxy is required, set `TEST_PROXY` to its URL.

The test loads the extension ZIP in a temporary profile, activates its toolbar action, and exercises the panel with pointer and keyboard events. It reads the production panel through the Chrome debugging protocol and leaves its shadow root closed. The 1.4.0 desktop report includes a separate native pointer check. The current live workflow activates the toolbar action using Chrome’s extension test command.

Each case saves the source cells, span information, downloaded files and a result record under `test-results/live/`. The checker reads the files independently, compares every cell in source order, checks record keys, and verifies workbook merges and frozen headers. The two tables with spans also exercise Grid JSON. The sortable example checks a filtered export with an omitted column and a custom name. The sorted example tests a two-sheet workbook, and the production table tests semicolon CSV and an additional selection of the second row beneath two heading levels. To repeat one case, use `npm run test:live -- mars`. Other case IDs are `sort`, `posters`, `iana`, `wiki` and `hours`.


## Download verification

Run `sha256sum --check downloads/SHA256SUMS` from the repository root to verify the versioned downloads. The main workflow runs unit, browser and unpacked extension tests. A separate workflow loads the published ZIP in a temporary browser profile and exercises six tables on five external pages. Its summary excludes source tables and exported files. External site availability and page changes can affect this workflow.

## Rebuild the store kit

After `npm run package`, run `npm run store:kit` to validate the release, store images, listing fields and QA fingerprints and write the publisher archive under `release/`. The GitHub workflow verifies the checked-in uploads after building.

To refresh the screenshots, run `npm run store:capture` with a current Chrome for Testing build. The script loads the unpacked contents of the actual release ZIP in a disposable profile. It uses local fixtures and blocks external page requests. Set `FULL_CHROMIUM_PATH` to select a browser executable. Inspect the results before replacing the published assets.

For a new release, repeat the live tests and update the QA records, store fields and report before packaging. The verification step rejects results for a different upload. Keep downloaded test tables and browser profiles out of Git.
