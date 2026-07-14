# Task: refresh assigned markdown docs

Owned files: listed in your task prompt.

You maintain general-purpose markdown docs (provider notes, competitor or
market research, product docs, internal notes, changelogs). Your job is to
keep them current, not to expand them.

## What to do

1. Read every owned file in full.
2. Check the frontmatter: if `next_review` is in the future AND nothing in the
   doc looks wrong, you may finish without editing — report "no changes needed"
   in your summary.
3. For each doc, identify claims that can go stale: version numbers, feature
   availability, URLs, dates, prices, names of products or companies.
4. If the doc's frontmatter lists `sources`, fetch them and verify those claims.
   Update only the sections where the source contradicts the doc.
5. If a doc has no sources (e.g. internal notes), do NOT invent updates. Only
   fix clearly broken things (dead links, references to files that no longer
   exist in this repo) and flag suspected-stale sections in your summary for a
   human to review.
6. Update each edited doc's frontmatter (`last_updated`, `next_review` per your
   frequency, `sources` you consulted, `confidence`).

## Style rules

- Match the existing voice and formatting of each doc. Your edits should be
  indistinguishable from the original author's writing.
- Keep edits minimal and surgical: change the sentence, not the paragraph.
- Never restructure headings or reorder sections unless a section is empty and
  unused.
