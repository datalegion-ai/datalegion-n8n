# Releasing

npm releases come only from `publish.yml`, on a `vX.Y.Z` tag: n8n verifies community nodes only when they are published from GitHub Actions with an npm provenance statement, and `prepublishOnly` refuses a publish from anywhere else.

## Who can publish

- **npm:** Trusted Publishing only. The package trusts `datalegion-ai/datalegion-n8n`, workflow `publish.yml`, environment `npm`, and refuses token publishes ("Require two-factor authentication and disallow bypass 2fa tokens" in the package settings). There is no npm token anywhere.
- **GitHub:** the `npm` environment deploys only from `v*.*.*` tags, and only repository admins (datalegion-engineering, which makes the release tags, is one) can create, move or delete `v*` tags. Both are managed as code with the rest of our GitHub settings.
- **Secrets:** only `DATALEGION_API_KEY`, a test key, for the live tests in `test.yml` and `publish.yml`. Pull requests from forks never receive it.

## Verification on n8n Cloud

Verified on n8n Cloud through the [n8n Creator Portal](https://creators.n8n.io/nodes); it shows in the nodes panel there. Resubmit only if n8n asks.

## Every release

1. Start each PR's title with its kind: `fix:` for a fix, `feat:` for a new operation or field, `feat!:` for a change that breaks a workflow, and `ci:`, `docs:`, `chore:` and the like for work users don't notice. `pr-title.yml` checks it.
2. release-please keeps one open PR with the next version and its changelog, worked out from those titles. Merge it to release. It tags the merge, and `publish.yml` runs the tests, then lints, builds and publishes with provenance.

To release by hand instead, bump `version` in `package.json` and `.release-please-manifest.json` in a PR, run `npm install` so `package-lock.json` matches, merge, and push the tag as a repository admin: `git tag vX.Y.Z && git push origin vX.Y.Z`.

A published version can't be replaced; fix forward with a new version.
