# VS Code setup

This repository includes workspace recommendations for local development. These settings do not install extensions automatically and do not grant ChatGPT access to the local filesystem or VS Code process.

## 1. Open the repository

1. In VS Code, choose **File → Open Folder**.
2. Open the cloned `Makhosini` repository root.
3. If prompted, review the recommended extensions and install only the ones you need.
4. Sign in to GitHub using the account authorized for this repository.

## 2. Recommended extensions

The `.vscode/extensions.json` file recommends:
- GitHub Pull Requests and Issues
- GitHub Copilot and Copilot Chat (subject to account availability)
- Prettier and ESLint
- Python and Pylance
- Cloudflare tooling
- SQLTools

Review extension publishers and permissions before installing. Copilot availability and features depend on the GitHub plan and organization policies.

## 3. Workspace settings

The `.vscode/settings.json` file enables format-on-save, consistent indentation, newline handling, and excludes generated folders from common file views. These are workspace-level defaults and can be overridden by local user settings.

## 4. Local preview tasks

Open **Terminal → Run Task** and select:
- **Preview World Engine (local only)** — serves the `world-engine` folder on port 4173.
- **Preview Service Desk (local only)** — serves the `app` folder on port 4174.

The tasks use Python's built-in HTTP server. They are for local static previews only; they do not run application backends, connect to production services, or deploy anything. Stop the task from the VS Code terminal when finished.

If the `python` command is not available on Windows, install Python from its official source and ensure it is on PATH, or adapt the task command to `py` on your machine.

## 5. Git workflow

1. Start from the intended development branch, not `master`.
2. Create a focused feature or fix branch.
3. Make a small change and inspect the Source Control diff.
4. Run the relevant tests locally.
5. Commit and push the branch.
6. Open a pull request against the intended development branch.
7. Review GitHub Actions results before merging.

Never commit credentials, API tokens, private customer data, local environment files, or production data. Use approved secret storage for credentials.

## 6. What this setup does not do

- It does not install VS Code, extensions, Python, Node.js, Wrangler, or database tools.
- It does not verify local extension installation or local task execution.
- It does not grant ChatGPT remote desktop access.
- It does not deploy to Cloudflare or change production resources.
- It does not enable paid services or change account security settings.

For changes to deployment, production, secrets, account access, or customer data, follow the project's approval and security process.
