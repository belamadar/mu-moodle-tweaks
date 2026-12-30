# Moodle Tweaks

A userscript that tidies up [Maynooth University Moodle](https://moodle.maynoothuniversity.ie/). It is unofficial and not connected to the university.

## Features

Each one can be switched on or off by itself. All are on at first.

| Setting | What it does |
| --- | --- |
| **Compact navbar** | Shrinks the top bar from 120px to 36px and moves menus, drawers and page content up to match. |
| **Compact dashboard** | Removes the "Dashboard" title and the empty space around it. "Customise this page" becomes a pencil icon in the navbar (on phones it stays a button). |
| **Hide site alerts** | Hides site-wide announcements, except on the login page. Moodle's own messages, such as "Changes saved" and errors, still show. |
| **Cleaner course list** | Removes the picture and shortcut buttons from each course in the list view. The card and summary views are unchanged. |
| **Colour-code courses** | Adds a coloured edge to each course, based on its category, in the list and summary views. |
| **Keep session alive** | Asks Moodle to extend your session every 10 minutes while a Moodle page is open. If the session ends anyway, it tells you once and stops. |

> [!WARNING]
> **Do not use "Keep session alive" on a shared or public computer.** You stay logged in for as long as a Moodle tab is open, so anyone who sits down after you can use your account. Turn it off there, and log out when you finish.

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/). In Chrome and Edge, also allow it to run user scripts in the browser's extension settings.
2. Open [Moodle-Tweaks.user.js](https://raw.githubusercontent.com/belamadar/mu-moodle-tweaks/main/Moodle-Tweaks.user.js) and choose **Install**.
3. Reload Moodle.

Tampermonkey installs later versions automatically.

## Settings

Use the switches in either place. Changes apply at once, in every open Moodle tab, and are remembered:

- the **Tweaks Settings** card on the right of the Moodle dashboard
- the Tampermonkey menu, on any Moodle page the script runs on

Sizes, colours and timings are in the `CONFIG` block at the top of the script. To colour another category, add its full name as Moodle shows it:

```js
categories: {
    'Mathematics and Statistics': 'purple',
    'Education': 'orange',
    'Computer Science': 'lightblue',
},
otherCategories: 'red', // null leaves other categories uncoloured
```

An update replaces your edits to `CONFIG`, but not your switches.

## Limitations

- It is written for the current Maynooth theme, and a theme update may break parts of it. Switch off the affected setting and [report it](https://github.com/belamadar/mu-moodle-tweaks/issues).
- It needs a browser that supports the CSS `:has()` selector: Firefox 121, Chrome or Edge 105, Safari 15.4, or later.
- It does not run on quiz pages, and does nothing to automate or assist with assessments. The keep-alive is therefore off there too, unless another Moodle tab is open.
- Hidden alerts can include notices such as planned downtime.
- Courses in the card view are not coloured, because Moodle does not show their category there.
- The settings card is hidden while you are customising the dashboard.
- The keep-alive cannot run while the computer is asleep.

## Privacy

The script contacts only your Moodle site, and only for the keep-alive. Your settings are stored by Tampermonkey in your browser.

## Licence

[GNU General Public License v3.0](LICENSE)
