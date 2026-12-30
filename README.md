# Practicano

Practice recalling code from memory in a browser or an Electron window on macOS. Snippets are plain text and are never executed.

## Run locally

Use Node.js 24 or newer and run `npm ci` once.

- `npm run dev` starts the live browser preview at [127.0.0.1:5173](http://127.0.0.1:5173).
- `npm start` builds the frontend and opens the Electron app.
- `npm run build` checks TypeScript and creates the production frontend in `dist/`.

The browser and Electron each keep their own exams and preferences in local storage. Existing snippets appear in **My Exam**. A refresh resets the current recall session.

## Install on an Apple silicon Mac

Download the latest Apple silicon installer from [GitHub Releases](https://github.com/orbin123/practicano/releases/latest). Open the DMG and drag **Practicano** into **Applications**. Eject the disk image and launch the app from Applications. It works offline without the preview server.

The app opens in full screen on macOS. Use the top-right screen button to switch between full screen and a window. **⌘ +** and **⌘ −** zoom both code panes. **⌘ 0** resets the size. The controls at the bottom right do the same thing. Wrapped text keeps its original line number and counts as one line during practice.

## Restore or re-export after a lab reset

Install Git and Node.js 24 or newer. Sign in to GitHub as `orbin123` or with an account that has access to the private repository. With GitHub CLI, run `gh auth login` and `gh auth setup-git` to set up HTTPS access.

```sh
git clone https://github.com/orbin123/practicano.git
cd practicano
npm ci
npm run dist:mac
```

Cloning restores the Git history and sets up `origin` automatically. The last command builds the Apple silicon installer on macOS and writes it to `release/Practicano-0.2.0-arm64.dmg` for version 0.2.0. The app uses an ad hoc signature. To work from the exact source for that release, run `git switch --detach v0.2.0` before `npm ci`.

To preserve desktop exams, theory notes, snippets, and preferences across a reset, quit Practicano and copy `~/Library/Application Support/Practicano/Local Storage` to a location that will survive the reset. Restore that folder to the same path while the app is closed. Browser data is stored in its own browser profile and needs a separate backup.

## Practice

Use the exam picker next to **Practicano** to create a named exam or switch between exams. Each exam keeps its own practical snippets and theory notes.

In **Theory**, write in plain text or Markdown. Use `$x^2$` for inline equations, or put `$$` on separate lines before and after a display equation. Click any block to hide it, recall it from memory, then click again to check.

Open **Snippets** to choose an example or add your own. Use the pencil in the reference header to edit the selected snippet before a round.

Choose **File by file** when adding a practical that spans several files. Give each file a name and paste its code in practice order. Complete the current file to unlock the next one.

Use the optional **Question** field to add a prompt that stays visible throughout practice.

Choose a level in **Settings** or the level menu. Press **Start practice**, read the highlighted code on the right, then hide it. Type it on the left. A match reveals the code and selects the next section. Peeking clears only the current attempt.

- **Level 1** covers one nonblank line at a time.
- **Level 2** uses blank lines as separators and splits longer blocks into groups of up to six lines.
- **Level 3** covers the entire snippet, including blank lines.

Indentation is filled in for you. Spacing and punctuation must match. Saving a snippet normalizes line endings, strips trailing whitespace, and removes outer blank lines.

Press **⌘ Enter** to start, hide, or peek, depending on the current step. On Windows and Linux, use **Ctrl Enter**.

## Verify

- `npm test` checks grouping, matching, and peek resets.
- `npm run test:browser` exercises the practice flow and library using an installed Google Chrome.
