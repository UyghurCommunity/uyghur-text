# Contributing

## Development

Use Node.js 18 or later. Clone the repository, branch from `main` and work in the root. The SDK has no dependencies to install and no build step.

```sh
npm run check
npm test
npm pack --dry-run --ignore-scripts
python3 -m http.server 4173
```

Verify workbench changes at desktop and narrow mobile widths. Exercise keyboard navigation and both directions, and test with reduced motion enabled. Use synthetic examples instead of private source text.

## Text-processing changes

- Add deterministic fixtures with UTF-16 offsets and an explanation of the expected behavior.
- Cite Unicode or orthographic sources for repertoire, segmentation or normalization decisions.
- Keep SDK modules DOM-free and preserve the public ESM exports and TypeScript types.
- Make destructive text operations opt-in and keep original input available for comparison.
- Mark new Uyghur copy for native-speaker review. Include its intended meaning and where it appears.
- Describe user-facing changes in the changelog and the public API docs.

Open one focused pull request against `main` and summarize the verification you ran. See the [architecture](docs/architecture.md) and [API reference](docs/api.md) for module boundaries and contracts.
