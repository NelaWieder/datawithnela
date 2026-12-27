---
id: '0015'
title: 'The downloadable CV as a document of its own'
summary: 'The CV to download is no longer a printout of the web page. It is a separate two-page layout built from the same facts, and it can be adapted to a job offer without retyping or inventing anything.'
status: accepted
date: 2026-12-27
featured: false
---

# ADR-0015: The downloadable CV as a document of its own

## Context

Until now the PDF was the web page with print styles. That kept the content in one
place, but the result read like a printout: a third of the second page was empty,
most of the jobs had no details, nine of the certificates were missing, and the text was drawn
with Type 3 fonts, which look rough in several PDF readers. Chromium produces them
from the variable fonts the site uses.

A web page and a CV are also read differently. A visitor opens what interests them;
a recruiter skims two pages, usually starting with experience, and a recruitment
system reads the file as plain text. The CV should also become the base for versions
written for single job offers.

## Decision

- **A separate layout, the same facts.** `src/cv/document.astro` lays out an A4
  document from the files in `src/content/`. Facts are never copied.
- **A version is a list of choices.** `src/content/cv/base.yaml` holds the headline,
  the summary and the ids of the facts to print, in order. An id that does not exist
  stops the build.
- **Versions for job offers stay private.** They live in `cv-private/`, which Git
  ignores: the repository is public and must not show where Nela applies. Only
  such a version may carry a phone number.
- **The document is never a web page.** It is built with its own configuration into a
  temporary folder, printed and deleted.
- **Two pages, one column, real text, usual headings, static fonts.** Workday,
  Greenhouse and Bullhorn all name columns, tables, headers and images as causes of
  parsing errors.
- **The key qualifications come first**, as short bullets under the summary. AI
  features in recruitment systems compare a CV with the offer one requirement at a time,
  and people skim the top of page one.
- **No images, so no photo and no logo.** eRecruiter, a widely used Polish system,
  documents that its AI assistant cannot analyse a CV file with a photo or a graphic. A
  version for an offer that asks for a photo can still turn it on.
- **A selection, not everything.** Two to five bullets per job, six certificates and text
  of at least 10 pt. The first version held everything at 9.5 pt and was too dense to
  skim. Full descriptions and the whole training list stay on the site; shorter wordings
  of the same facts sit next to the full ones.
- **No consent clause in the public file.** The Polish data protection authority (UODO)
  calls the habit of adding one incorrect. Some Polish recruiters still expect it, so a
  version for an offer can carry it.

## Alternatives considered

- **Better print styles on the web page.** No second layout to maintain, but every
  element needs a screen and a print variant, and a version for an offer would mean
  changing the public page.
- **Word or Canva.** Easy to edit by hand, but a second copy of the facts that goes out
  of date, which is how two earlier CV sites died.
- **A PDF library.** Full control, but text layout and accessibility tags would have to
  be written by hand. Chromium does both.
- **Three pages.** Room for everything, but British career guidance recommends two at
  most, and the third would hold the least relevant content.

## Consequences and trade-offs

- A new section on the site does not reach the PDF by itself; someone decides whether
  it belongs there.
- Printing the page from the browser still works and looks different from the PDF.
- `npm run pdf` builds the site a second time, which takes a few seconds.
- Private versions are not backed up by Git and have to be kept elsewhere.
- The base CV fills both pages, so a new entry means removing or shortening another.

## How we verify it

- `npm run pdf` fails in CI when a PDF has more than two pages or a Type 3 font.
- `tests/cv-documents.test.ts` checks that unknown ids are refused, that the quote is
  verbatim, that the public version has no phone number or photo and that Git ignores
  `cv-private/`.
