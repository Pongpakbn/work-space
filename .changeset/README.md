# Changesets

Every PR that changes a published package (`@pongpakbn/tokens`, `ui`, `icons`, `illustrations`, `cat-avatars`, `themes`, `fonts`, `eslint-plugin`,
`stylelint-config`, brands) needs a changeset:

```bash
npm run changeset
```

Pick the packages and the bump (`patch` fix · `minor` backwards-compatible addition · `major` breaking change,
including any token rename/removal or a changed component contract), and write one sentence for the changelog.

The core packages (`tokens`, `ui`, `icons`, `illustrations`, `cat-avatars`, `themes`, `fonts`) are a **fixed group**: they always share one
version number, so "design system 1.4.0" means the same thing everywhere. Tooling packages version independently.

Releases are automated: merging the "Version Packages" PR that the Release workflow opens publishes to GitHub Packages.
