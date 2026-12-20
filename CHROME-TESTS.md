# TableXtract 1.1.1 · Chrome test report

**20 December 2026** · Google Chrome for Testing 159.0.8154.112 · Linux

All six tables on five live HTTPS pages passed. The desktop run produced 24 standard downloads, four for each table, plus two JSON grids, a semicolon-delimited CSV and a two-sheet Excel workbook. The checks covered 330 data rows. Each site loaded over HTTPS in Chrome. The only application change from 1.1.0 was the correction to header detection.

| Source | Data rows × columns | Check | XLSX | CSV | JSON | TSV |
| --- | --- | --- | --- | --- | --- | --- |
| [The Internet](https://the-internet.herokuapp.com/tables) | 4 × 6 | Sorted just the second table and picked it using a link without following the link | Pass | Pass | Pass | Pass |
| [W3C production and sales](https://www.w3.org/WAI/tutorials/tables/irregular/) | 2 × 5 | Two header rows, blank corner, three merged regions | Pass | Pass | Pass | Pass |
| [W3C poster availability](https://www.w3.org/WAI/tutorials/tables/irregular/) | 5 × 5 | Keyboard selection, row groups and a spanning heading | Pass | Pass | Pass | Pass |
| [IANA HTTP status registry](https://www.iana.org/assignments/http-status-codes/http-status-codes.xhtml) | 75 × 3 | Codes, ranges, punctuation and references | Pass | Pass | Pass | Pass |
| [Wikipedia population table](https://en.wikipedia.org/wiki/List_of_countries_and_dependencies_by_population) | 240 × 6 | Full export beyond the first preview page, multiline headings, accented names and notes | Pass | Pass | Pass | Pass |
| [W3C delivery slots](https://www.w3.org/WAI/tutorials/tables/two-headers/) | 4 × 6 | Row labels below a blank corner and weekday column headers | Pass | Pass | Pass | Pass |

## What changed

Version 1.1.0 counted headings as data when the first cell was an empty data cell above the row labels. On the W3C production table the preview showed four rows instead of two. JSON had no record keys and Excel had no frozen header rows. The delivery schedule showed five rows instead of four.

Version 1.1.1 accepts a blank first cell when every remaining cell in the row is a column heading. A filled data cell or an explicit row heading still prevents that inference. The workbook now freezes both header rows in the production example, and JSON contains separate keys for each group. Both W3C examples passed the new tests. The manifest version changed and the permissions stayed the same. A fresh build from the supplied source reproduced all eight unpacked extension files byte for byte.

## How the checks ran

- A fresh desktop profile loaded files verified against the Chrome ZIP. The test identified the pinned icon using its packaged pixels on a dedicated virtual Linux display, then sent native pointer events to open, close and reopen the panel. Another click dismissed the panel after each export set. The workspace blocks local profile messaging, so the isolated test launcher left that channel inactive. The extension used its packaged worker, normal tab access and closed panel.
- The picker was cancelled with Escape, then used with a mouse or with the arrow keys and Enter. Rescanning kept the selected table. The test switched the source dropdown between the two differently sorted tables and verified the preview each time. The page URL and source cell contents were unchanged after extraction.
- Python's CSV and JSON parsers and openpyxl 3.1.5 read the downloads independently. The checks covered cell text and order, header keys, frozen panes, merge ranges, blank cells, delimiter quoting, UTF-8 markers, line endings and the absence of workbook formulas. The checker used rendered rows and ignored outer whitespace left by flag icons. One empty Wikipedia row had no cells, leaving 240 populated data rows plus the header.
- The multi-sheet download kept the sorted second table first and the original first table second. Both sheets matched the live rows and had a frozen header. The semicolon CSV retained the commas within thousands-formatted numbers.
- A second run used Chrome's extension-action test command against the same ZIP. All 28 downloads passed again. The local suite also passed 21 unit tests, 11 browser tests and one extension registration test.
- These results apply to the pages as rendered during this run. Other operating systems, personal browser profiles, restricted pages, virtualized rows and data inside frames were outside the live checks. Excel files were parsed independently without launching Microsoft Excel.

## Evidence and repeatability

The tested package is `TableXtract-1.1.1-Chrome.zip`. Its SHA-256 digest is `1cf6811f33964e62cb9d7d9e36e1a33d9313c8c02fbf662807e4104bf8ded0bb`.

The `qa/` folder contains results for the desktop run and the independent repeat. Each record includes the URL, preview dimensions, download names, byte counts and SHA-256 values. The test downloads and original page content are excluded. See the README for instructions to repeat the Chrome action tests. The native desktop run used an environment-specific virtual display harness.
