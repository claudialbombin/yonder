# Progress

One line per completed step, newest last.

- Step 0, Project scaffolding: Electron shell, lint and format config, license, shared constants (#1)
- Step 1, Timer engine: pure state machine with Jest tests for cycles, pause, sleep and skip (#2)
- Step 2, Overlay UI (micro-break): full-screen frosted micro-break overlay on every display, wired to the engine (#3)
- Step 3, Long-break box breathing: three-minute guided 4-4-4-4 breathing square on every fourth break (#4)
- Step 4, Tray icon and settings window: tray menu with pause and break now, preferences window, persisted settings, launch at login (#5)
- Step 5, Packaging and installers: electron-builder config for dmg, nsis, AppImage, deb and rpm, app icons, CI build matrix (#6)
- Step 6, README: full README with install notes per OS, build steps and settings reference (#7)
- Step 7, GitHub Pages site: calm landing page in docs/ with live breathing demo, OS-aware downloads and EN/ES toggle (#8)
- Step 8, QA and polish: workflow actions moved off the deprecated Node 20 runtime; tests, lint, start and dist checked (#9)
- Follow-up, 1.0.1: a Quit button in the preferences, a Dock icon while they are open, and reopening the app brings them up, for when the menu bar icon is hidden (#10)
- Follow-up, 1.0.2: a value typed in the preferences is kept when the window closes (#14), and a break's time starts once it is fully on screen (#15)
- Follow-up, 1.1.0: the default short break is now 60 seconds and the default long break 5 minutes, in the app, README and site
- Follow-up, site: stronger text contrast, keyboard and reduced-motion support, link preview image, privacy note, a 404 page, and corrected macOS requirements and first-launch steps (#17)
- Follow-up, legal pages: privacy policy, terms and legal notice linked from every footer, icons in the usual sizes, a sitemap and image credits (#18)

## Summary

All nine steps are merged. Yonder runs from the tray or menu bar, pauses the screen for 60 seconds after every 50 minutes of work, and turns every fourth break into five minutes of guided box breathing. Sleep and the lock screen do not count as work time, and every timing can be changed in the preferences. The 57 unit tests pass, and lint and formatting are clean. CI builds the macOS universal dmg, the Windows installer, and the Linux AppImage, deb and rpm. A `v*` tag publishes them as a release. The README covers installing on each OS and building from source, and the site in `docs/` is served by GitHub Pages with an EN/ES switch.

Not yet verified by hand: the Windows and Linux builds were produced but not run on a real machine, and launch at login was only checked on macOS. To see a break quickly, start the app with `YONDER_WORK_SECONDS=10 npm start`.
