# Architecture Decision Records

Each significant decision in this project is recorded here, in English (`en/`)
and Polish (`pl/`). The Lab pages of the site render these files directly, so
the published documentation and the repository cannot drift apart.

Every record follows the same structure: front matter with a one-sentence
summary for a non-technical reader, then Context, Decision, Alternatives
considered, Consequences and trade-offs, and How we verify it. Records marked
a `topic` are presented on that page of the Lab; the build fails if a record
exists in only one language.

| ID                                             | Title                                                                | Status   |
| :--------------------------------------------- | :------------------------------------------------------------------- | :------- |
| [0000](en/0000-licensing.md)                   | Separate licences for code and personal content                      | Accepted |
| [0001](en/0001-separate-session-recordings.md) | Session recordings separated from statistics                         | Accepted |
| [0002](en/0002-consent-mode-basic.md)          | Consent Mode Basic in production, Advanced on staging only           | Accepted |
| [0003](en/0003-consent-proof-without-ip.md)    | Proof of consent without IP address or user agent                    | Accepted |
| [0004](en/0004-launch-without-analytics.md)    | A site without analytics first, then measurement in layers           | Accepted |
| [0005](en/0005-privacy-policy-as-code.md)      | A privacy policy generated from data and guarded in CI               | Accepted |
| [0006](en/0006-session-recording-tool.md)      | Choosing a session recording tool: not Microsoft Clarity             | Accepted |
| [0007](en/0007-ai-agent-log.md)                | An AI agent log that never records people                            | Accepted |
| [0008](en/0008-theme-preferences-consent.md)   | A theme from the system setting, remembered only with consent        | Accepted |
| [0009](en/0009-first-party-statistics.md)      | First-party statistics as daily counts, next to GA4                  | Accepted |
| [0010](en/0010-open-to-ai-search.md)           | Open to AI search and AI training, measured rather than assumed      | Accepted |
| [0011](en/0011-pull-request-previews.md)       | A preview of every change before merging, kept apart from production | Accepted |
| [0012](en/0012-codeql.md)                      | Automated security analysis of the code (CodeQL)                     | Accepted |
| [0013](en/0013-speed-in-real-visits.md)        | Speed measured in real visits, only after consent                    | Accepted |
| [0014](en/0014-ga4-events-in-bigquery.md)      | GA4 events copied to BigQuery for 60 days                            | Accepted |
| [0015](en/0015-cv-as-a-document.md)            | The downloadable CV as a document of its own                         | Accepted |
| [0016](en/0016-lab-topics.md)                  | The Lab as a start page and four topics                              | Accepted |
| [0017](en/0017-no-third-party-embeds.md)       | No embedded content from other companies                             | Accepted |
