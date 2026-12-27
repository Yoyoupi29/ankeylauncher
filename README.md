# Ankey Launcher

A clean launcher for the games and apps on your Windows PC. Pick the folder that holds the `.exe` file, and press **Play** to start it.

Built with Electron: HTML, CSS and JavaScript.

## What it does

- **Add game** opens the Windows folder picker. The launcher finds the `.exe` files in that folder and its subfolders (up to 3 levels deep).
- If there are several `.exe` files, you pick the right one and can edit the name.
- **Play** starts the `.exe` with its own folder as the working folder. Double-click a card to start it too.
- The card shows the real icon of the `.exe` on Windows. If there is no icon, it shows a colored tile with the first letter.
- **Open folder** (the folder button) shows the game folder in File Explorer. The bin button removes the entry.
- If an `.exe` was moved or deleted, the card shows **Missing** and **Play** is disabled.
- The library is saved as JSON after each change: `%APPDATA%\Ankey Launcher\library.json`.

## Run it on Windows

1. Install Node.js (LTS) from <https://nodejs.org>. Run the installer and click Next with the default options.
2. Open the `ankeylauncher` folder in a terminal and run:

   ```
   npm install
   npm start
   ```

3. The launcher window opens.

## Install it on Windows (setup EXE)

```
npm run dist
```

This makes `dist\AnkeyLauncher-Setup-0.2.0.exe`. Double-click it and follow the steps. The installer puts Ankey Launcher on your PC, adds a desktop shortcut and a Start menu entry, and adds "Ankey Launcher" to Apps in Windows Settings so you can uninstall it later. You do not need Node.js after the install.

To make a single file with no install instead, run `npm run dist:portable`. It makes `dist\AnkeyLauncher.exe`.

## Get the installer from GitHub

GitHub builds the installer for you in the cloud on a Windows machine (file `.github/workflows/build-windows.yml`):

- **Direct download (easy):** every push to a branch builds the installer and puts it on the **Releases** page as **Ankey Launcher - latest build**. Open **Releases**, open that release, and download `AnkeyLauncher-Setup-0.2.0.exe` under **Assets**.
- **Stable release:** on GitHub, go to **Releases > Draft a new release**, type a tag like `v0.2.0`, and publish. The workflow attaches the installer to that tagged release.
- **Build details:** open the **Actions** tab, click the latest **Build Windows installer** run, then download **AnkeyLauncher-Setup** under **Artifacts**.

The build has no code-signing certificate, so Windows SmartScreen can show a warning on first run ("More info" then "Run anyway").

## Run the tests

```
npm test
```

## Files

- `main.js` - Electron main process: window, folder picker, library file, starting the `.exe`
- `preload.js` - small bridge between the window and the main process
- `lib/scan.js` - finds `.exe` files in a folder
- `app/` - the window: `index.html`, `styles.css`, `renderer.js`
- `test/scan.test.js` - tests for the `.exe` scan
