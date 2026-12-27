# `atlassian-connect-eos-audit`

Free, zero-dependency, 100% offline CLI to audit Jira & Confluence Cloud installed apps against **39 live-verified unmigrated paid Atlassian Connect apps** (`14,422` organizations / `3.63M` enterprise seats) ahead of **Atlassian Connect End of Support (January 31, 2027)**.

- **Zero uploads / zero telemetry:** Reads your local Jira/Confluence UPM JSON export (`/rest/plugins/1.0/`), CSV, or plain text app list strictly offline.
- **Browser UI + instant CISO / ISO 27001 Risk PDF (zero upload):** [https://liebreichsoftware.com/atlassian-connect-eos-audit/](https://liebreichsoftware.com/atlassian-connect-eos-audit/)

## Quick Start (No Install Needed)

```bash
# 1. Test immediately with a realistic enterprise sample
npx github:Liebreich-dev/atlassian-connect-eos-audit --sample

# 2. Export your Jira or Confluence Cloud app list from:
#    https://<your-site>.atlassian.net/rest/plugins/1.0/
#    Save as installed-apps.json, then run:
npx github:Liebreich-dev/atlassian-connect-eos-audit --input installed-apps.json --seats 500 --format markdown > connect-eos-audit.md

# 3. Or output machine-readable JSON / OWASP-safe CSV for procurement & CISO sign-off
npx github:Liebreich-dev/atlassian-connect-eos-audit --input installed-apps.json --format csv > connect-eos-risk.csv
npx github:Liebreich-dev/atlassian-connect-eos-audit --list-all --format json
```

## Verified Dataset Snapshot (`2026-12-27`)

Every entry in `connect_eos_db.json` was verified directly against `marketplace.atlassian.com/rest/2/addons/{key}/versions/latest?hosting=cloud` (`deployment.connect = true` and `deployment.forge = false`), including abandoned high-seat apps such as:

- **Behave Pro** (`pro.behave.hosted`): 271 orgs / 100,109 seats, last release `2022-11-24`, `$3,750–$8,500/yr`
- **RTL for Confluence** (`com.methoda.plugins.rtl-for-confluence`): 256 orgs / 34,279 seats, `$1,700–$5,300/yr`
- **Simple PDF Export for Jira** (`simplepdfexport.jira.sourcesprout`): 183 orgs / 6,407 seats, last release `2021-11-09`, `$2,490–$6,465/yr`
- **GanttChart Project - Enterprise** (`com.soyatec.jira.plugins.jira-ganttchart-project`): 230 orgs / 48,340 seats, last release `2023-10-23`, `$6,600–$19,800/yr`
- **Pivot Report** (`biz.epicreport.epicreports`): 894 orgs / 195,929 seats, `$1,800–$4,250/yr`
- **Document Control for Confluence Cloud** (`electronic-signing-cc`): 213 orgs / 25,417 seats, `$1,250–$3,775/yr`

## Zero-Egress *Runs on Atlassian* Forge Replacements

Need an auditor-ready zero-egress Forge replacement (0 bytes leaving Atlassian, 20% Solution Partner margin)?
See the full live catalog & browser CISO PDF generator at [liebreichsoftware.com/atlassian-connect-eos-audit/](https://liebreichsoftware.com/atlassian-connect-eos-audit/).

## License

MIT
