# Domain Docs

How engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root (canonical glossary name — do not create a separate `CONTEXT.md`).
- **`docs/adr/`**: read ADRs that touch the area you're about to work in.

If either doesn't exist yet, **proceed silently**. Don't flag their absence or suggest creating them upfront. Add entries lazily through `codebase-architecture` or `planning` when terms or decisions actually get resolved.

## File structure

Single-context repo:

```
/
├── GLOSSARY.md
├── docs/adr/
│   ├── 0001-single-studio-tenancy.md
│   └── 0002-supabase-auth-migration.md
├── apps/
├── packages/
└── supabase/
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, refactor proposal, hypothesis, or test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If a concept isn't in `GLOSSARY.md` yet, either reconsider the term or note it as a gap to record.

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0002 (supabase auth migration), but worth reopening because…_
