# CV documents

The two PDFs on the site are the **base CV**: two A4 pages, one in Polish and one in English, short enough to be read in a minute or two. They are printed from `src/content/`, the same files the site
uses ([ADR-0015](adr/en/0015-cv-as-a-document.md)).

| What to change                               | Where                      |
| :------------------------------------------- | :------------------------- |
| A fact: job, project, certificate, education | the file in `src/content/` |
| Choice and order of facts, summary, headline | `src/content/cv/base.yaml` |
| Look: type, spacing, header                  | `src/cv/document.css`      |

## A version for one job offer

1. Copy `src/content/cv/base.yaml` to `cv-private/<name>.yaml`, for example
   `cv-private/product-lead.yaml`. Git ignores the folder, because the repository is
   public and the list of offers is not.
2. Edit the copy:
   - **`headline`, `summary`, `qualifications`:** answer the offer's first requirements in its own words,
     as long as they are true.
   - **`experience`, `projects`, `competencies`:** put the most relevant
     ids first and leave out the rest. The ids are in the other files of `src/content/`.
     An id that does not exist stops the build.
   - **`certificates`:** up to six ids that match the offer. The site keeps the full list.
   - **`sections`:** change the order, for example competencies before experience.
   - **`phone`** (optional): a number for this employer only.
   - **`consentClause`** (optional): only when the offer asks for it. Under Article 22¹ of
     the Polish Labour Code an employer needs no consent to process a standard CV, but
     some Polish recruiters still look for the clause.
   - **`photo`:** `[pl]` prints the photo on the Polish CV. Only when the offer asks for one:
     some recruitment systems cannot read a CV that contains an image.
3. Run `npm run pdf -- <name>`. The PDFs land in `cv-private/<name>/`. The command fails
   when a version is longer than two pages.

A fact that is missing from `src/content/` is added there first, so the site and every
CV version keep telling the same story.
