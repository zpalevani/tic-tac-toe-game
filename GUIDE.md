# Guide: Two Tic Tac Toe versions, one Git repo, pushed to GitHub

You'll end up with **one GitHub repository** holding **two branches**:

| Branch | What's in it |
|---|---|
| `main` | The Claude version (already built and committed for you) |
| `google-ai-studio` | The Google AI Studio version (you'll paste it in) |

**Quick vocabulary**
- **Repository (repo):** a project folder that Git tracks.
- **Commit:** a saved snapshot of your files, with a message.
- **Branch:** a separate line of snapshots. Switching branches swaps the files in the folder to that branch's version.
- **Push:** upload your commits to GitHub.

All commands below are typed in PowerShell (VS Code → Terminal → New Terminal).

---

## Step 0 — Already done for you

Inside `C:\Users\zpale\.claude\projects\Tic Tac Toe`:
- `index.html`, `style.css`, `code.js` — the Claude version
- Git is set up, with the Claude version saved on `main`
- A second branch, `google-ai-studio`, exists (right now it's a copy of `main` — Step 2 replaces its files)

Open the folder in the terminal:

```powershell
cd "C:\Users\zpale\.claude\projects\Tic Tac Toe"
```

Check where you are (shows your branch and anything unsaved):

```powershell
git status
```

---

## Step 1 — Play the Claude version

Double-click `index.html`. It opens in your browser. No server needed.

---

## Step 2 — Add the Google AI Studio version

1. Go to [aistudio.google.com](https://aistudio.google.com) and ask it for a tic tac toe game with three files named `index.html`, `style.css`, and `code.js`.
2. In the terminal, switch to the AI Studio branch:

   ```powershell
   git switch google-ai-studio
   ```

   Your folder's files now belong to this branch.
3. Open each of the three files in VS Code, **delete everything**, and paste in AI Studio's version. Save.
4. Double-click `index.html` to make sure it works.
5. Save a snapshot (commit):

   ```powershell
   git add index.html style.css code.js
   ```

   ```powershell
   git commit -m "Tic tac toe built with Google AI Studio"
   ```

6. Switch back to the Claude version any time:

   ```powershell
   git switch main
   ```

   Watch the files change back — that's branches working.

> ⚠️ Always commit (or undo) your changes before switching branches. `git status` tells you if anything is unsaved.

---

## Step 3 — Create an empty repo on GitHub

1. Sign in at [github.com](https://github.com) → click **+** (top right) → **New repository**.
2. Name it, e.g. `tic-tac-toe`.
3. Pick **Public** or **Private**.
4. **Leave every "Add README / .gitignore / license" box unchecked** — your repo already has files, and those boxes would cause a conflict.
5. Click **Create repository**. Copy the URL it shows (looks like `https://github.com/YOUR-USERNAME/tic-tac-toe.git`).

---

## Step 4 — Connect your folder to GitHub

Replace the URL with yours:

```powershell
git remote add origin https://github.com/YOUR-USERNAME/tic-tac-toe.git
```

`origin` is just the nickname for "my GitHub copy". Check it:

```powershell
git remote -v
```

---

## Step 5 — Push both branches

```powershell
git push -u origin main
```

```powershell
git push -u origin google-ai-studio
```

- The first time, a GitHub sign-in window pops up in your browser. Sign in there — **never paste a password or token into the terminal or a chat.**
- `-u` remembers the link, so next time plain `git push` works.

---

## Step 6 — Check on GitHub

Refresh your repo page. Click the branch dropdown (says **main**) — you'll see both `main` and `google-ai-studio`. Switch between them to compare the code.

Optional — make `main` the default (it usually already is): **Settings → General → Default branch**.

---

## Everyday cheat sheet

| I want to… | Command |
|---|---|
| See what changed / which branch I'm on | `git status` |
| List branches | `git branch` |
| Switch branch | `git switch <branch-name>` |
| Save a snapshot | `git add .` then `git commit -m "message"` |
| Upload | `git push` |
| See history | `git log --oneline` |

## Troubleshooting

- **"rejected… fetch first"** — GitHub has something your folder doesn't (usually you ticked "Add README"). Run `git pull origin main --allow-unrelated-histories`, then push again.
- **"remote origin already exists"** — run `git remote set-url origin <your-url>`.
- **Switch refused: "your local changes would be overwritten"** — commit your changes first (Step 2.5), then switch.
