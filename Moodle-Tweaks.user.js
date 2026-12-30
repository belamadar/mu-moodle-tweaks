// ==UserScript==
// @name         Moodle Tweaks
// @namespace    https://github.com/belamadar/mu-moodle-tweaks
// @version      3.1.0
// @description  Compact navbar, hidden alerts, a cleaner colour-coded course list and session keep-alive for Maynooth University Moodle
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
            courseColours: true,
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
            borderWidth: 10, // px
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

    // -------------------------------------------------------- Course colours

    const COLOURS_KEY = 'categoryColours'; // saved as { 'Category name': '#rrggbb' }

    function randomColour() {
        const hue = Math.random() * 360;
        const lightness = 0.35 + Math.random() * 0.25;
        const chroma = 0.7 * Math.min(lightness, 1 - lightness);
        const channel = (n) => {
            const k = (n + hue / 30) % 12;
            const value = lightness - chroma * Math.max(-1, Math.min(k - 3, 9 - k, 1));
            return Math.round(value * 255).toString(16).padStart(2, '0');
        };
        return `#${channel(0)}${channel(8)}${channel(4)}`;
    }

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
        `);
        const load = () => new Map(Object.entries(GM_getValue(COLOURS_KEY, {})));
        const save = () => GM_setValue(COLOURS_KEY, Object.fromEntries(colours));
        let colours = load();
        let enabled = false;
        let panel = null; // the collapsible list on the settings card
        const inputs = new Map(); // category name -> its colour input in the panel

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
            updatePanel();
        }

        function colourRow(name) {
            const input = element('input', 'me-2 p-0');
            input.type = 'color';
            input.style.cssText = 'flex:none;width:2.1875rem;height:1.5rem;cursor:pointer';
            // "input" fires while choosing, for a live preview; "change" fires when done.
            input.addEventListener('input', () => {
                colours.set(name, input.value);
                colourCourses();
            });
            input.addEventListener('change', () => {
                colours = load().set(name, input.value);
                save();
                colourCourses();
            });
            inputs.set(name, input);
            return element('label', 'd-flex align-items-center mb-1', input, name);
        }

        function updatePanel() {
            if (!panel) {
                return;
            }
            panel.hidden = !enabled;
            // Rebuild only for a new category, as that would close an open colour picker.
            if ([...colours.keys()].some((name) => !inputs.has(name))) {
                const names = [...colours.keys()].sort((a, b) => a.localeCompare(b));
                panel.lastChild.replaceChildren(...names.map(colourRow));
            }
            inputs.forEach((input, name) => {
                input.value = colours.get(name);
            });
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
                    for (const block of document.querySelectorAll('.block_myoverview')) {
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
        { key: 'courseColours', label: 'Colour-code courses', ...courseColoursFeature() },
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
