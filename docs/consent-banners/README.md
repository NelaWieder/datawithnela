# Archived consent banners

Each consent record in D1 stores `banner_hash`, a fingerprint of every word the
banner showed (`src/lib/banner-hash.ts`). The files here keep the exact text
behind each hash, so a record can always be matched with what the visitor saw.

- A file is created with `npm run banner:archive` whenever the banner text
  changes, and committed in the same pull request. CI fails without it.
- Files are never edited or deleted, even after the text changes again:
  records made with an older banner may still be within their retention period.
- `site_version` in the record names the Git commit of the banner's code.
