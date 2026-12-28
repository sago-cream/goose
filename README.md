<h1 align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/goose.png">
    <img src="docs/assets/goose.gif" alt="Goose" width="100%">
  </picture>
</h1>

<p align="center">
  <strong>A pixel-art desktop pet for macOS and Windows.</strong><br>
  It waddles across your screen, reminds you to drink water and stretch, and occasionally honks at nothing.
</p>

<p align="center">
  <a href="#macos">Install on macOS</a> &nbsp; · &nbsp;
  <a href="https://github.com/sago-cream/goose/releases/latest/download/Goose-x64-setup.exe">Download for Windows</a> &nbsp; · &nbsp;
  <a href="https://github.com/sago-cream/goose/releases">Release notes</a>
</p>

## Install

### macOS

On Apple silicon or Intel, install and launch Goose with Homebrew.

```sh
brew install --cask sago-cream/tap/goose
open -a "Goose Overlay"
```

Without Homebrew, download the **Goose ZIP** from the [latest release](https://github.com/sago-cream/goose/releases/latest). Unzip it, move **Goose Overlay** to Applications, and open it. For v0.1.0, the ZIP is the only notarized download.

### Windows

Run the [Windows x64 installer](https://github.com/sago-cream/goose/releases/latest/download/Goose-x64-setup.exe) and open **Goose Overlay**. SmartScreen may show a warning because the installer is unsigned.

## Meet your goose

**Drag it** to a new spot. Hold on a little longer and it’ll kick and protest. **Pet it** by hovering over its head, or circle it twice to make it dizzy.

Click the **footprint icon** in the Mac menu bar or Windows system tray for controls. On macOS, Goose has no Dock icon.

- **Try a break.** Open **Settings… → Reminders** and choose **Try now**. Answer right beside the goose with **Done**, **Snooze**, or **Dismiss**.
- **Play catch.** Choose **Cursor Play → Catch My Cursor Once**, then hold your pointer still in open space. The goose can nudge it for a few steps. Move, click, or hold **Esc** to break free. Automatic catches are off by default each time you launch Goose.

## Make it yours

Goose offers water every **40 minutes** and a stretch every **30 minutes**. Quiet hours run from **10 PM to 8 AM** local time. Open **Settings…** to change these defaults.

| Tab             | What you can change                                                            |
| --------------- | ------------------------------------------------------------------------------ |
| **Reminders**   | Water and stretch intervals, snooze length, quiet hours, and presentation mode |
| **Personality** | Size, wandering, activity, random honks, and cursor play                       |
| **General**     | Launch at login, volume, and automatic update checks                           |

Want to pause reminders? Choose **Reminders → Pause for 1 Hour** from the footprint menu. **Mute Sounds** keeps the goose visible and silent. **Hide Goose** stops all activity until you choose **Show Goose**.

<details>
<summary><strong>How do I update Goose?</strong></summary>

Choose **Check for Updates…** from the footprint menu, then **Install and Restart**. Automatic checks are off by default.

If you installed with Homebrew, you can also run `brew update` followed by `brew upgrade --cask sago-cream/tap/goose`.

</details>

---

[Development & Goose Studio](docs/DEVELOPMENT.md) · [Sprite guide](docs/ASSET_PIPELINE.md) · [Release checklist](docs/RELEASE.md)
