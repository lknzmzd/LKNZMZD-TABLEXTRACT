# TableXtract privacy and permissions

TableXtract reads the current page when you activate the extension. It finds tables, reads the selected tables into memory, and builds the requested file or clipboard text locally. No account, analytics, telemetry, external code, network service or data upload is used.

The extension requests three Chrome permissions.

| Permission | Use |
| --- | --- |
| `activeTab` | Access the tab where you invoke TableXtract. |
| `scripting` | Run the bundled picker and export panel in the active page. |
| `storage` | Save named presets locally in this browser profile. |

No persistent website access is requested. The panel runs inside the active page. As with other on-page tools, use it on sites you trust and avoid sensitive preset names. A preset contains its name, cleanup flags, header setting, export type, CSV delimiter and JSON layout. It contains no row data, website URL or page title. Use the trash icon in Presets to remove it.

The current text filter, row ranges, heading depth, duplicate choice, column search, selected columns and custom file name are kept in panel memory and excluded from presets. Closing the panel releases these settings, the preview and additional worksheet snapshots. Data from open web components is handled locally in the same way as other table data. The extension does not maintain an extraction history. Files you download and text you copy remain under the control of your browser, operating system and any clipboard or file synchronization software you use.

The standalone demo stores named presets in browser local storage when available. It keeps pasted tables on the demo page until you remove them or reload the page.
