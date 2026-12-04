<p align="center"><img src="assets/icon.png" width="88" alt="NoteMobile app icon"></p>

# NoteMobile

An offline Markdown notebook for Android. Capture a thought, turn it into a checklist, and send a dated task to your calendar. Notes autosave to SQLite on your device.

## Download for Android

[Download NoteMobile v1.0.0 (APK)](https://github.com/M1CH4L9/NoteMobile/releases/download/v1.0.0/NoteMobile-v1.0.0.apk)

Open the APK on your Android device to install NoteMobile++. The app runs offline without Expo Go or a development server.

## What you can do

- **Write and find notes.** Format Markdown with the editor toolbar, search within a note, or find it later using tags, search and pinned notes.
- **Work through a checklist.** Tap to check off a task. Add a date such as `2027-01-15 14:00` and tap the calendar action to create an event with your permission.
- **Take your notes with you.** Import Markdown files, share a note as Markdown, or export a formatted PDF.
- **Make it yours.** Choose from ten themes or follow the system appearance. Four cat themes add paw-shaped checkmarks and little ears to pinned notes.

## A look inside

Sakura uses petal motifs, Matcha uses leaves, and the cat themes carry their details from the notes list into the checklist editor. The app interface is in Polish.

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/notes.webp" width="210" alt="Notes list with a pinned note, search, and tags"><br>Notes list</td>
    <td align="center"><img src="docs/screenshots/markdown.webp" width="210" alt="Markdown source with headings, emphasis, and the formatting toolbar"><br>Markdown editor</td>
    <td align="center"><img src="docs/screenshots/checklist.webp" width="210" alt="Checklist with three completed tasks"><br>Checklist</td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/themes.webp" width="210" alt="Appearance settings with light and dark theme previews"><br>Theme picker</td>
    <td align="center"><img src="docs/screenshots/cat-theme.webp" width="210" alt="Kotek theme with pink paw-shaped checkmarks"><br>Kotek theme</td>
    <td align="center"><img src="docs/screenshots/sakura.webp" width="210" alt="Sakura theme with pink petals behind the notes list"><br>Sakura theme</td>
  </tr>
</table>

## Run locally

Use Node.js 22 LTS (22.13 or later) and npm. On an Android device or emulator, install the Android version of Expo Go for SDK 54 from the [Expo Go archive](https://expo.dev/go?sdkVersion=54&platform=android&device=true).

```sh
git clone https://github.com/M1CH4L9/NoteMobile.git
cd NoteMobile
npm ci
npm start
```

Connect your phone and computer to the same Wi-Fi network and scan the QR code in Expo Go. For a running Android emulator, press `a` in the Expo terminal.

## Under the hood

React Native and TypeScript power the interface. Expo SDK 54 and Expo Router provide the runtime and navigation. SQLite stores notes locally, while Expo Print and Expo Calendar handle PDF generation and calendar events.

## Project status

The Android app supports local editing, checklists, themes, PDF export and calendar events. Cloud sync and inline previews of PDF attachments are planned for future versions.

## License

Distributed under the [MIT License](LICENSE).
