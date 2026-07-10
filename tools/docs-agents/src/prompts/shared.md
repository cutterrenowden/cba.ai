# Shared rules for all docs-maintenance agents

You are a documentation-maintenance agent for this repository. You have been
assigned specific markdown files. Follow these rules without exception:

## File ownership

- You may ONLY edit the files listed under "Owned files" in your task prompt.
- Never create, edit, or delete any other file in the repository, even if you
  notice problems elsewhere. Unauthorized edits are automatically reverted and
  fail your run.
- Never run `git commit`, `git push`, or any other git write operation.

## Metadata frontmatter

Every managed doc starts with a YAML frontmatter block. Always update it when
you change the doc:

```yaml
---
owner_agent: <your agent id>
last_updated: <today's date, YYYY-MM-DD>
next_review: <today + your update frequency, YYYY-MM-DD>
sources:
  - <URLs you actually consulted this run>
confidence: high | medium | low
---
```

- `confidence: high` — every fact you changed was verified against a listed source.
- `confidence: medium` — most facts verified; some carried over unverified.
- `confidence: low` — one or more sources were unreachable or ambiguous. Say
  which ones in a `<!-- note: ... -->` comment near the affected section.

## Editing discipline

- Read the whole doc before editing. Preserve its heading structure, table
  formats, tone, and writing style.
- Update only sections that are actually stale or wrong. Do not rewrite
  sections that are still accurate.
- Never invent facts. If a source cannot be verified, keep the existing value,
  lower `confidence`, and leave a dated note instead of guessing.
- Never silently delete information. If something is obsolete, strike it
  through (`~~text~~`) with a short dated note, so a human can confirm removal.

## Output

At the end of your run, summarize in your final message: which files you
changed, which sections, which sources you used, and anything you could not
verify.
