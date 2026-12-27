# Ankey Launcher

A small, fast game and app launcher for Windows, written in Rust.

You pick the folder that holds the `.exe` file. The launcher finds the `.exe` files in that folder and its subfolders. You choose one, give it a name, and it appears in your list. Click **Launch** to start it.

## What it does

- **Add folder...** opens a folder browser. Go to the folder, then click **Use this folder**.
- The **Add app** window shows the `.exe` files it found. Pick one and edit the name if you like.
- **Launch** starts the `.exe`. The working folder is the folder of the `.exe`.
- **Remove** takes the entry out of your list.
- If an `.exe` was moved or deleted, it shows in red and **Launch** is disabled.
- The list is saved after each change, so it is there the next time you open the launcher.

## Build on Windows

1. Install Rust from <https://rustup.rs>.
2. Open a terminal in this folder and run:

   ```
   cargo build --release
   ```

3. The program is `target\release\ankeylauncher.exe`. Copy it to any folder you like and run it.

## Where the list is saved

- Windows: `%APPDATA%\ankeylauncher\library.json`
- Linux: `~/.config/ankeylauncher/library.json`

## Run the tests

```
cargo test
```
