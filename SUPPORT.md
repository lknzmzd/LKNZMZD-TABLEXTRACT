# TableXtract support

Open a page that contains a table, then click **LKNZMZD TableXtract** in the Chrome extensions menu. Pin it to put the button on your toolbar. Choose **Pick on page** and click a table, or use the arrow keys and Enter. Press Escape to cancel.

## Website and demo

Choose **Website** in the panel header for the install guide, export demo, privacy policy and help. The page opens in a new tab. Switch back to resume your selection. In 1.4.0, it opens from the extension even offline. External links and the Chrome ZIP download require a connection.

On the website, choose a format and download the sample. **Paste a table** accepts spreadsheet rows or text separated by commas, semicolons or tabs. Set the header checkbox before previewing. The preview shows up to five rows and eight columns. The file contains the entire accepted table. Use **Reset sample** to clear the pasted data. The demo accepts up to 30,000 cells, 500 columns, 10,000 rows and two million characters. Use the toolbar on the original webpage to filter and customize an export.

## Troubleshooting

| Problem | Try this |
| --- | --- |
| The toolbar shows an exclamation mark | Open an ordinary website. Chrome protects internal pages and the Web Store. Refresh a tab that was open during an extension update. |
| No tables appear | Wait for the table to load and choose **Rescan page**. PDF, image, canvas, embedded frame and closed web component content are outside the scan. |
| Some rows are missing | Check the page's pagination, collapsed groups and virtual scrolling. TableXtract reads the rows the page has loaded. Rescan after changes and compare the preview count. |
| A row disappears when hiding a column | The filter searches only the columns you keep. Clear the filter or reselect the column in **Customize**. |
| Rows appear to be missing after duplicate removal | Rows are compared across the columns you keep. Include a unique ID, or switch off **Remove duplicate rows**. |
| A range starts on the wrong row | Row 1 is the first data row after the headings. Set **Header rows** first. The range uses original row numbers before filtering. |
| Codes lose their leading zeros | Choose Excel, or import text file columns as text in your spreadsheet application. |
| CSV opens as one column | Change **CSV delimiter** between comma and semicolon, or import the file and specify the separator. |
| Copy is unavailable | Download TSV and open it locally. Clipboard access can depend on the page and browser settings. |
| A download is missing | Check Chrome's Downloads page and your browser's download settings. Retry on a regular web page. |

## Test with public data

On [W3C's irregular headers example](https://www.w3.org/WAI/tutorials/tables/irregular/), choose the Mars and Venus table. Its preview should show two data rows and five columns. Download Excel to check grouped headings.

## Report a problem

[Open a GitHub issue](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/issues/new) with your extension version, Chrome version, operating system, export format, steps, expected result and actual result. A tiny invented table that reproduces the problem is ideal.

Issues are public. Keep personal information, internal URLs, customer records, exported files and credentials out of reports. For data handling and deletion instructions, read the [privacy policy](https://github.com/lknzmzd/LKNZMZD-TABLEXTRACT/blob/main/PRIVACY.md).
