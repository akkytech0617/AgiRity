# AgiRity

[![CI](https://github.com/akkytech0617/AgiRity/actions/workflows/ci.yml/badge.svg)](https://github.com/akkytech0617/AgiRity/actions/workflows/ci.yml)
[![Release](https://github.com/akkytech0617/AgiRity/actions/workflows/release.yml/badge.svg)](https://github.com/akkytech0617/AgiRity/actions/workflows/release.yml)

> Start working in 3 seconds, not 3 minutes

[日本語](README_ja.md)

## Overview

Tired of the daily "ritual" of "open VS Code, then Slack, then GitHub in Chrome..."?

AgiRity is a workspace management tool that lets you define workspaces for each project or task, organize required apps in one place, and launch them with a single click.

## Features

- **Workspace Management** - Create, edit, and save workspaces locally as YAML
- **App Management** - Centrally manage apps per workspace
- **Batch App Launching** - Launch items in workspace order, or launch a saved preset
- **Multiple URL Opening** - Open multiple URLs in your default browser
- **Folder Opening** - Open folders with the OS default application

To delete a workspace, open **Edit Workspace** from the sidebar and choose **Delete Workspace** under **Danger Zone**. Your apps and files are not affected.

`waitTime` and `dependsOn` are stored settings only; delays and dependency-aware launching are not implemented. App-specific folder arguments need verification; see [Supported apps](docs/implementation/supported_apps.md).

## Quick Start

### Installation

> Currently in early development. No release builds available yet.

To try the development version:

Install and activate [mise](https://mise.jdx.dev/getting-started.html) in your shell first. The project pins Node.js 26 in `mise.toml`.

```bash
git clone https://github.com/akkytech0617/AgiRity.git
cd AgiRity
mise install
npm ci
mise run dev
```

### Basic Usage

1. Create a new workspace
2. Add apps and URLs you want to launch
3. Click "Launch"

## Development

### Checks and tests

```bash
mise run check       # Lint, format, and type checks
mise run test        # Unit tests
mise run e2e         # Dev-mode E2E subset
mise run test-e2e    # Full Electron E2E suite (GUI required)
mise run ci          # Checks, unit tests, dev-mode E2E, build, then clean
```

`npm ci` runs the Vite+ setup through `prepare`. Git hooks require mise on PATH: pre-commit runs `check`; pre-push runs `test` and the full Electron suite (`test-e2e`).

GitHub CI runs checks, coverage, and a build on Ubuntu for every PR. PRs labeled `macos`, pushes to `main`, and manual runs also build on macOS. Each build runs the Electron launch and reload smoke test. Tag-triggered release processing is disabled, with manual dispatch as an exception. See the [Development workflow](docs/development/workflow.md) for setup, security checks, and review/release policy.

## Roadmap

| Phase             | Status            | Description                               |
| ----------------- | ----------------- | ----------------------------------------- |
| **Phase 1 (MVP)** | 🚧 In Development | Workspace management, batch app launching |
| **Phase 2**       | 📋 Planned        | Tool registry, config export/import       |
| **Phase 3**       | 💭 Concept        | CLI, MCP integration, cloud sync          |

For details, see [Requirements Document](docs/product/01_requirment.md).

## Documentation

- [Requirements](docs/product/01_requirment.md)
- [Architecture](docs/design/architecture.md)
- [Testing Strategy](docs/implementation/testing_strategy.md)
- [Development workflow](docs/development/workflow.md)

## Contributing

TBD

## License

MIT
