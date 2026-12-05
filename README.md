# Yonder

**Yonder is a quiet desktop app that pauses your screen on a schedule so your eyes get to rest.**

Every 50 minutes it gently takes over the screen for 30 seconds and asks you to look into the distance. Every fourth break is longer: three minutes of guided box breathing.

## Why

Long screen sessions keep your eyes focused at the same short distance for hours. That steady near focus, combined with blinking less while concentrating, is a common cause of tired, dry and strained eyes. The usual advice is simple: look at something far away every so often. The hard part is remembering to do it. Yonder remembers for you, and makes the pause just firm enough that you actually take it.

## Features

- **Micro-breaks.** After each work interval, a 30-second full-screen pause with a soft frosted backdrop and a single prompt: look into the distance.
- **Box-breathing long breaks.** Every fourth break becomes a three-minute guided breathing exercise (4 seconds in, 4 hold, 4 out, 4 hold) with an animated square to follow.
- **Lives in the tray.** A small menu bar / system tray icon to pause, resume, take a break now or open the settings. No Dock or taskbar clutter.
- **Respects your time away.** Sleep and the lock screen do not count as work time.
- **Configurable timings.** Work interval, break lengths and how often the long break comes around can all be changed.
- **Skipping, with limits.** A keyboard shortcut can skip a break when you really need to, with a cooldown so it does not become a habit. It can be turned off entirely.
- **Launch at login.** Optional, using each operating system's own mechanism.
- **Private by design.** No accounts, no telemetry, no network requests of any kind. Settings are a small JSON file on your machine.
- **Every display.** Breaks cover all connected monitors.

## Screenshots

<!-- Screenshot: the 30-second micro-break overlay ("Look into the distance.") goes here. -->
<!-- Screenshot: the long break with the box-breathing square goes here. -->
<!-- Screenshot: the tray menu and the preferences window go here. -->

## Installation

Download the installer for your system from the [latest release](https://github.com/claudialbombin/yonder/releases/latest).

### macOS

1. Download [Yonder-mac-universal.dmg](https://github.com/claudialbombin/yonder/releases/latest/download/Yonder-mac-universal.dmg). It runs natively on both Apple Silicon and Intel Macs.
2. Open the disk image and drag **Yonder** into **Applications**.
3. Yonder is not yet signed with an Apple Developer certificate or notarized, so Gatekeeper will stop the first launch. To open it anyway:
   - In Finder, **right-click** (or Control-click) Yonder in Applications and choose **Open**, then confirm with **Open**.
   - On recent macOS versions you may instead need to try opening it once, then go to **System Settings > Privacy & Security** and click **Open Anyway** next to the message about Yonder.
   - Alternatively, from Terminal: `xattr -dr com.apple.quarantine /Applications/Yonder.app`

   You only need to do this once.

4. Yonder appears as a small icon in the menu bar. It has no Dock icon.

### Windows

1. Download [Yonder-windows-x64-setup.exe](https://github.com/claudialbombin/yonder/releases/latest/download/Yonder-windows-x64-setup.exe).
2. Run the installer. Because the installer is not code-signed yet, Microsoft Defender SmartScreen may show "Windows protected your PC". Click **More info**, then **Run anyway**.
3. Yonder starts in the system tray (bottom-right of the taskbar; it may be inside the overflow arrow). Right-click or left-click the icon for the menu.

### Linux

Two formats are provided:

- **Debian, Ubuntu, Linux Mint, Pop!\_OS and other Debian-based systems:** download [Yonder-linux-amd64.deb](https://github.com/claudialbombin/yonder/releases/latest/download/Yonder-linux-amd64.deb) and install it:

  ```sh
  sudo apt install ./Yonder-linux-amd64.deb
  ```

- **Fedora, openSUSE and other RPM-based systems:** download [Yonder-linux-x86_64.rpm](https://github.com/claudialbombin/yonder/releases/latest/download/Yonder-linux-x86_64.rpm) and install it with `sudo dnf install ./Yonder-linux-x86_64.rpm` (or your package manager's equivalent).

- **Any distribution (Arch, Fedora, and everything else):** download [Yonder-linux-x86_64.AppImage](https://github.com/claudialbombin/yonder/releases/latest/download/Yonder-linux-x86_64.AppImage), make it executable and run it:

  ```sh
  chmod +x Yonder-linux-x86_64.AppImage
  ./Yonder-linux-x86_64.AppImage
  ```

  Some distributions need `libfuse2` (called `fuse2` or `fuse-libs` on some systems) to run AppImages.

Yonder shows up in the system tray. On GNOME, tray icons require the "AppIndicator and KStatusNotifierItem Support" extension, which Ubuntu ships enabled by default.

## Using Yonder

Once it is running, there is nothing to do: work as usual and Yonder will step in when it is time for a break.

From the tray menu you can:

- see how long until the next break,
- **Pause** and **Resume** the timer (the icon changes while paused),
- **Take a break now**,
- **Restart work timer**,
- open **Preferences** (macOS) or **Settings** (Windows and Linux),
- quit.

If the menu bar is crowded, macOS may hide the icon (behind the notch, for example). Opening Yonder again from Applications, Launchpad or Spotlight brings up its preferences, which have a **Quit Yonder** button; while they are open Yonder also shows a Dock icon and quits with <kbd>Cmd</kbd>+<kbd>Q</kbd>.

During a break, if skipping is enabled and not cooling down, press <kbd>Cmd</kbd>+<kbd>Option</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd> on macOS or <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd> on Windows and Linux to skip it. The shortcut is shown at the bottom of the screen whenever it is available.

## Building from source

You need [Node.js](https://nodejs.org/) 22 or newer and Git.

```sh
git clone https://github.com/claudialbombin/yonder.git
cd yonder
npm install
npm start
```

To try the break screens without waiting 50 minutes, shorten the work interval for one run (the saved settings are not touched):

```sh
YONDER_WORK_SECONDS=10 npm start
```

Other useful commands:

```sh
npm test        # unit tests for the timer engine and the settings store
npm run lint    # ESLint
npm run dist    # build installers for the current OS into dist/
```

`npm run dist` produces the installers for the platform you run it on: a universal `.dmg` on macOS, an NSIS `.exe` on Windows, and `.AppImage`, `.deb` and `.rpm` on Linux (the `.rpm` needs `rpmbuild` installed). The GitHub Actions workflow in `.github/workflows/build.yml` builds all of them on every push and attaches them to a release when a `v*` tag is pushed.

## Configuration

All settings can be changed from the preferences window. They are stored as JSON in a file called `settings.json`:

| OS      | Location                                             |
| ------- | ---------------------------------------------------- |
| macOS   | `~/Library/Application Support/Yonder/settings.json` |
| Windows | `%APPDATA%\Yonder\settings.json`                     |
| Linux   | `~/.config/Yonder/settings.json`                     |

| Key                   | Default | Meaning                                               |
| --------------------- | ------- | ----------------------------------------------------- |
| `workMinutes`         | `50`    | Length of a work interval, in minutes                 |
| `microBreakSeconds`   | `30`    | Length of a short break, in seconds                   |
| `longBreakMinutes`    | `3`     | Length of a long break, in minutes                    |
| `longBreakEvery`      | `4`     | Every how many work intervals the break is long       |
| `allowSkip`           | `true`  | Whether the skip shortcut works                       |
| `skipCooldownMinutes` | `60`    | After a skip, how long before another skip is allowed |
| `launchAtLogin`       | `false` | Start Yonder when you sign in                         |

If you edit the file by hand, do it while Yonder is not running. Invalid values are replaced with the nearest allowed value; a file that cannot be read at all is set aside as `settings.json.broken` and the defaults are used.

## Contributing

Bug reports, ideas and pull requests are welcome. Please [open an issue](https://github.com/claudialbombin/yonder/issues) to discuss anything larger than a small fix before starting on it, and run `npm test` and `npm run lint` before opening a [pull request](https://github.com/claudialbombin/yonder/pulls).

## License

Yonder is released under the [MIT License](LICENSE).
