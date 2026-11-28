# Tic Tac Toe, Built Two Ways

The same game built with two AI tools, **Claude** and **Google AI Studio**, kept side by side in one repository so they're easy to compare.

## ▶ Play it live

| | Link |
|---|---|
| **Home page (pick a version)** | https://zpalevani.github.io/tic-tac-toe-game/ |
| Claude version | https://zpalevani.github.io/tic-tac-toe-game/claude/ |
| Google AI Studio version | https://zpalevani.github.io/tic-tac-toe-game/ai-studio/ |

## How the repo is organized

Each version lives on its own **branch** (a separate copy of the project's files):

| Branch | Version | Files |
|---|---|---|
| `main` (default) | Claude | `index.html`, `style.css`, `code.js` |
| `google-ai-studio` | Google AI Studio | `index.html`, `style.css`, `code.js` |

Use the branch dropdown at the top of the file list on GitHub to switch between them.

## What I did

1. **Set the rules.** Plain HTML, CSS and JavaScript only, with the same three file names (`index.html`, `style.css`, `code.js`) for both versions. No libraries and no build step.
2. **Built the Claude version** on `main`, asking for maximum creativity and style.
3. **Built the Google AI Studio version** on `google-ai-studio`. Its first version was two-player only, so I asked AI Studio to add a computer opponent.
4. **Tested both** in the browser, including a 300-game test to check that each bot can't be beaten.
5. **Fixed one bug** in the AI Studio version: pressing *Restart Round* while the bot was "thinking" let the bot move onto the new, empty board. This is the only change on that branch that didn't come from AI Studio, and its commit message says what it fixed.
6. **Used Git for version control**, then pushed both branches to GitHub.
7. **Published both versions on GitHub Pages** at one web address, using a GitHub Actions workflow (see below).
8. **Protected my privacy:** commits use my private GitHub `noreply` email address instead of my personal one, and a `.gitignore` file keeps secret files like `.env` out of the repo.

## Comparing the two versions

| Feature | Claude | Google AI Studio |
|---|---|---|
| Play against a friend | ✅ | — |
| Play against the computer | ✅ 3 levels: Easy, Smart, Genius | ✅ one unbeatable level |
| Unbeatable bot (minimax) | ✅ Genius level | ✅ |
| Who goes first | Takes turns each round | You always go first |
| Scores kept after refreshing the page | ✅ | — |
| Animations | Marks draw themselves, a line across the winning row, glowing background | Marks pop in, winning cells glow |
| Confetti and sound effects | ✅ | ✅ |
| Keyboard play (arrow keys + Enter) | ✅ | — |
| Screen reader descriptions | Row and column for each cell | Basic labels |
| Reduced motion setting respected | ✅ | — |

*Minimax* means the bot looks ahead at every possible move to always pick the best one.

## How publishing works

The file [.github/workflows/pages.yml](.github/workflows/pages.yml) is an automation that:

1. Takes the game files from both branches.
2. Puts them in `/claude/` and `/ai-studio/` folders, with a small home page ([.github/pages-home.html](.github/pages-home.html)) linking to both.
3. Publishes the result to GitHub Pages.

It runs **automatically on every push to `main`**. After changing the `google-ai-studio` branch, run it by hand: **Actions → Publish both games → Run workflow**.

## Run it on your computer

1. Download or clone the repo.
2. Switch to the branch you want (`git switch main` or `git switch google-ai-studio`).
3. Double-click `index.html`. No installs or server needed.

## More

- [GUIDE.md](GUIDE.md): a step-by-step walkthrough of the Git and GitHub setup (branches, commits, pushing).
