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
- **Settings** (the gear button in the top bar) has the **Update automatically** switch and a **Check for updates** button. See [Updates](#updates).
- The **Download your game here** bar has two link buttons. Each button opens its site in your browser.
- The settings are saved as JSON: `%APPDATA%\Ankey Launcher\settings.json`.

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

This makes `dist\AnkeyLauncher-Setup-0.3.0.exe`. Double-click it and follow the steps. The installer puts Ankey Launcher on your PC, adds a desktop shortcut and a Start menu entry, and adds "Ankey Launcher" to Apps in Windows Settings so you can uninstall it later. You do not need Node.js after the install.

To make a single file with no install instead, run `npm run dist:portable`. It makes `dist\AnkeyLauncher.exe`.

## Get the installer from GitHub

GitHub builds the installer for you in the cloud on a Windows machine (file `.github/workflows/build-windows.yml`):

- **Direct download (easy):** every push to a branch builds the installer and puts it on the **Releases** page as **Ankey Launcher - latest build**. Open **Releases**, open that release, and download `AnkeyLauncher-Setup-0.3.0.exe` under **Assets**. Do not download `latest.yml`: the app uses it for updates.
- **Stable release:** on GitHub, go to **Releases > Draft a new release**, type a tag like `v0.2.0`, and publish. The workflow attaches the installer to that tagged release.
- **Build details:** open the **Actions** tab, click the latest **Build Windows installer** run, then download **AnkeyLauncher-Setup** under **Artifacts**.

The build has no code-signing certificate, so Windows SmartScreen can show a warning on first run ("More info" then "Run anyway").

## Updates

Ankey Launcher updates itself from the GitHub Releases page (the repo set in `build.publish` in `package.json`). This works in the installed app only, not with `npm start`.

- When the app starts, it asks GitHub for the newest release and reads the `latest.yml` file on that release.
- If the release has a higher version, the app downloads the installer in the background. When the download is done, a toast says the update is ready.
- The update installs when you quit the app. To install it at once, open **Settings** and press **Restart and update**. The app closes, installs the new version, and opens again by itself.
- In **Settings** you can turn **Update automatically** off. Then the app does not check GitHub on start and does not install a downloaded update when you quit. **Check for updates** still works when you press it.
- **Check for updates** asks GitHub right away. If the version is the same or older, it says "You have the newest version".

### Publish an update

1. Change `"version"` in `package.json` to a higher number. For example, `0.3.0` to `0.4.0`.
2. Push the change. The workflow builds `AnkeyLauncher-Setup-0.4.0.exe` and `latest.yml`, and puts both on the **latest** release (or on a `v0.4.0` release if you push a tag).
3. Installed apps with `0.3.0` find the `0.4.0` release on their next start and update to it. Apps with the same version do not update, because `latest.yml` has the same version.

## Change the download links

Open `lib/links.js`. The `LINKS` list at the top has two entries:

```js
const LINKS = [
  { label: 'Steam', url: 'https://store.steampowered.com/' },
  { label: 'Epic Games Store', url: 'https://store.epicgames.com/' },
];
```

- `label` is the text on the button.
- `url` is the site that opens in your browser. It must start with `https://` or `http://`.

Add or remove entries to change how many buttons you see. Start the app again after the change. For the installed app, build a new installer.

## Run the tests

```
npm test
```

## Files

- `main.js` - Electron main process: window, folder picker, library file, starting the `.exe`
- `preload.js` - small bridge between the window and the main process
- `lib/scan.js` - finds `.exe` files in a folder
- `lib/settings.js` - reads and writes `settings.json` (the update switch)
- `lib/updater.js` - checks GitHub Releases, downloads a new version, installs it
- `lib/links.js` - the two download link buttons shown in the app
- `app/` - the window: `index.html`, `styles.css`, `renderer.js`
- `test/scan.test.js`, `test/settings.test.js` - tests for the `.exe` scan and the settings file
