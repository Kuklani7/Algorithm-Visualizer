# Contributing

Problems and suggestions are welcome as issues. For a mistake in an algorithm, please add the input, the step
and what you expected; a shared link contains the first two.

## Setup

Node.js 22 or later.

```bash
npm install
npm run dev
```

## Before a pull request

```bash
npm run format
npm run typecheck
npm run lint
npm test
npm run test:e2e
```

- To add an algorithm, follow [docs/adding-an-algorithm.md](docs/adding-an-algorithm.md).
- [CLAUDE.md](CLAUDE.md) lists the rules of the code base, such as which folders may use React.
- Tests compare with an independent solution, never with the output of the code under test.
- Keep a pull request to one topic, and describe how you have checked it.

The project has no license yet. Until it has one, contributions can be discussed but not reused elsewhere.
