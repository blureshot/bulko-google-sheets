# Bulko for Google Sheets

Import selected email addresses into [Bulko](https://bulko.io/en/?utm_source=github&utm_medium=sheets&utm_campaign=bulko_api), launch permission-based campaigns, inspect campaign statistics, and write classified replies back to a spreadsheet.

The integration uses the least-privilege current-spreadsheet scope. Each user's Bulko API key is stored in that user's private Apps Script properties and is never written into cells or shared document properties.

## Features

- Extract and deduplicate email addresses from the selected range.
- Import up to 10,000 selected addresses into a named or existing subscriber list.
- Launch a campaign from selected recipients with a checkbox plus typed `SEND` confirmation.
- Read campaign statistics.
- Import replies into a dedicated `Bulko Replies` sheet.
- Display email and AI credit balances without exposing the API key.

## Install in a spreadsheet

1. Open a Google Sheet and choose **Extensions → Apps Script**.
2. Add the `.gs` files from this repository.
3. Add an HTML file named `Sidebar` and paste `Sidebar.html` into it.
4. Enable the manifest in Apps Script project settings and replace it with `appsscript.json`.
5. Save, reload the spreadsheet, and choose **Bulko → Open Bulko**.
6. Paste an API key beginning with `bulko_live_` into the connection card.

For clasp-based development, copy `.clasp.json.example` to `.clasp.json`, enter the Apps Script project ID, then run:

```bash
npx @google/clasp login
npx @google/clasp push
```

The `.clasp.json` file contains a project identifier and should not be committed.

## Safety

Campaign launch requires both an affirmative permission checkbox and the exact confirmation text `SEND`. Only send to recipients who may lawfully receive the message. Usage is governed by the [Bulko Acceptable Use Policy](https://bulko.io/en/acceptable-use/?utm_source=github&utm_medium=sheets&utm_campaign=bulko_api) and applicable law.

## Public Marketplace status

The source is ready for a bound Sheets integration. Publishing it as a public Google Workspace Marketplace add-on additionally requires a Google Cloud project, OAuth consent verification, branding assets, privacy-policy configuration, and a Marketplace SDK listing.

## Development

```bash
npm test
npm run check
```

Tests execute the Apps Script server code in a sandbox with mocked Google services and verify authentication, selection parsing, imports, and launch safeguards.

## License

MIT
