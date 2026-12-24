# Days Until

Create events to count down the days until. Give each one a name, a date and a photo, and it lists them soonest first with the days left.

- Tap an event to see it full screen
- Drag the photo to choose which part shows
- Turn on **Every year** for birthdays, and it moves on to the next one by itself
- Works with no signal, once it's been opened once
- Saves a backup file you can restore on another phone

## Put it on your phone

1. Open the site in Safari.
2. Tap **Share**, then **Add to Home Screen**.
3. Open it from the Home Screen, then start adding events.

Do it in that order. On an iPhone, Safari and the Home Screen app keep separate storage, so events added in Safari don't carry over.

## Host it on GitHub Pages

**Settings > Pages > Deploy from a branch > main, / (root)**. There's nothing to build.

## Good to know

- Everything is saved on one device, in the browser. Nothing is uploaded and nothing syncs. Deleting the app from the Home Screen can delete the events with it, so save a backup first.
- It counts calendar days, so tomorrow is always 1 day, whatever the time is now.
- A yearly event on 29 February falls on 1 March in years that don't have one.
- It can't send reminders. That would need a server.

## Where things are

| File | What it does |
| --- | --- |
| `dates.js` | Counting days and writing dates |
| `app.js` | The list, the editor, saving and backups |
| `style.css` | How it looks |
| `sw.js` | Offline support |
| `test/` | Checks on the date sums |

Run the tests with `npm test`. They need Node 18 or later and nothing else.

After changing any file, bump the number in `VERSION` at the top of `sw.js`, or phones will keep showing the old version.

The Besley font is used under the SIL Open Font License (`fonts/OFL.txt`).
