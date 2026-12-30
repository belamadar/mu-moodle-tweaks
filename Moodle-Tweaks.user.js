// ==UserScript==
// @name         Moodle Tweaks
// @namespace    https://github.com/belamadar/mu-moodle-tweaks
// @version      3.4.0
// @description  Compact navbar, hidden alerts, a cleaner colour-coded course list, tidier course pages and session keep-alive for Maynooth University Moodle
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
