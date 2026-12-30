# Contributing to isa-util

Thank you for helping improve this library! Bug reports, reproductions, tests, documentation and code contributions are all welcome.

## Report an issue

- Search [existing issues](https://github.com/yoonjonglyu/util-helper/issues) first.
- Include the package version or commit, environment and a minimal reproduction, expected and actual behavior.
- If possible, include a regression test or proposed fix. Please avoid real credentials or private data in examples.

## Develop and test

1. Fork or branch from the current development branch (`devlop`).
2. Install dependencies using `yarn install --frozen-lockfile`.
3. Make focused changes; preserve public API compatibility and existing behavior where applicable.
4. Add a regression test to the relevant module. Run `yarn test --runInBand` and `yarn build`.
5. Open a focused pull request against `devlop`, describing what changed and the actual verification results. Link the related issue and acknowledge others' contributions. Releases are subsequently merged into `main`.

## Credit and disclosure

Reports, reproductions and test proposals are valued contributions. When a fix is implemented by the maintainers, we will credit the relevant contributor(s) in the issue, PR or changelog. Use a Git `Co-authored-by` trailer for actual shared authorship only, with an accurate identity and the contributor's consent. If AI assistance was material, describe it transparently where relevant.

By submitting code, you contribute it under the project's [MIT license](LICENSE). Avoid adding external dependencies or breaking changes without discussion.
