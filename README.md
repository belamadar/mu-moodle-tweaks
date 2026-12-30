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
| **Tidy course titles** | Splits titles like `AB123[A] — Example Module (2026-27:Year-long)` into module code, name and semester, in the list and summary views. Lets you [rename courses](#course-names). |
| **Colour-code courses** | Adds a coloured edge to each course, based on its category, in the list and summary views. Timeline entries, recently accessed items and the "My courses" menu get the same colours. You can [choose the colours](#category-colours). |
| **Tidy course pages** | Replaces the collapsing sections on a course page with a [list of sections](#course-pages) that stays put, and shows subsections such as lectures side by side. |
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

### Category colours

Open **Category colours** under "Colour-code courses" on the settings card. It lists every category found among your courses. Each gets a random colour the first time it is seen, and keeps it. Click a category to choose another from the 256 xterm colours, and click it again to close the palette.

The timeline, recent items and "My courses" menu do not say which category a course is in. The script uses what it has seen in your course list. For other courses it goes by the letters of the module code: if all your CS modules are in Computer Science, other CS modules get that colour too. If it cannot tell, it adds no colour. To teach it more courses, set the course overview filter to **All** once.

### Course names

To rename a course, open its ⋮ menu in the course list and choose **Rename course**. Press Enter to save or Escape to cancel. Save an empty name to go back to the original. Only you see the new name, and only in the course list. The full title shows when you hover over it.

### Course pages

Choose a section on the left to see only that one, or **Everything** for the whole course. The script remembers your choice for each course. Numbers show how many items a section has, and empty sections are greyed out.

**Filter this course** searches every section by item name, type (such as "forum"), description and heading. For example, `maths lecture 2` finds everything in that lecture. Press Escape to clear it.

### Advanced

Sizes and timings are in the `CONFIG` block at the top of the script. An update replaces your edits to `CONFIG`, but not your switches, colours, course names or chosen sections.

## Limitations

- It is written for the current Maynooth theme, and a theme update may break parts of it. Switch off the affected setting and [report it](https://github.com/belamadar/mu-moodle-tweaks/issues).
- It needs a browser that supports the CSS `:has()` selector: Firefox 121, Chrome or Edge 105, Safari 15.4, or later.
- It does not run on quiz pages, and does nothing to automate or assist with assessments. The keep-alive is therefore off there too, unless another Moodle tab is open.
- Hidden alerts can include notices such as planned downtime.
- Courses in the card view are not coloured, because Moodle does not show their category there.
- Course pages are only tidied if the course uses the "Collapsed Topics" layout, with headings that open and close. They are left alone while editing is on.
- The settings card is hidden while you are customising the dashboard.
- The keep-alive cannot run while the computer is asleep.

## Privacy

The script contacts only your Moodle site, and only for the keep-alive. Tampermonkey stores your settings in your browser, along with the titles and categories of the courses you have seen in your course list, and the section you last chose in each course.

## Licence

[GNU General Public License v3.0](LICENSE)
