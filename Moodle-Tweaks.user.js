// ==UserScript==
// @name         Moodle Tweaks
// @namespace    https://github.com/belamadar/mu-moodle-tweaks
// @version      3.6.0
// @description  Compact navbar, hidden alerts, a cleaner colour-coded course list, tidier course pages, a file viewer, an exam calculator and session keep-alive for Maynooth University Moodle
// @author       belamadar
// @license      GPL-3.0
// @match        https://moodle.maynoothuniversity.ie/*
// @exclude      https://moodle.maynoothuniversity.ie/mod/quiz/*
// @run-at       document-start
// @noframes
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @updateURL    https://raw.githubusercontent.com/belamadar/mu-moodle-tweaks/main/Moodle-Tweaks.user.js
// @downloadURL  https://raw.githubusercontent.com/belamadar/mu-moodle-tweaks/main/Moodle-Tweaks.user.js
// @supportURL   https://github.com/belamadar/mu-moodle-tweaks/issues
// ==/UserScript==

(function () {
    'use strict';

    // ---------------------------------------------------------------- CONFIG

    const CONFIG = {
        // Whether each feature is on until you first switch it on the dashboard
        // card or in the Tampermonkey menu. After that the saved choice wins.
        defaults: {
            compactNavbar: true,
            compactDashboard: true,
            hideAlerts: true,
            cleanCourseList: true,
            tidyTitles: true,
            courseColours: true,
            coursePages: true,
            filePopup: true,
            gradesPage: true,
            gradeCalculator: true,
            keepAlive: true,
        },

        settingsCard: {
            position: 'top', // of the dashboard's right column: 'top' or 'bottom'
        },

        navbar: {
            height: 36, // px. The theme's own navbar is 120.
            logoHeight: 26, // px
            avatarSize: 24, // px
            iconSize: 16, // px
            fontSize: 12, // px
        },

        courseColours: {
            borderWidth: 10, // px, on the course list
            accentWidth: 4, // px, in the timeline, recent items and menu
        },

        keepAlive: {
            intervalMinutes: 10, // shortened automatically if the session is short
            retryMinutes: 2, // wait after a failed request
        },
    };

    // --------------------------------------------------------------- Helpers

    const LOG_PREFIX = '[Moodle Tweaks]';
    const MINUTE = 60 * 1000;

    /** Moodle's page configuration. With @grant, page globals are on unsafeWindow. */
    function moodleConfig() {
        const page = typeof unsafeWindow === 'undefined' ? window : unsafeWindow;
        return (page.M && page.M.cfg) || null;
    }

    function whenDomReady(callback) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', callback, { once: true });
        } else {
            callback();
        }
    }

    function element(tag, className, ...children) {
        const node = document.createElement(tag);
        node.className = className;
        node.append(...children);
        return node;
    }

    /** At document-start even the <html> element may not exist yet. */
    function whenRootExists(callback) {
        if (document.documentElement) {
            callback();
            return;
        }
        new MutationObserver((records, observer) => {
            if (document.documentElement) {
                observer.disconnect();
                callback();
            }
        }).observe(document, { childList: true });
    }

    /** A feature that is only CSS: on adds a <style> element, off removes it. */
    function cssFeature(css) {
        const style = document.createElement('style');
        style.textContent = css;
        let enabled = false;
        return {
            enable() {
                enabled = true;
                whenRootExists(() => {
                    if (enabled) {
                        (document.head || document.documentElement).append(style);
                    }
                });
            },
            disable() {
                enabled = false;
                style.remove();
            },
        };
    }

    // -------------------------------------------------------- Compact navbar

    // The theme repeats its 120px navbar height in many rules, so every element
    // positioned from it is listed here. The prefix limits this to pages that have
    // the navbar (not login or embedded pages) and outranks the theme's rules.
    function navbarCss() {
        const { height, logoHeight, avatarSize, iconSize, fontSize } = CONFIG.navbar;
        const page = 'body:has(nav.navbar.fixed-top)';
        return `
            :root { --mt-navbar-height: ${height}px; } /* for other features */

            /* The bar */
            ${page} .navbar.fixed-top { height: ${height}px; }
            ${page} .navbar.fixed-top .navbar-brand { padding-top: 0; padding-bottom: 0; }
            ${page} .navbar.fixed-top .navbar-brand .logo { max-height: ${logoHeight}px; }
            ${page} .navbar.fixed-top .primary-navigation .navigation,
            ${page} .navbar.fixed-top .primary-navigation .navigation .nav-link { height: ${height}px; }
            ${page} .navbar.fixed-top .primary-navigation .navigation .dropdown-submenu .nav-link { height: auto; }
            ${page} .navbar.fixed-top .nav-link { font-size: ${fontSize}px; }

            ${page} .navbar.fixed-top .navbar-toggler { padding-top: 0; padding-bottom: 0; }
            ${page} .navbar.fixed-top #usernavigation .nav-link > .icon,
            ${page} .navbar.fixed-top .navbar-toggler .icon { font-size: ${iconSize}px; }
            ${page} .navbar.fixed-top #user-menu-toggle :is(.userpicture, .userinitials) {
                width: ${avatarSize}px;
                height: ${avatarSize}px;
            }
            ${page} .navbar.fixed-top .editmode-switch-form label { font-size: 10px; }
            ${page} .navbar .count-container { top: 2px; margin-top: 0; }

            /* Menus that open from the bar */
            ${page} .navbar.fixed-top .dropdown .dropdown-menu { max-height: calc(100vh - ${height}px); }
            ${page} .navbar .popover-region .popover-region-container { top: ${height}px; }
            ${page} .simplesearchform .collapse.show,
            ${page} .simplesearchform .collapsing { height: ${height}px; }

            /* Page content */
            ${page} #page,
            ${page} #page.drawers,
            ${page} > .debuggingmessage { margin-top: ${height}px; }

            /* Side drawers and their buttons */
            ${page} .drawer.drawer-primary,
            ${page} [data-region="drawer"] {
                top: ${height}px;
                height: calc(100% - ${height}px);
            }
            @media (min-width: 768px) { /* on phones the theme places these itself */
                ${page} [data-region="right-hand-drawer"].drawer {
                    top: ${height}px;
                    height: calc(100% - ${height}px);
                }
                ${page} .drawer-toggles .drawer-toggler { top: calc(${height}px + 0.7rem); }
            }
            @media (min-width: 992px) {
                ${page} .drawer-left,
                ${page} .drawer-right {
                    top: ${height}px;
                    height: calc(100vh - ${height}px);
                }
                ${page}.hasstickyfooter .drawer-left,
                ${page}.hasstickyfooter .drawer-right {
                    height: calc(100vh - ${height}px - max(80px, 2.8125rem));
                }
            }

            /* Table headings that stick below the bar */
            ${page}.path-mod-assign .gradingtable thead tr,
            ${page}.path-grade-report-grader .gradeparent tr.heading { top: ${height}px; }
        `;
    }

    // ----------------------------------------------------- Compact dashboard

    // The dashboard only: /my/courses.php shares its body id but not this class.
    const DASHBOARD = '.pagelayout-mydashboard';

    /** Removes the title and the space around it, and turns "Customise this page" into a navbar icon. */
    function compactDashboardFeature() {
        // Moodle's spacing class on the header is !important, so this has to be too.
        const style = cssFeature(`
            ${DASHBOARD} #page-header { padding: 1rem 0 0 !important; }
            ${DASHBOARD} #page-header .page-context-header { display: none !important; }
            #mt-customise { background: none; border: 0; }

            /* Phones have no room in the navbar, so there the original button stays. */
            @media (max-width: 767.98px) {
                #mt-customise { display: none !important; }
            }
            @media (min-width: 768px) {
                ${DASHBOARD} #page-header [data-mt-in-navbar] { display: none; }
            }
        `);
        let icon = null;
        let enabled = false;

        function addIcon() {
            const userMenu = document.querySelector('#usernavigation .usermenu');
            // While customising, a "Reset page" form also sends edit=1. Never use that one.
            const input = document.querySelector(`${DASHBOARD}:not(.editing) #page-header `
                + 'form:not(:has([name="reset"])) [name="edit"][value="1"]');
            const original = input && input.form.querySelector('[type="submit"]');
            if (!enabled || icon || !userMenu || !original) {
                return;
            }
            icon = element('button', 'nav-link', element('i', 'icon fa fa-pencil fa-fw m-0'));
            icon.id = 'mt-customise';
            icon.type = 'button';
            icon.title = original.textContent.trim();
            icon.setAttribute('aria-label', icon.title);
            icon.addEventListener('click', () => original.click());
            userMenu.before(icon);
            input.form.setAttribute('data-mt-in-navbar', '');
        }

        return {
            enable() {
                enabled = true;
                style.enable();
                whenDomReady(addIcon);
            },
            disable() {
                enabled = false;
                style.disable();
                if (icon) {
                    icon.remove();
                    icon = null;
                }
            },
        };
    }

    // ---------------------------------------------------------- Hidden alerts

    // Site announcements only. Moodle's own messages ("Changes saved", errors) are
    // in #user-notifications and stay visible, as do announcements on the login page.
    const ALERTS_CSS = `
        body:not(.pagelayout-login) .alerts { display: none; }
    `;

    // ----------------------------------------------------------- Course list

    // The summary view also uses .course-listitem, so it is excluded by name.
    // The card view does not use the class.
    const LIST_ITEM = '.block_myoverview .course-listitem:not(.course-summaryitem)';

    const COURSE_LIST_CSS = `
        ${LIST_ITEM} .courseimage,
        ${LIST_ITEM} .summary-icons { display: none; }
        ${LIST_ITEM} > .row { flex-wrap: nowrap; }
        ${LIST_ITEM} > .row > .col-md-7 { flex: 1 1 0; min-width: 0; max-width: none; }
        ${LIST_ITEM} > .row > .course-action-menu {
            flex: 0 0 auto;
            width: auto;
            max-width: none;
        }
    `;

    // -------------------------------------------------------- Course titles

    const COURSE_LINK = '.block_myoverview .course-listitem a.coursename';

    /** The text node holding a course's title, among the link's icons and hidden labels. */
    function titleNode(link) {
        return [...link.childNodes].find((node) => node.nodeType === 3 && node.data.trim());
    }

    /** A course's title as Moodle gives it, tidied or not. */
    function fullTitle(link) {
        const node = titleNode(link);
        return node ? node.data.trim().replace(/\s+/g, ' ') : link.title;
    }

    const courseId = (link) => new URL(link.href).searchParams.get('id');

    /** Splits "AB123[A] — Example Module (2026-27:Year-long)" into its parts. */
    function parseTitle(title) {
        const match = title.match(/^(.+?)\s+[—–-]\s+(.+?)(?:\s+\((\d{4}-\d{2})(?::\s*([^()]+))?\))?$/);
        if (!match) {
            return { code: '', name: title, year: '', semester: '' };
        }
        const [, code, name, year = '', semester = ''] = match;
        return { code: code.replace(/\[\w+\]$/, ''), name, year, semester };
    }

    function tidyTitlesFeature() {
        const NAMES_KEY = 'courseNames'; // saved as { courseId: 'My name' }
        const style = cssFeature(`
            .block_myoverview .course-listitem:has(.mt-tidy) { padding: 0.25rem 1rem !important; }
            .block_myoverview .course-info-container:has(.mt-tidy) {
                display: flex; flex-direction: column; flex: 1 1 0; min-width: 0;
                container-type: inline-size;
            }
            .course-info-container > :not(.mt-tidy, .mt-rename) { order: 1; }
            ${COURSE_LINK}.mt-tidy { display: grid; grid-template-columns: auto 1fr; }
            ${COURSE_LINK}.mt-tidy[hidden] { display: none; }
            .mt-title { display: contents; }
            .mt-code, .mt-term { color: #5a6570; font-size: 0.8125rem; font-weight: 500; }
            .mt-code { grid-area: 1 / 2; }
            .mt-tidy [data-region="favourite-icon"] { grid-area: 1 / 1; }
            .mt-name { grid-area: 2 / 1 / auto / span 2; }
            .mt-term { grid-area: 3 / 1 / auto / span 2; }
            .mt-semester:not(:empty) + .mt-year:not(:empty)::before { content: "· "; }
            .mt-rename { width: 100%; max-width: 30rem; }

            /* Columns, where the course list is wide enough */
            @container (min-width: 28rem) {
                ${COURSE_LINK}.mt-tidy { grid-template-columns: 1.5rem 5rem 1fr auto; align-items: baseline; }
                .mt-name { grid-area: 1 / 3; }
                .mt-term { grid-area: 1 / 4; margin-left: 1rem; text-align: right; }
                .course-info-container > :not(.mt-tidy) { margin-left: 6.5rem; }
            }
        `);
        const originals = new Map(); // tidied title -> the text node it replaced
        let enabled = false;

        function tidy() {
            const names = GM_getValue(NAMES_KEY, {});
            for (const link of document.querySelectorAll(COURSE_LINK)) {
                const node = titleNode(link);
                if (node) {
                    const full = fullTitle(link);
                    const { code, year, semester } = parseTitle(full);
                    const title = element('span', 'mt-title',
                        element('span', 'mt-code', code), ' ',
                        element('span', 'mt-name'), ' ',
                        element('span', 'mt-term',
                            element('span', 'mt-semester', semester), ' ',
                            element('span', 'mt-year', year)));
                    originals.set(title, node);
                    node.replaceWith(title);
                    link.title = full;
                    link.classList.add('mt-tidy');
                    addRenameItem(link);
                }
                const name = link.querySelector('.mt-name');
                const wanted = names[courseId(link)] || parseTitle(link.title).name;
                if (name.textContent !== wanted) {
                    name.textContent = wanted;
                }
            }
            // Forget courses Moodle has since removed from the page.
            originals.forEach((node, title) => {
                if (!title.isConnected) {
                    originals.delete(title);
                }
            });
        }

        function addRenameItem(link) {
            const menu = link.closest('.course-listitem').querySelector('.coursemenubtn ~ .dropdown-menu');
            if (menu) {
                const item = element('button', 'dropdown-item mt-rename-item', 'Rename course');
                item.type = 'button';
                item.addEventListener('click', () => rename(link));
                menu.append(item);
            }
        }

        /** Swaps the title for a text box. Enter or leaving it saves, Escape cancels. */
        function rename(link) {
            if (link.hidden) {
                return; // already being renamed
            }
            const original = parseTitle(link.title).name;
            const input = element('input', 'form-control form-control-sm mt-rename');
            input.value = link.querySelector('.mt-name').textContent;
            input.placeholder = original;
            input.setAttribute('aria-label', `Name for ${link.title}. Leave empty for the original.`);

            const finish = (keep) => {
                if (!link.hidden) {
                    return; // removing the box also makes it lose focus
                }
                link.hidden = false;
                const name = input.value.trim();
                input.remove();
                if (keep) {
                    const names = { ...GM_getValue(NAMES_KEY, {}) };
                    delete names[courseId(link)];
                    if (name && name !== original) {
                        names[courseId(link)] = name;
                    }
                    GM_setValue(NAMES_KEY, names);
                    tidy();
                }
            };
            input.addEventListener('blur', () => finish(true));
            input.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === 'Escape') {
                    event.preventDefault();
                    finish(event.key === 'Enter');
                    link.focus();
                }
            });
            link.hidden = true;
            link.after(input);
            input.focus();
            input.select();
        }

        const observer = new MutationObserver(tidy);

        GM_addValueChangeListener(NAMES_KEY, (key, before, after, remote) => {
            if (remote && enabled) {
                tidy();
            }
        });

        return {
            enable() {
                enabled = true;
                style.enable();
                whenDomReady(() => {
                    if (!enabled) {
                        return;
                    }
                    tidy();
                    for (const block of document.querySelectorAll('.block_myoverview')) {
                        observer.observe(block, { childList: true, subtree: true });
                    }
                });
            },
            disable() {
                enabled = false;
                observer.disconnect();
                style.disable();
                document.querySelectorAll('.mt-rename, .mt-rename-item').forEach((node) => node.remove());
                originals.forEach((node, title) => {
                    const link = title.parentElement;
                    title.replaceWith(node);
                    if (link) {
                        link.classList.remove('mt-tidy');
                        link.removeAttribute('title');
                        link.hidden = false;
                    }
                });
                originals.clear();
            },
        };
    }

    // -------------------------------------------------------- Course colours

    const COLOURS_KEY = 'categoryColours'; // saved as { 'Category name': '#rrggbb' }

    // Only the course list says which category a course is in, so what it shows is
    // remembered for the places that do not: { courseId: [full title, category] }
    const COURSES_KEY = 'courses';

    /** The subject letters of a module code: "CS" for "CS100[A]" or "MC:CS PROJECT". */
    function subjectOf(title) {
        const match = title.match(/^(?:[A-Z]+:)?([A-Z]{2,})/);
        return match && match[1];
    }

    /** The hex value of an xterm colour number, 0 to 255. */
    function xtermHex(number) {
        const hex = (...channels) => `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
        if (number === 7) {
            return '#c0c0c0';
        }
        if (number === 8) {
            return '#808080';
        }
        if (number < 16) {
            const on = number < 8 ? 128 : 255;
            return hex(...[1, 2, 4].map((bit) => (number & bit ? on : 0)));
        }
        if (number < 232) {
            const levels = [0, 95, 135, 175, 215, 255];
            const cube = number - 16;
            return hex(...[36, 6, 1].map((step) => levels[Math.floor(cube / step) % 6]));
        }
        const grey = 8 + 10 * (number - 232);
        return hex(grey, grey, grey);
    }

    // The colours on offer, as xterm numbers. Each block is filled row by row, or
    // column by column if it is "down". The cube's columns are ordered so that
    // neighbouring cells look alike.
    const run = (start, count, step = 1) => Array.from({ length: count }, (_, n) => start + n * step);
    const PALETTE = [
        { columns: 8, numbers: run(0, 16) },
        { columns: 12, numbers: [...run(232, 12), ...run(255, 12, -1)] },
        {
            columns: 12,
            down: true,
            numbers: [16, 22, 28, 34, 40, 46, 82, 76, 70, 64, 58, 52].flatMap((n) => run(n, 6)),
        },
        {
            columns: 12,
            down: true,
            numbers: [93, 99, 105, 111, 117, 123, 159, 153, 147, 141, 135, 129].flatMap((n) => run(n, 6, -1)),
        },
        {
            columns: 12,
            down: true,
            numbers: [160, 166, 172, 178, 184, 190, 226, 220, 214, 208, 202, 196].flatMap((n) => run(n, 6)),
        },
    ];

    // Random colours come from the vivid part of the palette, not greys or pastels.
    const VIVID = run(16, 216).map(xtermHex).filter((hex) => {
        const channels = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
        return Math.max(...channels) - Math.min(...channels) >= 135;
    });
    const randomColour = () => VIVID[Math.floor(Math.random() * VIVID.length)];

    /** The random colour, out of a handful, whose hue is furthest from those in use. */
    function distinctColour(used) {
        const hue = (hex) => {
            const [red, green, blue] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
            return Math.atan2(Math.sqrt(3) * (green - blue), 2 * red - green - blue);
        };
        const nearest = (colour) => Math.min(...used.map(
            (other) => 1 - Math.cos(hue(colour) - hue(other))
        ));
        return Array.from({ length: 30 }, randomColour)
            .reduce((best, colour) => (nearest(colour) > nearest(best) ? colour : best));
    }

    function courseColoursFeature() {
        // Moodle's border-0 class is !important, so this has to be too.
        const style = cssFeature(`
            .block_myoverview .course-listitem[data-mt-coloured] {
                border-left: ${CONFIG.courseColours.borderWidth}px solid var(--mt-category-colour) !important;
            }
            [data-mt-accent] {
                box-shadow: inset ${CONFIG.courseColours.accentWidth}px 0 0 var(--mt-category-colour) !important;
            }
            .mt-category {
                display: flex; align-items: center; width: 100%; padding: 0.125rem 0;
                border: 0; background: none; color: inherit; text-align: left;
            }
            .mt-swatch {
                flex: none; width: 2.1875rem; height: 1.25rem; margin-right: 0.5rem;
                border: 1px solid #8f959e; border-radius: 4px;
            }
            .mt-palette { max-width: 16rem; margin: 0.25rem 0 0.75rem; }
            .mt-palette-block { display: grid; gap: 1px; margin-bottom: 0.375rem; }
            .mt-palette input {
                appearance: none; width: 100%; height: 1rem; margin: 0;
                border-radius: 2px; cursor: pointer;
            }
            .mt-palette input:is(:checked, :focus-visible) {
                position: relative; outline: 2px solid #000; box-shadow: 0 0 0 4px #fff;
            }
        `);
        const load = () => new Map(Object.entries(GM_getValue(COLOURS_KEY, {})));
        const save = () => GM_setValue(COLOURS_KEY, Object.fromEntries(colours));
        let colours = load();
        let enabled = false;
        let panel = null; // the collapsible list on the settings card
        const swatches = new Map(); // category name -> its swatch in the panel
        const BLOCKS = '.block_myoverview, .block_timeline, .block_recentlyaccesseditems';
        let palette = null; // built on first use, then moved to the category being edited
        let editing = null; // name of that category, or null while the palette is closed

        let known = GM_getValue(COURSES_KEY, {});

        function rememberCourses(courses) {
            const seen = {};
            for (const [item, category] of courses) {
                const link = item.querySelector('a.coursename');
                seen[courseId(link)] = [fullTitle(link), category];
            }
            const isNew = ([id, course]) => String(known[id]) !== String(course);
            if (Object.entries(seen).some(isNew)) {
                known = { ...GM_getValue(COURSES_KEY, {}), ...seen };
                GM_setValue(COURSES_KEY, known);
            }
        }

        /** Marks timeline entries, recent items and "My courses" links. */
        function colourElsewhere() {
            const byTitle = new Map(Object.values(known));
            const bySubject = new Map();
            byTitle.forEach((category, title) => {
                const subject = subjectOf(title);
                // A subject found in two categories says nothing, so it maps to null.
                const clash = bySubject.has(subject) && bySubject.get(subject) !== category;
                bySubject.set(subject, clash ? null : category);
            });

            const mark = (node, category) => {
                const colour = colours.get(category);
                node.toggleAttribute('data-mt-accent', Boolean(colour));
                if (colour) {
                    node.style.setProperty('--mt-category-colour', colour);
                }
            };
            const markByTitle = (node, small) => {
                // The timeline puts "Assignment is due · " before the course title.
                const title = small ? small.textContent.trim().replace(/\s+/g, ' ').split(' · ').pop() : '';
                mark(node, byTitle.get(title) || bySubject.get(subjectOf(title)));
            };

            for (const entry of document.querySelectorAll('.block_timeline .timeline-event-list-item')) {
                markByTitle(entry, entry.querySelector('.event-name-container small'));
            }
            for (const entry of document.querySelectorAll('.block_recentlyaccesseditems .card[role="listitem"]')) {
                markByTitle(entry, entry.querySelector('small'));
            }
            const menus = ':is(.primary-navigation, .drawer-primary) a[href*="/course/view.php?id="]';
            for (const link of document.querySelectorAll(menus)) {
                const course = known[courseId(link)];
                mark(link, course ? course[1] : bySubject.get(subjectOf(link.textContent.trim())));
            }
        }

        function colourCourses() {
            const courses = [];
            for (const item of document.querySelectorAll('.block_myoverview .course-listitem')) {
                const category = item.querySelector('.categoryname');
                const name = category && category.textContent.trim().replace(/\s+/g, ' ');
                if (name) {
                    courses.push([item, name]);
                }
            }
            if (courses.some(([, name]) => !colours.has(name))) {
                colours = load(); // another tab may have added it already
                for (const [, name] of courses) {
                    if (!colours.has(name)) {
                        colours.set(name, distinctColour([...colours.values()]));
                    }
                }
                save();
            }
            for (const [item, name] of courses) {
                item.style.setProperty('--mt-category-colour', colours.get(name));
                item.setAttribute('data-mt-coloured', '');
            }
            rememberCourses(courses);
            colourElsewhere();
            updatePanel();
        }

        function buildPalette() {
            // Radio buttons, so the arrow keys move around and Tab skips past.
            const blocks = PALETTE.map(({ columns, down, numbers }) => {
                const block = element('div', 'mt-palette-block', ...numbers.map((number) => {
                    const cell = element('input', '');
                    cell.type = 'radio';
                    cell.name = 'mt-palette';
                    cell.value = xtermHex(number);
                    cell.title = `${String(number).padStart(3, '0')} ${cell.value}`;
                    cell.setAttribute('aria-label', cell.title);
                    cell.style.backgroundColor = cell.value;
                    return cell;
                }));
                block.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;
                if (down) {
                    block.style.gridTemplateRows = `repeat(${numbers.length / columns}, auto)`;
                    block.style.gridAutoFlow = 'column';
                }
                return block;
            });
            const node = element('div', 'mt-palette', ...blocks);
            node.setAttribute('role', 'radiogroup');
            node.addEventListener('change', (event) => {
                colours = load().set(editing, event.target.value);
                save();
                colourCourses();
            });
            return node;
        }

        /** Opens the palette under a category, or closes it with null. */
        function editCategory(name) {
            editing = name;
            swatches.forEach((swatch, other) => {
                swatch.parentElement.setAttribute('aria-expanded', String(other === name));
            });
            if (name === null) {
                if (palette) {
                    palette.remove();
                }
                return;
            }
            palette = palette || buildPalette();
            palette.setAttribute('aria-label', `Colour for ${name}`);
            swatches.get(name).parentElement.after(palette);
            updatePanel();
        }

        function categoryRow(name) {
            const swatch = element('span', 'mt-swatch');
            swatches.set(name, swatch);
            const button = element('button', 'mt-category', swatch, name);
            button.type = 'button';
            button.addEventListener('click', () => editCategory(editing === name ? null : name));
            return button;
        }

        function updatePanel() {
            if (!panel) {
                return;
            }
            panel.hidden = !enabled;
            if ([...colours.keys()].some((name) => !swatches.has(name))) {
                const names = [...colours.keys()].sort((a, b) => a.localeCompare(b));
                panel.lastChild.replaceChildren(...names.map(categoryRow));
                editCategory(null);
            }
            swatches.forEach((swatch, name) => {
                swatch.style.backgroundColor = colours.get(name);
            });
            if (editing !== null) {
                // Some colours are in the palette twice, so keep a cell that already matches.
                const cells = [...palette.querySelectorAll('input')];
                const matches = cells.filter((cell) => cell.value === colours.get(editing));
                if (!matches.some((cell) => cell.checked)) {
                    cells.forEach((cell) => {
                        cell.checked = cell === matches[0];
                    });
                }
            }
        }

        // Moodle rebuilds the list on paging, sorting, filtering and searching.
        const observer = new MutationObserver(colourCourses);

        GM_addValueChangeListener(COLOURS_KEY, (key, before, after, remote) => {
            if (remote && enabled) {
                colours = load();
                colourCourses();
            }
        });

        return {
            enable() {
                enabled = true;
                colours = load();
                style.enable();
                whenDomReady(() => {
                    if (!enabled) {
                        return;
                    }
                    colourCourses();
                    for (const block of document.querySelectorAll(BLOCKS)) {
                        observer.observe(block, { childList: true, subtree: true });
                    }
                });
            },
            disable() {
                enabled = false;
                observer.disconnect();
                style.disable();
                updatePanel();
            },
            /** The part of the settings card that goes under this feature's switch. */
            createPanel() {
                const summary = element('summary', 'mb-1', 'Category colours');
                panel = element('details', 'mb-2', summary,
                    element('div', '', 'Categories appear here once your courses have loaded.'));
                panel.id = 'mt-category-colours';
                panel.style.paddingLeft = '2.6875rem'; // lines up with the switch labels
                updatePanel();
                return panel;
            },
        };
    }

    // ---------------------------------------------------------- Course pages

    // Only the "Collapsed Topics" course layout (format_topcoll), which uses this list.
    const TOPICS = 'ul.ctopics';

    /**
     * Replaces the collapsing sections with a fixed list of sections beside the
     * chosen one, and a filter. Moodle's own headings are hidden, not changed.
     */
    function coursePagesFeature() {
        const CHOSEN_KEY = 'courseSections'; // saved as { courseId: section ID }
        const page = `body:not(.editing):has(${TOPICS})`;
        // The theme's rules for this layout are very specific, hence the two IDs.
        const topics = `${page} #page #region-main ${TOPICS}`;
        const style = cssFeature(`
            ${page} #page-header { padding-top: 1rem !important; padding-bottom: 0.5rem !important; }
            ${page} #page #page-header h1 { font-size: 1.5rem !important; }

            /* The list of sections goes above the course, or beside it if there is room */
            .course-content:has(> * > #mt-sections) { container-type: inline-size; }
            #mt-sections { margin-bottom: 1rem; }
            #mt-sections > div { display: flex; flex-wrap: wrap; gap: 0.125rem; margin-top: 0.5rem; }
            #mt-sections button {
                display: flex; justify-content: space-between; gap: 0.75rem; padding: 0.375rem 0.75rem;
                border: 0; border-radius: 4px; background: none; color: inherit;
                font-size: 0.9375rem; text-align: left; overflow-wrap: anywhere;
            }
            #mt-sections button:enabled:not([aria-current="true"]):hover { background-color: #eef3f4; }
            #mt-sections button[aria-current="true"] { background-color: #006778; color: #fff; }
            #mt-sections button:disabled { opacity: 0.55; }
            #mt-sections button span { font-size: 0.8125rem; opacity: 0.8; white-space: nowrap; }
            @container (min-width: 44rem) {
                .course-content > :has(> #mt-sections) {
                    display: grid; grid-template-columns: 14rem minmax(0, 1fr); column-gap: 1.5rem;
                    align-items: start;
                }
                .course-content > :has(> #mt-sections) > * { grid-column: 2; }
                .course-content #mt-sections {
                    grid-area: 1 / 1 / span 20; position: sticky; top: calc(var(--mt-navbar-height, 120px) + 1rem);
                    max-height: calc(100vh - var(--mt-navbar-height, 120px) - 2rem); overflow-y: auto;
                }
                #mt-sections > div { flex-direction: column; }
            }

            /* Sections: always open, under a plain heading */
            ${topics} { margin: 0; padding: 0; }
            ${topics} > .section > .content { margin: 0 0 1.25rem; }
            ${topics} .sectionhead.toggle { display: none; }
            ${topics} .toggledsection { display: block; min-height: 0; }
            .mt-heading { margin: 0 0 0.5rem; padding-bottom: 0.25rem; border-bottom: 1px solid #dee2e6;
                font-size: 1.125rem; font-weight: 600; }

            /* Sections inside sections, such as lectures: cards, side by side */
            ${topics} > .section > .content ul.section:has(> .modtype_subsection) {
                display: grid !important; gap: 0.75rem;
                grid-template-columns: repeat(auto-fill, minmax(min(17rem, 100%), 1fr));
            }
            ${topics} ul.section > .activity:not(.modtype_subsection) { grid-column: 1 / -1; }
            ${topics} .modtype_subsection > .activity-item { height: 100%; margin: 0; padding: 0; border: 0; }
            ${topics} .modtype_subsection > .activity-item > .activity-grid,
            ${topics} .modtype_subsection > .activity-item > .activity-grid > .activity-altcontent,
            ${topics} .modtype_subsection ul:has(> .delegated-section),
            ${topics} .delegated-section,
            ${topics} .delegated-section .section-item { display: block; height: 100%; margin: 0 !important; }
            ${topics} .delegated-section .section-item {
                padding: 0.5rem; border: 1px solid #dee2e6; border-radius: 6px;
            }
            ${topics} .delegated-section .course-section-header .btn-icon { display: none; }
            ${topics} .delegated-section .sectionname { padding: 0 0.5rem; font-size: 0.9375rem; font-weight: 600; }
            ${topics} .delegated-section .content { display: block; margin: 0.25rem 0 0; }
            ${topics} .delegated-section [data-for="sectioninfo"] { margin: 0 !important; }

            /* Items, one compact line each */
            ${topics} .activity { margin: 0; padding: 0; border: 0; }
            ${topics} .activity-item:not(.activityinline) { padding: 0.1875rem 0.5rem; border-radius: 4px; }
            ${topics} .activity-item:not(.activityinline):hover { background-color: #eef3f4; }
            ${topics} .activity-item .activityname { display: flex; align-items: center; font-size: 0.9375rem; }
            ${topics} .activityiconcontainer.smaller { width: 24px; height: 24px; padding: 0; }
            ${topics} .activityiconcontainer.smaller .activityicon { width: 22px; height: 22px; }
            ${topics} .local-bfaltformat-access-button { padding: 0 0.25rem; }
            @media (hover: hover) { /* "Request document conversion", until you point at the item */
                ${topics} .activity-item:not(:hover, :focus-within) .local-bfaltformat-access-button { opacity: 0; }
            }

            ${page} [data-mt-hidden] { display: none !important; }
        `);
        let enabled = false;
        let nav = null;
        let input = null;
        let sections = []; // { id, node, name, items, button }
        let chosen = ''; // a section ID, or '' for all of them

        const course = () => String(moodleConfig().courseId);

        /** The files, links and activities in a section, without the subsections that hold them. */
        const itemsIn = (node) => [...node.querySelectorAll('li.activity:not(.modtype_subsection)')];

        const wordsIn = (text) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

        /** Numbers have to match exactly, so that "lecture 2" does not find "20th". */
        const matches = (word, words) => (/^\d+$/.test(word)
            ? words.includes(word)
            : words.some((other) => other.includes(word)));

        /** The words an item can be found by: its name, type, description and headings. */
        function searchText(item) {
            const parts = [...item.querySelectorAll('.instancename, .activity-altcontent')];
            for (let node = item.closest('li.section'); node; node = node.parentElement.closest('li.section')) {
                parts.push(node.querySelector('.sectionname, .mt-heading'));
            }
            return wordsIn(parts.map((part) => (part ? part.textContent : '')).join(' '));
        }

        /** Shows what matches the filter or, without one, the chosen section. */
        function show() {
            const words = wordsIn(input.value);
            let total = 0;
            for (const { id, node, items, button } of sections) {
                let found = 0;
                for (const item of items) {
                    const text = words.length ? searchText(item) : [];
                    const match = words.every((word) => matches(word, text));
                    item.toggleAttribute('data-mt-hidden', !match);
                    found += match ? 1 : 0;
                }
                for (const group of node.querySelectorAll('li.modtype_subsection')) {
                    group.toggleAttribute('data-mt-hidden', words.length > 0
                        && itemsIn(group).every((item) => item.hasAttribute('data-mt-hidden')));
                }
                node.toggleAttribute('data-mt-hidden', words.length
                    ? found === 0
                    : button.disabled || (chosen !== '' && chosen !== id));
                total += found;
            }
            for (const button of nav.querySelectorAll('button')) {
                button.setAttribute('aria-current', String(!words.length && button.value === chosen));
            }
            nav.querySelector('[role="status"]').textContent = words.length
                ? `${total || 'No'} ${total === 1 ? 'match' : 'matches'}` : '';
        }

        function choose(id) {
            chosen = id;
            input.value = '';
            GM_setValue(CHOSEN_KEY, { ...GM_getValue(CHOSEN_KEY, {}), [course()]: id });
            show();
        }

        /** Shows the section that a link such as the course index's "#section-9" points into. */
        function followLink() {
            const target = document.getElementById(location.hash.slice(1));
            const section = target && sections.find(({ node }) => node.contains(target));
            if (section && !section.button.disabled) {
                choose(section.id);
                target.scrollIntoView();
            }
        }

        function navButton(id, name, count) {
            const button = element('button', '', name, ' ', element('span', '', count));
            button.type = 'button';
            button.value = id;
            button.addEventListener('click', () => {
                choose(id);
                // Start at the top if the page was scrolled down.
                const main = document.querySelector('#region-main');
                const bar = document.querySelector('nav.navbar.fixed-top');
                const top = main.getBoundingClientRect().top - (bar ? bar.offsetHeight : 0);
                if (top < 0) {
                    window.scrollBy(0, top);
                }
            });
            return button;
        }

        function readSection(node) {
            const { id } = node.dataset;
            const title = node.querySelector(`#sectionid-${id}-title`);
            const name = title ? title.textContent.trim().replace(/_/g, ' ') : `Section ${node.dataset.number}`;
            const items = itemsIn(node);
            const body = node.querySelector('.toggledsection') || node.querySelector('.content');
            const rest = body.cloneNode(true);
            rest.querySelectorAll('.accesshide').forEach((hidden) => hidden.remove());
            const empty = !items.length && !rest.textContent.trim() && !rest.querySelector('img, iframe, video, audio');
            const button = navButton(id, name, empty ? 'empty' : String(items.length || ''));
            button.disabled = empty;
            node.querySelector('.content').prepend(element('h3', 'mt-heading', name));
            return { id, node, name, items, button };
        }

        function setUp() {
            const lists = document.querySelectorAll(TOPICS);
            if (!enabled || nav || !lists.length || document.body.classList.contains('editing')) {
                return;
            }
            sections = [...document.querySelectorAll(`${TOPICS} > li.section[data-id]`)].map(readSection);
            const total = sections.reduce((sum, { items }) => sum + items.length, 0);

            input = element('input', 'form-control form-control-sm');
            input.type = 'search';
            input.placeholder = 'Filter this course';
            input.setAttribute('aria-label', input.placeholder);
            input.addEventListener('input', show);
            input.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') {
                    input.value = '';
                    show();
                }
            });
            const status = element('small', '');
            status.setAttribute('role', 'status');
            nav = element('nav', '', input, status, element('div', '',
                navButton('', 'Everything', String(total)),
                ...sections.map(({ button }) => button)));
            nav.id = 'mt-sections';
            nav.setAttribute('aria-label', 'Course sections');
            lists[0].before(nav);

            // The lecturer may have removed or emptied the section since last time.
            const saved = GM_getValue(CHOSEN_KEY, {})[course()];
            chosen = sections.some(({ id, button }) => id === saved && !button.disabled) ? saved : '';
            show();
            window.addEventListener('hashchange', followLink);
            followLink();
        }

        // Moodle puts #tcdata right after the last section. Setting up as soon as it
        // arrives, not when the whole page has loaded, keeps the page from jumping.
        const arrival = new MutationObserver(() => {
            if (document.getElementById('tcdata')) {
                arrival.disconnect();
                setUp();
            }
        });

        return {
            enable() {
                enabled = true;
                style.enable();
                if (document.readyState === 'loading') {
                    arrival.observe(document, { childList: true, subtree: true });
                }
                whenDomReady(() => {
                    arrival.disconnect();
                    setUp();
                });
            },
            disable() {
                enabled = false;
                arrival.disconnect();
                style.disable();
                if (nav) {
                    window.removeEventListener('hashchange', followLink);
                    nav.remove();
                    nav = null;
                    document.querySelectorAll('.mt-heading').forEach((heading) => heading.remove());
                    document.querySelectorAll('[data-mt-hidden]')
                        .forEach((node) => node.removeAttribute('data-mt-hidden'));
                }
            },
        };
    }

    // --------------------------------------------------------- File pop-up

    // Downloaded the first time a Word or PowerPoint file is opened, then kept in the browser.
    // Not a @resource, because Tampermonkey would load those into every Moodle page.
    // To update one, change its version and its hash together:
    //   curl -s <url> | openssl dgst -sha256 -binary | base64
    const CDN = 'https://cdn.jsdelivr.net';
    const VIEWER_LIBRARIES = {
        zip: { // JSZip, MIT or GPL-3.0
            url: `${CDN}/npm/jszip@3.10.2/dist/jszip.min.js`,
            sha256: 'f4ObLUaIuEXBBev10vmAMHX5HqD+cr2qwXbDoE3T0sE=',
        },
        docx: { // docx-preview, Apache-2.0
            url: `${CDN}/npm/docx-preview@0.4.1/dist/docx-preview.min.js`,
            sha256: 'xKEzxloRJ5njWxQ8Vy3/+ekjo785tf07B6BqoPj1MMI=',
        },
        pptx: { // pptx-renderer, Apache-2.0
            url: `${CDN}/npm/@aiden0z/pptx-renderer@1.4.0/dist/aiden0z-pptx-renderer.browser.es.js`,
            sha256: '7tltt5qDAO9mpX6KX08sBqXLeKwwt+7NXfkhwFrFBps=',
        },
    };

    const FILE_KINDS = {
        docx: ['docx'],
        pptx: ['pptx'],
        pdf: ['pdf'],
        image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp'],
        media: ['mp4', 'webm', 'm4v', 'mp3', 'm4a', 'ogg', 'wav'],
        text: ['txt', 'md', 'csv', 'tsv', 'log', 'json', 'xml', 'yml', 'yaml', 'tex', 'bib', 'sql', 'sh', 'r', 'm',
            'py', 'ipynb', 'java', 'c', 'h', 'cpp', 'hpp', 'cs', 'js', 'ts', 'css', 'asm', 's', 'hs', 'pl'],
    };
    const extensionOf = (name) => (/\.(\w+)$/.exec(name) || ['', ''])[1].toLowerCase();
    const kindOf = (name) => Object.keys(FILE_KINDS).find((kind) => FILE_KINDS[kind].includes(extensionOf(name)));

    /**
     * Returns one of VIEWER_LIBRARIES as a Blob, from the browser's cache if it is there.
     * Always checked against its hash, because anything on Moodle's site can write to that cache.
     */
    const viewerLibrary = (() => {
        const CACHE = 'moodle-tweaks-viewers';
        const loading = {};

        async function isGenuine(blob, sha256) {
            const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()));
            return btoa(String.fromCharCode(...hash)) === sha256;
        }

        async function load({ url, sha256 }) {
            // The cache may be unavailable, in private windows for example.
            const cache = await caches.open(CACHE).catch(() => null);
            const saved = cache && await cache.match(url).catch(() => null);
            if (saved) {
                const blob = await saved.blob();
                if (await isGenuine(blob, sha256)) {
                    return blob;
                }
            }
            const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
            const blob = await response.blob();
            if (!response.ok || !await isGenuine(blob, sha256)) {
                throw new Error(`Unexpected content from ${url}`);
            }
            if (cache) {
                const current = Object.values(VIEWER_LIBRARIES).map((library) => library.url);
                cache.put(url, new Response(blob))
                    .then(() => cache.keys())
                    .then((keys) => keys.filter((key) => !current.includes(key.url)).map((key) => cache.delete(key)))
                    .catch(() => {}); // no room, so it is downloaded again next time
            }
            return blob;
        }

        return (name) => {
            loading[name] = loading[name] || load(VIEWER_LIBRARIES[name]).catch((error) => {
                delete loading[name]; // so that the next file tries again
                console.warn(LOG_PREFIX, error);
                throw new Error('The viewer could not be downloaded.');
            });
            return loading[name];
        };
    })();

    /**
     * Runs inside the frame that draws Word and PowerPoint files, not in this script:
     * it is passed there as text, so it can use nothing from outside itself.
     */
    function officeFrame() {
        const libraries = {}; // name: promise that it has loaded
        let current = 0;
        let viewer = null;

        const reply = (message) => parent.postMessage(message, '*');

        function loadLibrary(name, code) {
            const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
            return name === 'pptx' ? import(url) : new Promise((resolve, reject) => {
                const node = document.createElement('script');
                Object.assign(node, { src: url, onload: resolve, onerror: reject });
                document.head.append(node);
            });
        }

        async function drawWord(file, root) {
            await libraries.docx;
            await window.docx.renderAsync(file, root, null, { useBase64URL: true });
            // Word writes bullets as codes for its Symbol and Wingdings fonts, which show as
            // nothing, or as boxes, on computers without them.
            const bullets = { '\uf0a7': '▪', '\uf0d8': '➢', '\uf0fc': '✓', '\uf0a8': '◻', '\uf02d': '–' };
            root.querySelectorAll('style').forEach((sheet) => {
                sheet.textContent = sheet.textContent.replace(/[\uf000-\uf0ff]/g, (code) => bullets[code] || '•');
            });
            // Shrink pages that are wider than the pop-up.
            const page = root.querySelector('section.docx');
            const fit = () => {
                root.style.zoom = page ? Math.min(1, innerWidth / (page.offsetWidth + 40)) : 1;
            };
            fit();
            window.onresize = fit;
        }

        /** Speaker notes as { slide number: text }, which the slide library leaves out. */
        async function speakerNotes(file) {
            await libraries.zip;
            const zip = await window.JSZip.loadAsync(file);
            const xml = async (path) => new DOMParser()
                .parseFromString(await zip.file(path).async('string'), 'application/xml');
            const all = (node, name) => [...node.getElementsByTagNameNS('*', name)];
            const targets = new Map(all(await xml('ppt/_rels/presentation.xml.rels'), 'Relationship')
                .map((link) => [link.getAttribute('Id'), link.getAttribute('Target').split('/').pop()]));
            const notes = {};
            const slides = all(await xml('ppt/presentation.xml'), 'sldId');
            for (const [index, slide] of slides.entries()) {
                const rels = `ppt/slides/_rels/${targets.get(slide.getAttribute('r:id'))}.rels`;
                const link = zip.file(rels) && all(await xml(rels), 'Relationship')
                    .find((other) => other.getAttribute('Type').endsWith('/notesSlide'));
                if (link) {
                    const page = await xml(`ppt/notesSlides/${link.getAttribute('Target').split('/').pop()}`);
                    const body = all(page, 'sp')
                        .find((shape) => all(shape, 'ph').some((ph) => ph.getAttribute('type') === 'body'));
                    notes[index] = body ? all(body, 'p')
                        .map((line) => all(line, 't').map((run) => run.textContent).join(''))
                        .join('\n').trim() : '';
                }
            }
            return notes;
        }

        async function drawSlides(file, root, id) {
            const { PptxViewer, RECOMMENDED_ZIP_LIMITS } = await libraries.pptx;
            if (id !== current) {
                return;
            }
            root.className = 'slides'; // sets the width, which the library measures
            const drawn = await PptxViewer.open(file, root, {
                externalMedia: 'block',
                pdfjs: false,
                zipLimits: RECOMMENDED_ZIP_LIMITS,
                lazySlides: true,
                lazyMedia: true,
                listOptions: { windowed: true },
            });
            if (id !== current) {
                drawn.destroy();
                return;
            }
            viewer = drawn;
            reply({ id, done: true }); // the notes can follow
            const slides = [...root.querySelectorAll('[data-slide-index]')];
            const notes = await speakerNotes(file).catch(() => ({}));
            slides.forEach((slide, index) => {
                if (notes[index] && id === current) {
                    const box = document.createElement('div');
                    box.className = 'notes';
                    box.textContent = notes[index];
                    slide.after(box);
                }
            });
        }

        window.addEventListener('message', async ({ source, data }) => {
            if (source !== parent) {
                return;
            }
            if (data.libraries) {
                Object.entries(data.libraries).forEach(([name, code]) => {
                    // One at a time, because docx-preview needs JSZip to be there first.
                    const before = name === 'docx' ? libraries.zip : null;
                    libraries[name] = libraries[name] || Promise.resolve(before).then(() => loadLibrary(name, code));
                });
                return;
            }
            const { id, kind, file } = data;
            current = id;
            window.onresize = null;
            if (viewer) {
                viewer.destroy();
                viewer = null;
            }
            // A new element each time: an earlier file may still be drawing into the old one.
            const root = document.createElement('main');
            document.body.replaceChildren(root);
            scrollTo(0, 0);
            if (!kind) {
                return; // only clearing up
            }
            try {
                await (kind === 'docx' ? drawWord : drawSlides)(file, root, id);
                reply({ id, done: true });
            } catch (error) {
                console.warn('[Moodle Tweaks]', error);
                reply({ id, failed: true });
            }
        });
        window.addEventListener('keydown', ({ key }) => {
            if (['Escape', 'ArrowLeft', 'ArrowRight'].includes(key)) {
                reply({ key });
            }
        });
        document.addEventListener('click', (event) => {
            const link = event.target.closest('a[href^="#"]');
            if (link) { // a table of contents, for example
                event.preventDefault();
                const target = document.getElementById(decodeURIComponent(link.getAttribute('href').slice(1)));
                if (target) {
                    target.scrollIntoView();
                }
            }
        });
        reply({ ready: true });
    }

    // The frame is sandboxed with no access to Moodle, and this policy lets it contact
    // no other site, so nothing inside a file can use or send your data.
    function officeFrameHtml() {
        return `<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank">
            <meta name="referrer" content="no-referrer">
            <meta http-equiv="Content-Security-Policy" content="default-src 'none';
                script-src 'unsafe-inline' blob:; style-src 'unsafe-inline';
                img-src blob: data:; media-src blob: data:; font-src blob: data:">
            <style>
                body { margin: 0; background: #e4e7e9; }
                main { min-height: 100vh; }
                html { overflow-y: scroll; }
                .slides { width: min(72rem, 100% - 2rem); margin: 1rem auto; }
                .docx-wrapper { background: none !important; padding: 1rem !important; }
                .notes { margin: 0 0 1.5rem; padding: 0.5rem 0.75rem; background: #fff8dc;
                    border-left: 3px solid #c9b458; font: 0.875rem/1.5 system-ui, sans-serif; white-space: pre-wrap; }
                .notes::before { content: "Speaker notes"; display: block; font-weight: 600; }
            </style></head><body><script>(${officeFrame})()</script></body></html>`;
    }

    /** Opens files in a pop-up, beside a list of the other files on the page. */
    function filePopupFeature() {
        const RESOURCE = '/mod/resource/view.php';
        const FOLDER = '/mod/folder/view.php';
        const KEEP_BYTES = 200 * 2 ** 20;
        const style = cssFeature(`
            #mt-viewer {
                width: min(96vw, 100rem); max-width: none; height: 94vh; max-height: none; padding: 0;
                border: 0; border-radius: 8px; overflow: hidden; color: #1d2125; background: #fff;
            }
            #mt-viewer::backdrop { background: rgb(0 0 0 / 0.6); }
            #mt-viewer > div {
                display: grid; grid-template: auto minmax(0, 1fr) / 17rem minmax(0, 1fr); height: 100%;
            }
            #mt-viewer header {
                grid-column: 1 / -1; display: flex; align-items: center; gap: 0.5rem;
                padding: 0.5rem 0.75rem; border-bottom: 1px solid #dee2e6;
            }
            #mt-viewer h2 {
                flex: 1; min-width: 0; margin: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
                font-size: 1rem; font-weight: 600;
            }
            #mt-viewer header small { white-space: nowrap; }
            #mt-viewer nav { overflow-y: auto; padding: 0.5rem; border-right: 1px solid #dee2e6; }
            #mt-viewer nav h3 {
                margin: 0.75rem 0.5rem 0.25rem; font-size: 0.8125rem; font-weight: 600; color: #5a6570;
            }
            #mt-viewer nav button {
                display: flex; align-items: center; gap: 0.5rem; width: 100%; padding: 0.3125rem 0.5rem;
                border: 0; border-radius: 4px; background: none; color: inherit;
                font-size: 0.875rem; text-align: left; overflow-wrap: anywhere;
            }
            #mt-viewer nav button:not([aria-current="true"]):hover { background-color: #eef3f4; }
            #mt-viewer nav button[aria-current="true"] { background-color: #006778; color: #fff; }
            #mt-viewer nav img { flex: none; width: 18px; height: 18px; }
            .mt-stage { position: relative; min-width: 0; background: #e4e7e9; }
            .mt-stage > * {
                box-sizing: border-box; position: absolute; inset: 0; width: 100%; height: 100%; border: 0;
                background: #e4e7e9;
            }
            .mt-stage > :is(img, video) { object-fit: contain; }
            .mt-stage > audio { padding: 1.5rem; }
            .mt-stage > pre { margin: 0; padding: 1rem 1.5rem; overflow: auto; background: #fff;
            white-space: pre-wrap; }
            .mt-stage > p { display: grid; place-content: center; margin: 0; padding: 1rem; text-align: center; }
            @media (max-width: 767.98px) {
                #mt-viewer { width: 100vw; height: 100dvh; margin: 0; border-radius: 0; }
                #mt-viewer > div { grid-template-columns: minmax(0, 1fr); }
                #mt-viewer :is(nav, header small) { display: none; }
            }
        `);
        let ui = null; // the pop-up's elements, while it is open
        let entries = []; // { url, name, icon, group, folder, button }
        let index = 0;
        let request = 0; // goes up with each file shown, so late answers can be ignored
        let abort = null;
        let blobUrl = '';
        const files = new Map(); // files shown so far, as { url: { name, blob } }

        const pathOf = (link) => {
            const url = new URL(link.href, location.href);
            return url.origin === location.origin ? url.pathname : '';
        };
        const isFolder = (link) => pathOf(link).endsWith(FOLDER);
        const isFile = (link) => pathOf(link).endsWith(RESOURCE)
            || (pathOf(link).includes('/pluginfile.php/') && Boolean(kindOf(pathOf(link))));

        const lastPart = (path) => {
            const part = path.split('/').pop();
            try {
                return decodeURIComponent(part);
            } catch (error) {
                return part; // not valid encoding, so show it as it is
            }
        };

        /** A link's name, without labels meant for screen readers such as "File". */
        function linkName(link) {
            const copy = (link.querySelector('.instancename') || link).cloneNode(true);
            copy.querySelectorAll('.accesshide, .sr-only').forEach((node) => node.remove());
            return copy.textContent.trim() || lastPart(pathOf(link));
        }

        function entryFor(link) {
            const item = link.closest('li.activity');
            const icon = item && item.querySelector('.activityicon');
            const section = item && item.closest('li.section');
            const outer = section && section.parentElement.closest('li.section');
            const heading = (node) => {
                const title = node && node.querySelector('.sectionname, .accesshide[data-for="section_title"]');
                return title ? title.textContent.trim().replace(/_/g, ' ') : '';
            };
            return {
                url: link.href,
                name: linkName(link),
                icon: icon ? icon.src : '',
                group: [heading(outer), heading(section)].filter(Boolean).join(' · '),
                folder: isFolder(link),
            };
        }

        /** Every file the page is showing now: on a course page, the chosen section or the filter's matches. */
        function filesOnPage() {
            const seen = new Set();
            return [...document.querySelectorAll('#region-main a[href]')]
                .filter((link) => link.getClientRects().length && (isFile(link) || isFolder(link)))
                .map(entryFor)
                .filter(({ url }) => !seen.has(url) && seen.add(url));
        }

        async function get(url) {
            const response = await fetch(url, { credentials: 'include', signal: abort.signal });
            if (!response.ok) {
                throw new Error(`Moodle answered with error ${response.status}.`);
            }
            if (new URL(response.url).pathname.startsWith('/login/')) {
                throw new Error('Your Moodle session has ended. Reload the page and log in again.');
            }
            return response;
        }

        /** The name Moodle gives a file when it sends it. */
        function fileName(response) {
            const header = response.headers.get('Content-Disposition') || '';
            const encoded = /filename\*\s*=\s*UTF-8''([^;]+)/i.exec(header);
            const plain = /filename\s*=\s*"?([^";]+)/i.exec(header);
            return encoded || !plain ? lastPart(encoded ? encoded[1] : new URL(response.url).pathname) : plain[1];
        }

        /** Replaces a folder in the list with the files inside it. */
        async function openFolder(folder) {
            const response = await get(folder.url);
            const page = new DOMParser().parseFromString(await response.text(), 'text/html');
            const seen = new Set();
            return [...page.querySelectorAll('a[href*="/mod_folder/content/"]')]
                .map((link) => new URL(link.getAttribute('href'), folder.url))
                .filter((url) => url.origin === location.origin && !seen.has(url.pathname) && seen.add(url.pathname))
                .map((url) => ({
                    url: url.href,
                    name: lastPart(url.pathname),
                    icon: '',
                    group: [folder.group, folder.name].filter(Boolean).join(' · '),
                }));
        }

        // ---- Drawing

        /** Shows an element or, without one, the document frame, which must stay put: moving it reloads it. */
        function setStage(node) {
            [...ui.stage.children].filter((child) => child !== ui.frame).forEach((child) => child.remove());
            // Covered, not hidden: browsers pause hidden frames, and the slides would never finish.
            ui.frame.inert = Boolean(node);
            if (node) {
                ui.stage.append(node);
            }
        }

        function message(text) {
            setStage(element('p', '', text));
        }

        /** Gets a viewer into the document frame. Called early where possible, to save time. */
        async function prepareViewer(kind) {
            const { frame, frameReady } = ui;
            const names = kind === 'docx' ? ['zip', 'docx'] : ['zip', 'pptx'];
            const blobs = await Promise.all(names.map(viewerLibrary));
            await frameReady;
            if (frame.contentWindow) { // still open
                frame.contentWindow.postMessage({
                    libraries: Object.fromEntries(names.map((name, i) => [name, blobs[i]])),
                }, '*');
            }
        }

        /** The viewer a file will probably need, going by its icon or name; its real name comes with the file. */
        function likelyViewer({ icon, name }) {
            const kind = kindOf(name);
            if (icon.includes('/f/powerpoint') || kind === 'pptx') {
                return 'pptx';
            }
            return icon.includes('/f/document') || kind === 'docx' ? 'docx' : '';
        }

        /** Downloads a file, or returns the copy from the last time it was shown on this page. */
        async function download(entry) {
            if (files.has(entry.url)) {
                return files.get(entry.url);
            }
            // "redirect" asks for the file itself where Moodle would show a page around it.
            const url = new URL(entry.url);
            if (url.pathname.endsWith(RESOURCE)) {
                url.searchParams.set('redirect', '1');
            }
            const response = await get(url);
            const name = fileName(response);
            if (/^text\/html/.test(response.headers.get('Content-Type')) && !/\.html?$/i.test(name)) {
                throw new Error('Moodle sent a page instead of a file. Use "Open in Moodle" to see it.');
            }
            const file = { name, blob: await response.blob() };
            files.set(entry.url, file);
            // Forget the oldest files once they add up to too much memory.
            let size = [...files.values()].reduce((sum, { blob }) => sum + blob.size, 0);
            for (const [oldUrl, old] of files) {
                if (size <= KEEP_BYTES || old === file) {
                    break;
                }
                files.delete(oldUrl);
                size -= old.blob.size;
            }
            return file;
        }

        async function showFile(entry, id) {
            if (likelyViewer(entry)) {
                prepareViewer(likelyViewer(entry)).catch(() => {}); // reported below, if it matters
            }
            const { name, blob } = await download(entry);
            if (id !== request) {
                return;
            }
            const kind = kindOf(name);
            const types = { pdf: 'application/pdf', svg: 'image/svg+xml' };
            const type = types[extensionOf(name)] || blob.type;
            blobUrl = URL.createObjectURL(new Blob([blob], { type }));
            ui.download.href = blobUrl;
            ui.download.download = name;
            ui.download.hidden = false;
            ui.title.title = name;

            if (kind === 'docx' || kind === 'pptx') {
                await prepareViewer(kind);
                if (id === request) {
                    ui.frame.contentWindow.postMessage({ id, kind, file: blob }, '*');
                }
            } else if (kind === 'text') {
                const text = await blob.slice(0, 2 ** 21).text();
                if (id === request) {
                    const cut = blob.size > 2 ** 21 ? '\n\n[Only the first 2 MB is shown.]' : '';
                    setStage(element('pre', '', text, cut));
                }
            } else if (kind) {
                const audio = kind === 'media' && blob.type.startsWith('audio/');
                const node = element({ pdf: 'iframe', image: 'img', media: audio ? 'audio' : 'video' }[kind], '');
                node.controls = true;
                node.title = name;
                node.alt = name;
                node.src = blobUrl;
                setStage(node);
            } else {
                message(`There is no preview for this type of file (${name}). You can download it instead.`);
            }
        }

        async function show(position) {
            const entry = entries[position];
            index = position;
            request += 1;
            const id = request;
            if (abort) {
                abort.abort();
            }
            abort = new AbortController();
            URL.revokeObjectURL(blobUrl);
            ui.frameReady.then(() => {
                if (ui && id === request) {
                    ui.frame.contentWindow.postMessage({ id }, '*'); // clear the last file
                }
            });
            ui.title.textContent = entry.name;
            ui.title.title = '';
            ui.download.hidden = true;
            ui.original.href = entry.url;
            updateList();
            message('Loading…');
            try {
                if (entry.folder) {
                    const contents = await openFolder(entry);
                    if (id !== request) {
                        return;
                    }
                    if (!contents.length) {
                        message('This folder is empty.');
                        return;
                    }
                    entries.splice(position, 1, ...contents);
                    drawList();
                    show(position);
                    return;
                }
                await showFile(entry, id);
            } catch (error) {
                if (ui && id === request) {
                    message(`This file could not be shown. ${error.message}`);
                }
            }
        }

        function step(by) {
            if (entries[index + by]) {
                show(index + by);
            }
        }

        // ---- The pop-up

        function updateList() {
            entries.forEach(({ button }, position) => {
                button.setAttribute('aria-current', String(position === index));
            });
            entries[index].button.scrollIntoView({ block: 'nearest' });
            ui.position.textContent = `${index + 1} of ${entries.length}`;
            ui.previous.disabled = index === 0;
            ui.next.disabled = index === entries.length - 1;
        }

        function drawList() {
            const rows = [];
            let last = '';
            entries.forEach((entry) => {
                if (entry.group !== last) {
                    rows.push(element('h3', '', entry.group || 'Other files'));
                    last = entry.group;
                }
                const button = element('button', '', entry.folder ? `${entry.name} (folder)` : entry.name);
                button.type = 'button';
                if (entry.icon) {
                    const icon = element('img', '');
                    icon.src = entry.icon;
                    icon.alt = '';
                    button.prepend(icon);
                }
                button.addEventListener('click', () => show(entries.indexOf(entry)));
                entry.button = button;
                rows.push(button);
            });
            ui.list.replaceChildren(...rows);
        }

        function onMessage({ source, data }) {
            if (!ui || source !== ui.frame.contentWindow || !data) {
                return;
            }
            if (data.ready) {
                ui.markReady();
            } else if (data.key) {
                onKey(data);
            } else if (data.id === request) {
                if (data.done) {
                    setStage(null);
                } else {
                    message('This file could not be shown. It may be damaged or protected by a password. '
                        + 'You can still download it.');
                }
            }
        }

        function onKey({ key, target }) {
            if (key === 'Escape') {
                ui.dialog.close();
            } else if (!(target instanceof HTMLMediaElement) && (key === 'ArrowLeft' || key === 'ArrowRight')) {
                step(key === 'ArrowLeft' ? -1 : 1);
            }
        }

        function close() {
            request += 1;
            abort.abort();
            URL.revokeObjectURL(blobUrl);
            window.removeEventListener('message', onMessage);
            window.removeEventListener('keydown', onKey);
            ui.dialog.remove();
            document.documentElement.style.overflow = ui.overflow;
            ui = null;
        }

        function open(link) {
            const control = (tag, label, title, onClick) => {
                const node = element(tag, 'btn btn-sm btn-secondary', label);
                node.title = title;
                if (tag === 'button') {
                    node.type = 'button';
                    node.setAttribute('aria-label', title);
                    node.addEventListener('click', onClick);
                }
                return node;
            };
            ui = {
                title: element('h2', ''),
                position: element('small', ''),
                previous: control('button', '‹', 'Previous file (←)', () => step(-1)),
                next: control('button', '›', 'Next file (→)', () => step(1)),
                download: control('a', 'Download', 'Save this file'),
                original: control('a', 'Open in Moodle', 'Open this the usual way, in a new tab'),
                list: element('nav', ''),
                stage: element('div', 'mt-stage'),
                frame: element('iframe', ''),
                overflow: document.documentElement.style.overflow,
            };
            ui.original.target = '_blank';
            ui.title.id = 'mt-viewer-title';
            ui.list.setAttribute('aria-label', 'Files');
            ui.frame.title = 'Document';
            ui.frame.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox');
            ui.frame.srcdoc = officeFrameHtml();
            ui.frameReady = new Promise((resolve) => {
                ui.markReady = resolve;
            });
            ui.stage.append(ui.frame);
            const closeButton = control('button', '✕', 'Close (Esc)', () => ui.dialog.close());
            ui.dialog = element('dialog', '', element('div', '',
                element('header', '', ui.title, ui.position, ui.previous, ui.next,
                    ui.download, ui.original, closeButton),
                ui.list, ui.stage));
            ui.dialog.id = 'mt-viewer';
            ui.dialog.setAttribute('aria-labelledby', ui.title.id);
            ui.dialog.addEventListener('close', close);
            ui.dialog.addEventListener('click', (event) => {
                if (event.target === ui.dialog) {
                    ui.dialog.close(); // the backdrop
                }
            });
            window.addEventListener('message', onMessage);
            window.addEventListener('keydown', onKey);
            document.body.append(ui.dialog);
            document.documentElement.style.overflow = 'hidden';
            ui.dialog.showModal();

            entries = filesOnPage();
            let position = entries.findIndex(({ url }) => url === link.href);
            if (position < 0) {
                entries = [entryFor(link)];
                position = 0;
            }
            drawList();
            show(position);
        }

        function onClick(event) {
            const link = event.target.closest('#region-main a[href]');
            if (!link || event.defaultPrevented || event.button !== 0
                || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
                || document.body.classList.contains('editing') || !(isFile(link) || isFolder(link))) {
                return;
            }
            event.preventDefault();
            event.stopPropagation(); // Moodle opens some files in a new window from here
            open(link);
        }

        return {
            enable() {
                style.enable();
                document.addEventListener('click', onClick, true);
            },
            disable() {
                document.removeEventListener('click', onClick, true);
                if (ui) {
                    ui.dialog.close();
                }
                style.disable();
            },
        };
    }

    // -------------------------------------------------------------- Grades

    const GRADES = '#page-grade-report-user-index';

    /** A course's grades, one compact line per item, without the columns that say nothing. */
    function gradesPageFeature() {
        const style = cssFeature(`
            ${GRADES} #page-header { padding-top: 1rem !important; padding-bottom: 0.5rem !important; }
            ${GRADES} #page #page-header h1 { font-size: 1.5rem !important; }
            ${GRADES} .user-heading { display: none !important; }
            ${GRADES} .user-grade { width: 100%; font-size: 0.9375rem; }
            ${GRADES} .user-grade :is(th, td).cell { padding: 0.375rem 0.75rem !important; vertical-align: middle; }
            ${GRADES} .user-grade .spacer td { padding: 0 !important; }
            ${GRADES} .user-grade .column-itemname .text-uppercase { display: none !important; }
            ${GRADES} .user-grade :is(.column-grade, .column-percentage).cell { font-weight: 600; }
            ${GRADES} .user-grade [data-mt-empty] { display: none; }
        `);
        let enabled = false;

        const isBlank = (cell) => ['', '-'].includes(cell.textContent.trim());

        function markEmptyColumns() {
            const cells = [...document.querySelectorAll(`${GRADES} .user-grade tbody [headers]`)];
            const nameOf = (cell) => [...cell.classList].find((name) => name.startsWith('column-'));
            new Set(cells.map(nameOf)).forEach((name) => {
                if (name && cells.filter((cell) => cell.matches(`.${name}`)).every(isBlank)) {
                    document.querySelectorAll(`${GRADES} .user-grade .${name}`).forEach((cell) => {
                        cell.dataset.mtEmpty = '';
                    });
                }
            });
        }

        return {
            enable() {
                enabled = true;
                style.enable();
                whenDomReady(() => {
                    if (enabled) {
                        markEmptyColumns();
                    }
                });
            },
            disable() {
                enabled = false;
                style.disable();
            },
        };
    }

    // ---------------------------------------------------- Exam calculator

    /**
     * Works out the exam mark needed for each target. All numbers are percentages:
     * "ca" is how much of the module is continuous assessment, and the rest is the exam;
     * each item is worth that much of the module; a mark of null means not marked yet.
     */
    function examNeeded({ ca, minimum, items, targets }) {
        const exam = 100 - ca;
        const earned = items.reduce((sum, { worth, mark }) => sum + (worth * (mark === null ? 0 : mark)) / 100, 0);
        return {
            exam,
            earned,
            needs: targets.map((target) => {
                const missing = target - earned;
                if (exam === 0) {
                    return { target, mark: missing > 1e-9 ? Infinity : 0 };
                }
                // Rounded up, so that the mark shown is always enough.
                const mark = Math.ceil((missing / exam) * 1000 - 1e-9) / 10;
                return { target, mark: Math.max(mark, minimum, 0) };
            }),
        };
    }

    /**
     * Splits the continuous assessment between items by their share. An item with its own
     * "fixed" worth keeps it, and the others divide what is left.
     */
    function splitWorth(ca, items) {
        const free = items.filter(({ fixed }) => fixed === null);
        const left = Math.max(0, ca - items.reduce((sum, { fixed }) => sum + (fixed || 0), 0));
        const shares = free.reduce((sum, { share }) => sum + share, 0);
        return items.map(({ fixed, share }) => {
            if (fixed !== null) {
                return fixed;
            }
            return shares ? (left * share) / shares : 0;
        });
    }

    /** A calculator under a course's grades: what you need in the exam, given your marks so far. */
    function gradeCalculatorFeature() {
        const SAVED_KEY = 'moduleMarks'; // saved as { courseId: see blank() }
        const TARGETS = [50, 60, 70]; // shown below the pass mark
        const style = cssFeature(`
            #mt-calculator { margin-top: 1.5rem; padding: 1rem; border: 1px solid #dee2e6; border-radius: 6px; }
            #mt-calculator h3 { margin: 0 0 0.75rem; font-size: 1.125rem; font-weight: 600; }
            #mt-calculator .mt-fields { display: flex; flex-wrap: wrap; gap: 0.75rem 1.5rem; margin-bottom: 1rem; }
            #mt-calculator .mt-fields label { margin: 0; font-size: 0.875rem; }
            #mt-calculator .mt-number { display: flex; align-items: center; gap: 0.25rem; }
            #mt-calculator .mt-number input { width: 5.5rem; }
            #mt-calculator .mt-answer { padding: 0.75rem 1rem; border-radius: 4px; background: #eef3f4; }
            #mt-calculator .mt-answer p { margin: 0; }
            #mt-calculator .mt-answer .mt-main { font-size: 1.25rem; font-weight: 600; }
            #mt-calculator .mt-answer .mt-warning { color: #8a3b00; }
            #mt-calculator table { width: 100%; max-width: 44rem; margin: 1rem 0 0.5rem; }
            #mt-calculator :is(th, td) { padding: 0.25rem 0.75rem 0.25rem 0; }
            #mt-calculator small { color: #5a6570; }
            @media (max-width: 575.98px) {
                #mt-calculator { padding: 0.75rem; font-size: 0.875rem; }
                #mt-calculator .mt-number input { width: 4.25rem; }
                #mt-calculator :is(th, td) { padding-right: 0.375rem; }
            }
        `);
        let enabled = false;
        let panel = null;
        let state = null;
        let graded = []; // the items in Moodle's table, as { id, name, share, mark }
        let shareNote = '';
        let rows = []; // { item, worth, mark } with the two inputs of each line
        let answer = null;

        const blank = () => ({
            ca: null, // % of the module
            pass: 40,
            minimum: null, // lowest exam mark allowed, if the module has one
            worth: {}, // { item ID: % of the module }, where changed by hand
            expected: {}, // { item ID: mark }, for items not marked yet
            extra: [], // items that are not on Moodle: { id, name, mark }
        });

        const course = () => String(moodleConfig().courseId);
        const load = () => ({ ...blank(), ...GM_getValue(SAVED_KEY, {})[course()] });
        const save = () => GM_setValue(SAVED_KEY, { ...GM_getValue(SAVED_KEY, {}), [course()]: state });

        const tidy = (number) => String(Math.round(number * 100) / 100);

        /** The number in some text, or null. */
        function parse(text) {
            const found = /-?\d+(?:[.,]\d+)?/.exec(text);
            return found ? Number(found[0].replace(',', '.')) : null;
        }

        // ---- Reading Moodle's table

        function readItems(table) {
            const items = [...table.querySelectorAll('tbody th.item.column-itemname')].map((heading) => {
                const row = heading.closest('tr');
                const text = (name) => {
                    const cell = row.querySelector(`.column-${name}`);
                    return cell ? cell.textContent.trim() : '';
                };
                const [low, high] = text('range').split('–').map(parse);
                const grade = parse(text('grade'));
                const hasRange = low !== null && high > low;
                let mark = parse(text('percentage'));
                if (mark === null && grade !== null && hasRange) {
                    mark = ((grade - low) / (high - low)) * 100;
                }
                return {
                    id: heading.id.replace(/_\d+$/, ''), // without the user ID
                    name: heading.querySelector('.gradeitemheader').textContent.trim(),
                    weight: parse(text('weight')),
                    maximum: hasRange ? high : null,
                    mark,
                };
            });
            // Moodle's weights only describe the whole course once everything is marked,
            // and inside a category they are shares of that category.
            const simple = table.querySelectorAll('tbody .category').length <= 1;
            let share = () => 1;
            shareNote = 'equally';
            if (simple && items.every(({ mark, weight }) => mark !== null && weight !== null)) {
                share = ({ weight }) => weight;
                shareNote = 'by Moodle\'s weights';
            } else if (items.every(({ maximum }) => maximum !== null)) {
                share = ({ maximum }) => maximum;
                shareNote = 'by maximum marks';
            }
            return items.map((item) => ({ id: item.id, name: item.name, mark: item.mark, share: share(item) }));
        }

        // ---- The answer

        function currentItems() {
            const items = [
                ...graded.map((item) => ({
                    ...item,
                    mark: item.mark === null ? state.expected[item.id] ?? null : item.mark,
                })),
                ...state.extra.map((item) => ({ ...item, share: 0 })),
            ].map((item) => ({ ...item, fixed: state.worth[item.id] ?? null }));
            const worths = splitWorth(state.ca || 0, items);
            return items.map((item, index) => ({ ...item, worth: worths[index] }));
        }

        function line(text, className = '') {
            return element('p', className, text);
        }

        function update() {
            const items = currentItems();
            rows.forEach(({ id, worth }) => {
                worth.placeholder = state.ca === null ? '' : tidy(items.find((item) => item.id === id).worth);
            });
            if (state.ca === null) {
                answer.replaceChildren(line('Enter how much of the module is continuous assessment (CA), '
                    + 'or how much is the exam. The module outline should say.'));
                return;
            }
            const { exam, earned, needs } = examNeeded({
                ca: state.ca,
                minimum: state.minimum || 0,
                items,
                targets: [state.pass, ...TARGETS.filter((target) => target > state.pass)],
            });
            const [{ mark: needed }, ...others] = needs;
            const lines = [];
            const soFar = `You have ${tidy(earned)}% of the module so far, out of ${tidy(state.ca)}% for CA.`;
            if (exam === 0) {
                lines.push(line(needed ? `Not at ${tidy(state.pass)}% yet` : 'Passed on CA alone', 'mt-main'));
            } else if (needed > 100) {
                lines.push(line(`${tidy(state.pass)}% is out of reach, even with 100% in the exam`, 'mt-main'));
            } else if (needed === 0) {
                lines.push(line(`You already have the ${tidy(state.pass)}% to pass`, 'mt-main'));
            } else {
                lines.push(line(`You need ${tidy(needed)}% in the exam to pass`, 'mt-main'));
            }
            lines.push(line(soFar));
            if (exam > 0 && others.length) {
                const examMark = (mark) => {
                    if (mark > 100) {
                        return 'out of reach';
                    }
                    return mark === 0 ? 'any exam mark' : `${tidy(mark)}%`;
                };
                lines.push(line(`Exam mark for a higher module mark: ${others.map(({ target, mark }) => (
                    `${target}% → ${examMark(mark)}`)).join(' · ')}`));
            }
            const unmarked = items.filter(({ mark, worth }) => mark === null && worth > 0);
            if (unmarked.length) {
                const names = unmarked.map(({ name }) => name).join(', ');
                lines.push(line(`Counted as 0 because there is no mark yet: ${names}.`
                    + ' Enter the mark you expect to see the difference.', 'mt-warning'));
            }
            const total = items.reduce((sum, { worth }) => sum + worth, 0);
            if (Math.abs(total - state.ca) > 0.05) {
                lines.push(line(`The items add up to ${tidy(total)}% of the module, but CA is ${tidy(state.ca)}%.`,
                    'mt-warning'));
            }
            answer.replaceChildren(...lines);
        }

        // ---- The form

        /** A box for a percentage. Calls back with the number, or null when empty or not from 0 to 100. */
        function numberInput(label, value, onChange) {
            const input = element('input', 'form-control form-control-sm');
            Object.assign(input, { type: 'number', min: 0, max: 100, step: 'any', value: value ?? '' });
            input.setAttribute('aria-label', label);
            input.addEventListener('input', () => {
                const number = input.value === '' ? null : Number(input.value);
                const valid = input.validity.valid && (number === null || (number >= 0 && number <= 100));
                input.classList.toggle('is-invalid', !valid);
                onChange(valid ? number : null);
                save();
                update();
            });
            return input;
        }

        const withPercent = (...inputs) => element('span', 'mt-number', ...inputs, '%');

        function setOrDelete(object, id, value) {
            if (value === null) {
                delete object[id];
            } else {
                object[id] = value;
            }
        }

        function itemRow(item) {
            const own = state.extra.find(({ id }) => id === item.id);
            const worth = numberInput(`${item.name}: % of the module`, state.worth[item.id], (value) => {
                setOrDelete(state.worth, item.id, value);
            });
            rows.push({ id: item.id, worth });
            let name = item.name;
            let mark = item.mark === null ? '' : `${tidy(item.mark)}%`;
            const last = element('td', '');
            if (own) {
                name = element('input', 'form-control form-control-sm');
                name.value = own.name;
                name.setAttribute('aria-label', 'Name');
                name.addEventListener('input', () => {
                    own.name = name.value;
                    save();
                    update();
                });
                mark = withPercent(numberInput('Your mark', own.mark, (value) => {
                    own.mark = value;
                }));
                const remove = element('button', 'btn btn-sm btn-link', 'Remove');
                remove.type = 'button';
                remove.addEventListener('click', () => {
                    state.extra = state.extra.filter((other) => other !== own);
                    delete state.worth[own.id];
                    save();
                    draw();
                });
                last.append(remove);
            } else if (item.mark === null) {
                mark = withPercent(numberInput(`${item.name}: mark you expect`, state.expected[item.id], (value) => {
                    setOrDelete(state.expected, item.id, value);
                }));
                last.append(element('small', '', 'expected'));
            }
            return element('tr', '', element('td', '', name), element('td', '', withPercent(worth)),
                element('td', '', mark), last);
        }

        function draw() {
            rows = [];
            const field = (label, input) => element('label', '', label, withPercent(input));
            const ca = numberInput('CA', state.ca, (value) => {
                state.ca = value;
                exam.value = value === null ? '' : tidy(100 - value);
                exam.classList.remove('is-invalid');
            });
            const exam = numberInput('Exam', state.ca === null ? null : 100 - state.ca, (value) => {
                state.ca = value === null ? null : 100 - value;
                ca.value = value === null ? '' : tidy(100 - value);
                ca.classList.remove('is-invalid');
            });
            const pass = numberInput('Pass mark', state.pass, (value) => {
                state.pass = value ?? blank().pass;
            });
            const minimum = numberInput('Minimum exam mark, if there is one', state.minimum, (value) => {
                state.minimum = value;
            });
            minimum.placeholder = 'none';
            pass.placeholder = String(blank().pass);

            const add = element('button', 'btn btn-sm btn-secondary', 'Add work that is not on Moodle');
            add.type = 'button';
            add.addEventListener('click', () => {
                const id = `extra${Date.now()}`;
                state.extra.push({ id, name: 'Other work', mark: null });
                save();
                draw();
                panel.querySelector('tbody tr:last-child input').select();
            });

            const headings = ['Continuous assessment', 'Worth', 'Your mark', ''];
            answer = element('div', 'mt-answer');
            answer.setAttribute('role', 'status');
            panel.replaceChildren(
                element('h3', '', 'Exam calculator'),
                element('div', 'mt-fields', field('CA', ca), field('Exam', exam), field('Pass mark', pass),
                    field('Minimum exam mark', minimum)),
                answer,
                element('table', '',
                    element('thead', '', element('tr', '', ...headings.map((text) => element('th', '', text)))),
                    element('tbody', '', ...graded.map(itemRow),
                        ...state.extra.map(itemRow))),
                add,
                element('p', 'mt-2 mb-0', element('small', '',
                    `CA is split between the items ${shareNote} until you type `
                    + 'your own numbers. Use 0 for work that does not count, such as a dropped lowest mark. '
                    + 'Check the module outline for the real percentages and rules.')),
            );
            update();
        }

        return {
            enable() {
                enabled = true;
                style.enable();
                whenDomReady(() => {
                    // Lecturers can list several people here, and then there is no "you".
                    const reports = document.querySelectorAll(`${GRADES} .user-report-container`);
                    if (!enabled || panel || reports.length !== 1 || !moodleConfig()) {
                        return;
                    }
                    const table = reports[0].querySelector('.user-grade');
                    graded = table ? readItems(table) : [];
                    state = load();
                    panel = element('section', '');
                    panel.id = 'mt-calculator';
                    draw();
                    reports[0].after(panel);
                });
            },
            disable() {
                enabled = false;
                style.disable();
                if (panel) {
                    panel.remove();
                    panel = null;
                }
            },
        };
    }

    // ------------------------------------------------------------ Keep-alive

    // Error codes that mean this page's session is over, so retrying is pointless.
    const SESSION_ENDED = ['servicerequireslogin', 'requireloginerror', 'invalidsesskey'];

    /** Asks Moodle to extend the session. Resolves to 'ok', 'ended' or 'failed'. */
    async function touchSession(cfg) {
        const url = `${cfg.wwwroot}/lib/ajax/service.php`
            + `?sesskey=${encodeURIComponent(cfg.sesskey)}&info=core_session_touch`;
        try {
            const response = await fetch(url, {
                method: 'POST',
                credentials: 'include',
                redirect: 'error', // never follow a redirect away from Moodle
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify([{ index: 0, methodname: 'core_session_touch', args: {} }]),
                signal: AbortSignal.timeout(MINUTE / 2),
            });
            const body = await response.json();
            const result = Array.isArray(body) ? body[0] : body;
            if (result.error) {
                const code = result.exception ? result.exception.errorcode : result.errorcode;
                return SESSION_ENDED.includes(code) ? 'ended' : 'failed';
            }
            return result.data === true ? 'ok' : 'failed';
        } catch (error) {
            return 'failed'; // offline, timed out or not JSON
        }
    }

    function showNotice(message) {
        const notice = document.createElement('div');
        notice.id = 'mt-notice';
        notice.setAttribute('role', 'alert');
        notice.style.cssText = 'position:fixed;right:1rem;bottom:1rem;z-index:10000;max-width:22rem;'
            + 'padding:1rem;background:#fff;color:#222;border:2px solid #b00020;border-radius:4px;'
            + 'box-shadow:0 2px 12px rgba(0,0,0,.3)';
        const text = document.createElement('p');
        text.textContent = message;
        const dismiss = document.createElement('button');
        dismiss.type = 'button';
        dismiss.textContent = 'Dismiss';
        dismiss.addEventListener('click', () => notice.remove());
        notice.append(text, dismiss);
        document.body.append(notice);
    }

    function keepAliveFeature() {
        let timer = null;
        let enabled = false;
        let ended = false; // stays true until the page is reloaded

        function start() {
            const cfg = moodleConfig();
            if (!enabled || ended || !cfg || !cfg.sesskey || !(cfg.userId > 0)) {
                return; // turned off, or not logged in
            }
            if (!cfg.wwwroot.startsWith(location.origin)) {
                return;
            }

            const timeout = (Number(cfg.sessiontimeout) || 3600) * 1000;
            const warning = (Number(cfg.sessiontimeoutwarning) || 0) * 1000;
            // At most half the time before Moodle would show its own timeout warning.
            const interval = Math.max(
                MINUTE,
                Math.min(CONFIG.keepAlive.intervalMinutes * MINUTE, (timeout - warning) / 2)
            );
            const retry = Math.min(CONFIG.keepAlive.retryMinutes * MINUTE, interval);
            let lastSuccess = Date.now(); // loading the page extended the session

            const schedule = (delay) => {
                timer = setTimeout(tick, delay);
            };

            async function tick() {
                const thisTimer = timer;
                const result = await touchSession(cfg);
                if (timer !== thisTimer) {
                    return; // turned off (and perhaps on again) during the request
                }
                if (result === 'ok') {
                    lastSuccess = Date.now();
                    schedule(interval);
                } else if (result === 'failed' && Date.now() - lastSuccess < timeout) {
                    schedule(retry);
                } else {
                    // Ended, or unreachable for so long that it must have ended.
                    ended = true;
                    timer = null;
                    console.warn(LOG_PREFIX, 'Session ended; keep-alive stopped.');
                    showNotice('Your Moodle session has ended. Copy any unsaved work, '
                        + 'then reload the page and log in again.');
                }
            }

            schedule(interval);
        }

        return {
            enable() {
                enabled = true;
                whenDomReady(() => {
                    if (timer === null) {
                        start();
                    }
                });
            },
            disable() {
                enabled = false;
                clearTimeout(timer);
                timer = null;
            },
        };
    }

    // ----------------------------------------------------- Settings

    const FEATURES = [
        { key: 'compactNavbar', label: 'Compact navbar', ...cssFeature(navbarCss()) },
        { key: 'compactDashboard', label: 'Compact dashboard', ...compactDashboardFeature() },
        { key: 'hideAlerts', label: 'Hide site alerts', ...cssFeature(ALERTS_CSS) },
        { key: 'cleanCourseList', label: 'Cleaner course list', ...cssFeature(COURSE_LIST_CSS) },
        { key: 'tidyTitles', label: 'Tidy course titles', ...tidyTitlesFeature() },
        { key: 'courseColours', label: 'Colour-code courses', ...courseColoursFeature() },
        { key: 'coursePages', label: 'Tidy course pages', ...coursePagesFeature() },
        { key: 'filePopup', label: 'Open files in a pop-up', ...filePopupFeature() },
        { key: 'gradesPage', label: 'Tidy grades', ...gradesPageFeature() },
        { key: 'gradeCalculator', label: 'Exam calculator', ...gradeCalculatorFeature() },
        { key: 'keepAlive', label: 'Keep session alive', ...keepAliveFeature() },
    ];

    const isOn = (feature) => GM_getValue(feature.key, CONFIG.defaults[feature.key]) === true;

    function toggle(feature) {
        GM_setValue(feature.key, !feature.active);
        applySettings();
    }

    let menuIds = [];

    function drawMenu() {
        menuIds.forEach((id) => GM_unregisterMenuCommand(id));
        menuIds = FEATURES.map((feature) => GM_registerMenuCommand(
            `${feature.active ? '✅' : '⬜'} ${feature.label}`,
            () => toggle(feature)
        ));
    }

    /** Adds a "Tweaks Settings" card, styled by the theme, beside the dashboard's own. */
    function addSettingsCard() {
        const column = document.querySelector(`${DASHBOARD} #block-region-side-pre`);
        // In edit mode Moodle makes the cards here draggable, and this one is not its own.
        if (!column || document.body.classList.contains('editing')) {
            return;
        }
        const title = element('h3', 'h5 card-title', 'Tweaks Settings');
        title.id = 'mt-settings-title';

        const rows = FEATURES.flatMap((feature) => {
            const input = element('input', 'custom-control-input');
            input.type = 'checkbox';
            input.id = `mt-switch-${feature.key}`;
            input.checked = feature.active;
            input.addEventListener('change', () => toggle(feature));
            feature.input = input;
            const label = element('label', 'custom-control-label', feature.label);
            label.htmlFor = input.id;
            const row = element('div', 'custom-control custom-switch mb-2', input, label);
            return feature.createPanel ? [row, feature.createPanel()] : [row];
        });

        const card = element('section', 'block card mb-3',
            element('div', 'card-body p-3',
                title,
                element('div', 'card-text content mt-3', ...rows)));
        card.id = 'mt-settings';
        card.setAttribute('aria-labelledby', title.id);
        if (CONFIG.settingsCard.position === 'bottom') {
            column.append(card);
        } else {
            column.prepend(card);
        }
    }

    /** Brings every feature, the menu and the card in line with the saved settings. */
    function applySettings() {
        for (const feature of FEATURES) {
            const on = isOn(feature);
            if (on !== Boolean(feature.active)) {
                feature.active = on;
                try {
                    (on ? feature.enable : feature.disable)();
                } catch (error) {
                    // One broken feature must not take the others down with it.
                    console.error(LOG_PREFIX, feature.label, error);
                }
            }
            if (feature.input) {
                feature.input.checked = on;
            }
        }
        drawMenu();
    }

    applySettings();
    whenDomReady(addSettingsCard);
    // Follow changes made in another tab.
    FEATURES.forEach((feature) => GM_addValueChangeListener(feature.key, (key, before, after, remote) => {
        if (remote) {
            applySettings();
        }
    }));
}());
