# TableXtract 1.4.0 · Chrome test report

**20 December 2026** · Google Chrome for Testing 159.0.8154.112 · Linux

All six tables on five live HTTPS pages passed. The desktop run produced 24 standard downloads, four for each table, plus two JSON grids, a semicolon-delimited CSV, a two-sheet Excel workbook, a filtered CSV and a CSV containing a specific row range. The checks covered 330 data rows.

| Source | Data rows × columns | Check | XLSX | CSV | JSON | TSV |
| --- | --- | --- | --- | --- | --- | --- |
| [The Internet](https://the-internet.herokuapp.com/tables) | 4 × 6 | Sorted just the second table and picked it using a link without following the link | Pass | Pass | Pass | Pass |
| [W3C production and sales](https://www.w3.org/WAI/tutorials/tables/irregular/) | 2 × 5 | Two header rows, blank corner, three merged regions | Pass | Pass | Pass | Pass |
| [W3C poster availability](https://www.w3.org/WAI/tutorials/tables/irregular/) | 5 × 5 | Keyboard selection, row groups and a spanning heading | Pass | Pass | Pass | Pass |
| [IANA HTTP status registry](https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml) | 75 × 3 | Codes, ranges, punctuation and references | Pass | Pass | Pass | Pass |
| [Wikipedia population table](https://en.wikipedia.org/wiki/List_of_countries_and_dependencies_by_population) | 240 × 6 | Full export beyond the first preview page, multiline headings, accented names and notes | Pass | Pass | Pass | Pass |
| [W3C delivery slots](https://www.w3.org/WAI/tutorials/tables/two-headers/) | 4 × 6 | Row labels below a blank corner and weekday column headers | Pass | Pass | Pass | Pass |

## Store package

The Chrome ZIP contains 16 files at its root. Version 1.4.0 adds the Website button, a service worker handler for that action and a local copy of the site. The three Chrome permissions stay the same. The five store screenshots use the production extension in Chrome with locally served sample reports and fictional data. The capture test blocked all external page requests and recorded none.

## Website and Cloudflare Pages

Both Chrome runs opened **Website** while the second sorted table was selected. Each check confirmed the exact bundled page address, an empty referrer, an enabled demo and a working JSON selector. After closing the tab, the source table and first displayed name still matched the selection.

The site passed four additional browser tests against the generated deployment archive and again against the extracted ZIP served by Wrangler 4.176.0 in local Pages mode. The tests read the four sample downloads, checked pasted text and reset, compared the Chrome installer with the release SHA-256, followed the support and privacy links and checked a missing route. The layout checks covered all four pages at widths of 320, 390, 768, 1024 and 1440 pixels. The deployment checker verified the page headers, asset hashes, downloads, checksum and 404 response locally. Public Cloudflare hosting, DNS and TLS are still to be verified after deployment.

## Export customization

On the second sortable table, the test selected CSV, entered a lowercase surname filter, excluded the email column, and set a file name. The preview showed one row and five columns. The downloaded `selected-rows.csv` contained exactly those cells and the five retained headings. An independent CSV parser compared the contents with the source page.

Local browser tests also covered the clipboard, all four formats with a two-row selection, a multi-sheet export with the first sheet filtered, a 360-pixel viewport, and cancelling a picker without resetting a filtered selection. Unit tests covered shortened merge ranges and Unicode search.

The range test set two header rows, requested only data row 2 and enabled duplicate removal. The preview kept its original row number, and the CSV preserved both header rows and only that data row. The two W3C examples continue to recognize the blank corner above row headings. The production and sales workbook freezes both header rows. Its JSON combines group and column names.

## How the checks ran

- A fresh desktop profile loaded files verified against the Chrome ZIP. The test identified the pinned icon using its packaged pixels on a dedicated virtual Linux display, then sent native pointer events to open, close and reopen the panel. Another click dismissed the panel after each export set. The workspace blocks local profile messaging, so the isolated test launcher left that channel inactive. The extension used its packaged worker, normal tab access and closed panel.
- The picker was cancelled with Escape, then used with a mouse or with the arrow keys and Enter. Rescanning kept the selected table. The test switched the source dropdown between the two differently sorted tables and verified the preview each time. The page URL and source cell contents were unchanged after extraction.
- Python's CSV and JSON parsers and openpyxl 3.1.5 read the downloads independently. The checks covered cell text and order, header keys, frozen panes, merge ranges, blank cells, delimiter quoting, UTF-8 markers, line endings and the absence of workbook formulas. The checker used rendered rows and ignored outer whitespace left by flag icons. One empty Wikipedia row had no cells, leaving 240 populated data rows plus the header.
- The multi-sheet download kept the sorted second table first and the original first table second. Both sheets matched the live rows and had a frozen header. The semicolon CSV retained the commas within thousands-formatted numbers.
- A second run used Chrome's extension-action test command against the same ZIP. All 30 downloads passed again. The local suite also passed 35 unit tests, 18 browser tests and one extension registration test.
- These results apply to the pages as rendered during this run. Other operating systems, personal browser profiles, restricted pages, virtualized rows and data inside frames were outside the live checks. Excel files were parsed independently without launching Microsoft Excel.

## Evidence and repeatability

The tested package is `TableXtract-1.4.0-Chrome.zip`. Its SHA-256 digest is `8bd284f41805c899bcf76bb6ac007314bae8d0d124ed7e14e9a929572587649e`.

The `qa/` folder contains results for the desktop run and the independent repeat. Each record includes the URL, preview dimensions, download names, byte counts and SHA-256 values. The test downloads and original page content are excluded. See the README for instructions to repeat the Chrome action tests. The native desktop run used an environment-specific virtual display harness.
