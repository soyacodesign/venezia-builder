# Changesets

This repository uses [Changesets](https://github.com/changesets/changesets) to
track user-facing changes and version the package.

## Workflow

```bash
pnpm changeset          # describe a change and pick the bump
pnpm changeset:version  # apply version bumps and update CHANGELOG.md
pnpm changeset:publish  # publish the package (requires npm auth)
```

Commit the generated `.changeset/*.md` file with the change. `0.1.x` releases
stay on the `main` branch; a `1.0` release requires the editor/renderer contract
to be closed first.
