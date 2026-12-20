# TableXtract 1.4.0 · Chrome Web Store kit

**Upload only [TableXtract-1.4.0-Chrome.zip](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-1.4.0-Chrome.zip) to the Developer Dashboard.** The [complete kit](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/raw/refs/heads/main/downloads/TableXtract-1.4.0-Store-Kit.zip) is a working folder for the publisher. Extract it once and use the extension ZIP inside `upload/` without unzipping that inner file.

[Public privacy policy](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/blob/main/PRIVACY.md) · [Support](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/blob/main/SUPPORT.md) · [Chrome test report](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/blob/main/CHROME-TESTS.md)

## Submission checklist

1. Open the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) with the intended publisher account. Confirm contact details, account verification, trader status and available item slots.
2. Open the existing TableXtract item if there is one. Otherwise, add a new item. Upload the extension ZIP and check for **LKNZMZD TableXtract 1.4.0**. For updates, confirm this version exceeds the previous upload.
3. Follow [dashboard fields](listing/dashboard.md) and paste [the description](listing/description.txt). The title and summary come from the package manifest.
4. Add the icon, screenshots and promotional tiles below. The screenshots are actual Chrome captures of the packaged extension over fictional reports. The text-free promotional illustration is separate from the screenshots.
5. Enter the [privacy fields and permission justifications](listing/privacy-fields.md). Check that the public policy and support links above open when signed out. Review each certification against the exact upload.
6. Confirm distribution and publication timing. Paste the [test instructions](listing/reviewer-instructions.txt). [Release notes](listing/release-notes.txt) are available if requested.
7. Preview the listing and check the first screenshot at small size. Submit for review only when the publisher has approved the final settings. The files in this repository do not submit or publish the extension.

## Artwork

| Role | File | Dimensions |
| --- | --- | --- |
| Store icon | [icon-128.png](artwork/icon-128.png) | 128 × 128 |
| Small promotional tile | [promo-440x280.png](artwork/promo-440x280.png) | 440 × 280 |
| Marquee promotional tile | [marquee-1400x560.jpg](artwork/marquee-1400x560.jpg) | 1400 × 560 |

![TableXtract promotional illustration of an exported row](artwork/marquee-1400x560.jpg)

## Screenshots in upload order

Each image is a full 1280 × 800 PNG. Use the individual PNGs, in order.

| Order | Image | What it shows |
| --- | --- | --- |
| 1 | [Preview](screenshots/01-preview.png) | Review inventory, row counts and four download formats. |
| 2 | [Picker](screenshots/02-pick.png) | Highlight a table when a page has more than one. |
| 3 | [Customize](screenshots/03-custom.png) | Filter the first six rows for rail routes, omit costs and name the file. |
| 4 | [Grouped headers](screenshots/04-merges.png) | Preserve merged headings with the JSON grid layout. |
| 5 | [Excel worksheets](screenshots/05-sheets.png) | Put three tables into a single Excel workbook. |

![TableXtract preview on a fictional warehouse report](screenshots/01-preview.png)

## Verification

The kit includes a SHA-256 inventory, a report and JSON results for the tested package. The upload includes the manifest, scripts, icons, third-party notices and bundled Website pages. The publisher materials and Cloudflare deployment ZIP stay separate. The [Cloudflare guide](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/blob/main/CLOUDFLARE.md) explains when to change the listing URLs.

[Package preparation](https://developer.chrome.com/docs/webstore/prepare) · [Image guidelines](https://developer.chrome.com/docs/webstore/images) · [Publishing](https://developer.chrome.com/docs/webstore/publish)
