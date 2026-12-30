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
| **Open files in a pop-up** | Shows PowerPoint, Word, PDF, image, video, sound and text files [on top of the page](#file-pop-up) instead of downloading them, with a list of the other files to flick through. |
| **Tidy grades** | Makes a course's grades table compact and hides columns with nothing in them. |
| **Exam calculator** | Adds a [calculator](#exam-calculator) under a course's grades that shows what you need in the exam to pass. |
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

### File pop-up

Click a file or folder on a Moodle page to open it. The list on the left has every other file the page is showing: on a tidied course page, those in the chosen section or matching the filter. Opening a folder adds its files to the list.

- <kbd>←</kbd> and <kbd>→</kbd> go to the previous and next file, and <kbd>Esc</kbd> closes the pop-up. After you click inside a PDF, use the buttons instead.
- **Download** saves the file. **Open in Moodle** opens it the usual way in a new tab, as does Ctrl+click on the original link.
- PowerPoint slides show their speaker notes underneath.

PowerPoint and Word files are redrawn by the script, so fonts and layout can differ a little from the original, and animations do not play. Old `.ppt` and `.doc` files, spreadsheets and other types have no preview, only a download button.

### Exam calculator

Open a course and choose the **Grades** tab. The calculator is under the table.

1. Enter how much of the module is continuous assessment (**CA**) or **Exam**, from the module outline. The other one fills itself in.
2. Check what each item is **Worth**, as a percentage of the whole module. Until you type your own number, CA is split between the items using Moodle's weights, or their maximum marks while some are still unmarked. Enter 0 for work that does not count.
3. For work with no mark yet, enter the mark you expect. Without one it counts as 0.

For example, with 25.8% earned from 30% CA, you need (40 − 25.8) ÷ 70 = 20.3% in the exam to pass at 40%.

You can change the pass mark, set a minimum exam mark if the module has one, and add work that is not on Moodle. The numbers are remembered for each course.

### Advanced

Sizes and timings are in the `CONFIG` block at the top of the script. An update replaces your edits to `CONFIG`, but not your switches, colours, course names, chosen sections or calculator numbers.

## Limitations

- It is written for the current Maynooth theme, and a theme update may break parts of it. Switch off the affected setting and [report it](https://github.com/belamadar/mu-moodle-tweaks/issues).
- It needs a browser that supports the CSS `:has()` selector: Firefox 121, Chrome or Edge 105, Safari 15.4, or later.
- It does not run on quiz pages, and does nothing to automate or assist with assessments. The keep-alive is therefore off there too, unless another Moodle tab is open.
- Hidden alerts can include notices such as planned downtime.
- Courses in the card view are not coloured, because Moodle does not show their category there.
- Course pages are only tidied if the course uses the "Collapsed Topics" layout, with headings that open and close. They are left alone while editing is on.
- The file pop-up is off while editing is on. On narrow screens it has no file list, only the previous and next buttons.
- The exam calculator only knows the numbers you give it. It does not know other rules, such as compensation, or parts you must pass separately, so check the module outline. Moodle's own total can change until all marks are final.
- The settings card is hidden while you are customising the dashboard.
- The keep-alive cannot run while the computer is asleep.

## Privacy

The script contacts your Moodle site for the keep-alive and for files you open. As with a normal click, Moodle records each file you open as viewed.

The first time you open a PowerPoint or Word file, it also downloads a viewer from the public library host [jsDelivr](https://www.jsdelivr.com/), which therefore sees your IP address and that the request came from MU Moodle, but not the file or which page you are on. Your browser keeps the viewer, so this happens again only after an update or if you clear Moodle's site data. Your files are never uploaded. The viewers are fixed versions, checked against a hash every time before they run, and they run in a sandbox that cannot reach Moodle, your session or any other site. They are [docx-preview](https://github.com/VolodymyrBaydalka/docxjs), [pptx-renderer](https://github.com/aiden0z/pptx-renderer) and [JSZip](https://github.com/Stuk/jszip). To avoid this, turn off "Open files in a pop-up".

Tampermonkey stores your settings in your browser, along with the titles and categories of the courses you have seen in your course list, the section you last chose in each course, and the numbers you type into the exam calculator. It does not store marks read from Moodle.

## Licence

[GNU General Public License v3.0](LICENSE)
