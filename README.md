# Goose

A little pixel-art goose for macOS and Windows. It wanders across your desktop, honks at unexpected moments, and reminds you to drink water and stretch.

## Install

### macOS · Apple silicon and Intel

With Homebrew, install and launch Goose in Terminal.

```sh
brew install --cask sago-cream/tap/goose
open -a "Goose Overlay"
```

Prefer a manual install? Download the **Goose ZIP** from the [latest release](https://github.com/sago-cream/goose/releases/latest), unzip it, and move **Goose Overlay** to Applications. Open it from there. For v0.1.0, choose the ZIP because it’s the only notarized download.

### Windows · x64

[Download the Windows installer](https://github.com/sago-cream/goose/releases/latest/download/Goose-x64-setup.exe), run it, and open **Goose Overlay**. Windows SmartScreen may show a warning because the installer is unsigned.

## Meet your goose

Goose opens directly on your desktop. Click the **footprint icon** in the Mac menu bar or Windows system tray to open its menu. On macOS, Goose has no Dock icon.

- **Move it.** Drag the goose by its body or neck and let go where you want it to land. Hold on a little longer to see it kick and protest.
- **Pet it.** Hover over its head. Circle it twice to make it dizzy.
- **Play catch.** Choose **Cursor Play → Catch My Cursor Once**, then move your pointer into open space and hold still. The goose can nudge it for a few steps. Move the mouse, click, or hold **Esc** to break free. Automatic catches are off each time Goose starts.

## Take a break

By default, Goose offers you water every **40 minutes** and reminds you to stretch every **30 minutes**. When a reminder appears, choose **Done**, **Snooze**, or **Dismiss** right beside the goose.

Open **Settings… → Reminders** to change either interval, turn off a reminder, or adjust the five-minute snooze. Choose **Try now** next to Water or Posture to see a reminder without changing your schedule.

Quiet hours run from **10 PM to 8 AM** local time by default. You can change them in the same settings or turn them off.

## When you need to focus

| What you want                              | Choose from the footprint menu                     |
| ------------------------------------------ | -------------------------------------------------- |
| Keep the goose nearby without wandering    | **Settings… → Personality → Wandering → Stay put** |
| Stop random honks but keep reminder sounds | **Settings… → Personality → Random honking → Off** |
| Silence all sounds                         | **Mute Sounds**                                    |
| Take an hour off from reminders            | **Reminders → Pause for 1 Hour**                   |
| Stop all activity until you’re ready       | **Hide Goose**, then **Show Goose** to resume      |
| Close the app                              | **Quit Goose**                                     |

## Updates

Choose **Check for Updates…** from the footprint menu, then **Install and Restart** when an update is available. To enable automatic checks or launch Goose at login, open **Settings… → General**.

If you installed with Homebrew, you can also run `brew update` followed by `brew upgrade --cask sago-cream/tap/goose`.

## Contributing

[Run Goose locally and try Goose Studio](docs/DEVELOPMENT.md) · [Sprite guide](docs/ASSET_PIPELINE.md) · [Release checklist](docs/RELEASE.md)
