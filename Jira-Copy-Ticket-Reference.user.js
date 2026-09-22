// ==UserScript==
// @name         Jira - Copy ticket reference
// @namespace    ott
// @version      3
// @description  Adds a copy button to every board card and to the issue detail view that copies "[SUP-123] Name of ticket" without opening the card, plus a per-column button that copies the whole column as a list
// @author       Thomas Lesinski
// @include      https://*.atlassian.net/*
// @grant        none
// @icon         https://www.google.com/s2/favicons?domain=ottscho-it-service.de
// @downloadURL  https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/Jira-Copy-Ticket-Reference.user.js
// @updateURL    https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/Jira-Copy-Ticket-Reference.user.js
// ==/UserScript==
(function() {
    'use strict';

    const CARD_SELECTOR = '[data-testid="platform-board-kit.ui.card.card"]';
    const FOOTER_SELECTOR = '[data-testid="platform-card.ui.card.card-content.footer"]';
    const KEY_SELECTOR = '[data-testid="platform-card.common.ui.key.key"]';
    const LABELS_SELECTOR = '[data-testid="text-label-custom-field-content-card-labels"]';
    const COLUMN_SELECTOR = '[data-testid="platform-board-kit.ui.column.draggable-column.styled-wrapper"]';
    const COLUMN_HEADER_SELECTOR = '[data-testid="platform-board-kit.common.ui.column-header.header.column-header-container"]';
    const COLUMN_NAME_SELECTOR = '[data-testid="platform-board-kit.common.ui.column-header.editable-title.column-title.column-name"]';
    const MEATBALL_SELECTOR = '[data-testid="platform-board-kit.common.ui.column-header.header.meatball"]';

    // Issue detail view (full page /browse/KEY and the issue modal on boards)
    const ISSUE_BREADCRUMB_SELECTOR = '[data-testid="issue.views.issue-base.foundation.breadcrumbs.current-issue.item"]';
    const ISSUE_SUMMARY_SELECTOR = '[data-testid="issue.views.issue-base.foundation.summary.heading"]';
    const ISSUE_KEY_PATTERN = /[A-Z][A-Z0-9_]+-\d+/;

    const BTN_CLASS = 'btn-copy-ticket-reference';
    const COLUMN_BTN_CLASS = 'btn-copy-column-references';
    const ISSUE_BTN_CLASS = 'btn-copy-issue-reference';

    // --- output format for the per-column list -------------------------------
    // -> "SUP-39700 intern CS Plugin Aussagekräftige Missing Fields Fehler"
    const LIST_ITEM_PREFIX = '';     // set to '' for a plain list without bullets
    const LIST_INCLUDE_LABELS = true;  // include the card labels (customer) after the key
    const STRIP_LABEL_IDS = true;      // "FlamingoGroup|10106" -> "FlamingoGroup"
    // Restrict the column button to certain columns, e.g.
    // ['Aufgaben', 'Fertig zur Auslieferung']; null = every column gets one.
    const COLUMNS_WITH_COPY_ALL = null;
    // -------------------------------------------------------------------------

    const ICON_COPY = '<path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z"></path><path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"></path>';
    const ICON_CHECK = '<path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"></path>';
    const ICON_LIST = '<path d="M2 3.25a1.25 1.25 0 1 1 2.5 0 1.25 1.25 0 0 1-2.5 0Zm0 4.75a1.25 1.25 0 1 1 2.5 0A1.25 1.25 0 0 1 2 8Zm0 4.75a1.25 1.25 0 1 1 2.5 0 1.25 1.25 0 0 1-2.5 0Z"></path><path d="M6.75 2.5h8a.75.75 0 0 1 0 1.5h-8a.75.75 0 0 1 0-1.5Zm0 4.75h8a.75.75 0 0 1 0 1.5h-8a.75.75 0 0 1 0-1.5Zm0 4.75h8a.75.75 0 0 1 0 1.5h-8a.75.75 0 0 1 0-1.5Z"></path>';

    const addStyles = () => {
        if (document.getElementById('copy-ticket-reference-styles')) {
            return;
        }
        const style = document.createElement('style');
        style.id = 'copy-ticket-reference-styles';
        style.textContent = `
            .${BTN_CLASS}, .${COLUMN_BTN_CLASS}, .${ISSUE_BTN_CLASS} {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 20px;
                height: 20px;
                margin-left: 2px;
                padding: 0;
                border: 0;
                border-radius: 3px;
                background: transparent;
                color: var(--ds-icon-subtle, #626f86);
                cursor: pointer;
                flex: 0 0 auto;
            }
            .${BTN_CLASS}:hover, .${COLUMN_BTN_CLASS}:hover, .${ISSUE_BTN_CLASS}:hover {
                background: var(--ds-background-neutral-hovered, rgba(9, 30, 66, 0.08));
                color: var(--ds-icon, #44546f);
            }
            .${BTN_CLASS}.is-copied, .${COLUMN_BTN_CLASS}.is-copied, .${ISSUE_BTN_CLASS}.is-copied {
                color: var(--ds-icon-success, #22a06b);
            }
            .${BTN_CLASS} svg, .${COLUMN_BTN_CLASS} svg, .${ISSUE_BTN_CLASS} svg {
                width: 13px;
                height: 13px;
                fill: currentColor;
                pointer-events: none;
            }
            .${COLUMN_BTN_CLASS} {
                width: 24px;
                height: 24px;
                align-self: center;
            }
            .${COLUMN_BTN_CLASS} svg {
                width: 14px;
                height: 14px;
            }
            .${ISSUE_BTN_CLASS} {
                width: 24px;
                height: 24px;
                margin-left: 4px;
                align-self: center;
                vertical-align: middle;
            }
            .${ISSUE_BTN_CLASS} svg {
                width: 14px;
                height: 14px;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    };

    const copyToClipboard = (text) => {
        if (navigator.clipboard) {
            navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
            return;
        }
        fallbackCopy(text);
    };

    const fallbackCopy = (text) => {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
    };

    // The summary span also contains the inline "edit summary" button with its
    // screenreader label, so strip buttons/svgs before reading the text.
    const getVisibleText = (el) => {
        const clone = el.cloneNode(true);
        clone.querySelectorAll('button, svg, [aria-hidden="true"]').forEach(node => node.remove());
        return clone.textContent.replace(/\s+/g, ' ').trim();
    };

    // The label field renders as "FlamingoGroup|10106" - the trailing id is noise.
    const cleanLabels = (text) => {
        return (STRIP_LABEL_IDS ? text.replace(/\|\d+/g, '') : text).replace(/\s+/g, ' ').trim();
    };

    const getCardParts = (card) => {
        const keyEl = card.querySelector(`${KEY_SELECTOR} a`) || card.querySelector(KEY_SELECTOR);
        const footer = card.querySelector(FOOTER_SELECTOR);
        if (!keyEl || !footer || !footer.parentElement) {
            return null;
        }
        const summaryEl = footer.parentElement.querySelector('span');
        const key = keyEl.textContent.trim();
        const summary = summaryEl ? getVisibleText(summaryEl) : '';
        if (!key || !summary) {
            return null;
        }
        const labelsEl = card.querySelector(LABELS_SELECTOR);
        const labels = labelsEl ? cleanLabels(getVisibleText(labelsEl)) : '';
        return { key, summary, labels };
    };

    // -> "[SUP-35740] Thomas Daily"
    const getTicketReference = (card) => {
        const parts = getCardParts(card);
        return parts ? `[${parts.key}] ${parts.summary}` : null;
    };

    // -> "* SUP-39700 intern CS Plugin Aussagekräftige Missing Fields Fehler"
    const getListLine = (card) => {
        const parts = getCardParts(card);
        if (!parts) {
            return null;
        }
        const middle = LIST_INCLUDE_LABELS && parts.labels ? `${parts.labels} ` : '';
        return `${LIST_ITEM_PREFIX}${parts.key} ${middle}${parts.summary}`;
    };

    const getColumnName = (column) => {
        const nameEl = column.querySelector(COLUMN_NAME_SELECTOR);
        return nameEl ? nameEl.textContent.trim() : '';
    };

    // Cards are read in DOM order, which matches the visual order of the column.
    // Only cards that are currently rendered can be read - if Jira virtualises a
    // very long column, scroll it to the bottom once before copying.
    const getColumnList = (column) => {
        return [...column.querySelectorAll(CARD_SELECTOR)]
            .map(getListLine)
            .filter(Boolean)
            .join('\n');
    };

    // Detail view: the breadcrumb item and the summary heading live in the same
    // issue container (full page or modal). Walk up from the breadcrumb until a
    // container also holds the summary, so the modal never picks up the heading
    // of the page behind it.
    const findIssueSummary = (breadcrumb) => {
        let node = breadcrumb.parentElement;
        while (node) {
            const heading = node.querySelector(ISSUE_SUMMARY_SELECTOR);
            if (heading) {
                return heading;
            }
            node = node.parentElement;
        }
        return null;
    };

    const getIssueKey = (breadcrumb) => {
        const text = getVisibleText(breadcrumb);
        const fromText = text.match(ISSUE_KEY_PATTERN);
        if (fromText) {
            return fromText[0];
        }
        const link = breadcrumb.querySelector('a[href*="/browse/"]');
        const fromLink = link && link.getAttribute('href').match(ISSUE_KEY_PATTERN);
        if (fromLink) {
            return fromLink[0];
        }
        const selected = new URLSearchParams(location.search).get('selectedIssue');
        const fromUrl = (selected || location.pathname).match(ISSUE_KEY_PATTERN);
        return fromUrl ? fromUrl[0] : null;
    };

    // -> "[SUP-39996] [strickcafe] Update auf 6.7 - fixes after update"
    const getIssueReference = (breadcrumb) => {
        const key = getIssueKey(breadcrumb);
        const heading = findIssueSummary(breadcrumb);
        const summary = heading ? getVisibleText(heading) : '';
        return key && summary ? `[${key}] ${summary}` : null;
    };

    const swallow = (event) => {
        event.stopPropagation();
        if (event.type !== 'mousedown' && event.type !== 'pointerdown') {
            event.preventDefault();
        }
    };

    const flashCopied = (btn, restoreIcon) => {
        const svg = btn.querySelector('svg');
        svg.innerHTML = ICON_CHECK;
        btn.classList.add('is-copied');
        setTimeout(() => {
            svg.innerHTML = restoreIcon;
            btn.classList.remove('is-copied');
        }, 1200);
    };

    const makeButton = (icon, ariaLabel, title, onClick) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', ariaLabel);
        btn.setAttribute('title', title);
        btn.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${icon}</svg>`;

        ['pointerdown', 'mousedown', 'mouseup', 'dragstart', 'keydown', 'keyup', 'auxclick', 'dblclick'].forEach((type) => {
            btn.addEventListener(type, swallow, true);
        });

        btn.addEventListener('click', (event) => {
            event.stopPropagation();
            event.preventDefault();
            onClick(btn);
        }, true);

        return btn;
    };

    const createCardButton = (card) => {
        const btn = makeButton(ICON_COPY, 'Copy ticket reference', 'Copy "[KEY] Summary"', () => {
            const reference = getTicketReference(card);
            if (!reference) {
                return;
            }
            copyToClipboard(reference);
            flashCopied(btn, ICON_COPY);
        });
        btn.className = BTN_CLASS;
        return btn;
    };

    const createColumnButton = (column) => {
        const btn = makeButton(ICON_LIST, 'Copy all ticket references in this column', 'Copy the whole column as a list', () => {
            const list = getColumnList(column);
            if (!list) {
                return;
            }
            copyToClipboard(list);
            flashCopied(btn, ICON_LIST);
        });
        btn.className = COLUMN_BTN_CLASS;
        return btn;
    };

    // The reference is read on click, so the button stays correct when Jira
    // swaps the issue in place (next/previous issue, edited summary).
    const createIssueButton = (breadcrumb) => {
        const btn = makeButton(ICON_COPY, 'Copy ticket reference', 'Copy "[KEY] Summary"', () => {
            const reference = getIssueReference(breadcrumb);
            if (!reference) {
                return;
            }
            copyToClipboard(reference);
            flashCopied(btn, ICON_COPY);
        });
        btn.className = ISSUE_BTN_CLASS;
        return btn;
    };

    const decorateCards = () => {
        document.querySelectorAll(CARD_SELECTOR).forEach((card) => {
            const existingBtn = card.querySelector(`.${BTN_CLASS}`);
            if (!getTicketReference(card)) {
                if (existingBtn) {
                    existingBtn.remove();
                }
                return;
            }
            if (existingBtn) {
                return;
            }
            const keyContainer = card.querySelector(KEY_SELECTOR);
            if (keyContainer) {
                keyContainer.insertAdjacentElement('afterend', createCardButton(card));
            }
        });
    };

    const decorateColumns = () => {
        document.querySelectorAll(COLUMN_SELECTOR).forEach((column) => {
            const header = column.querySelector(COLUMN_HEADER_SELECTOR);
            if (!header) {
                return;
            }
            const wanted = !COLUMNS_WITH_COPY_ALL || COLUMNS_WITH_COPY_ALL.includes(getColumnName(column));
            const existingBtn = header.querySelector(`.${COLUMN_BTN_CLASS}`);
            if (!wanted) {
                if (existingBtn) {
                    existingBtn.remove();
                }
                return;
            }
            if (existingBtn) {
                return;
            }
            const meatball = header.querySelector(MEATBALL_SELECTOR);
            const btn = createColumnButton(column);
            if (meatball) {
                meatball.insertAdjacentElement('beforebegin', btn);
            } else {
                header.appendChild(btn);
            }
        });
    };

    const decorateIssueDetail = () => {
        document.querySelectorAll(ISSUE_BREADCRUMB_SELECTOR).forEach((breadcrumb) => {
            const next = breadcrumb.nextElementSibling;
            if (next && next.classList.contains(ISSUE_BTN_CLASS)) {
                return;
            }
            breadcrumb.insertAdjacentElement('afterend', createIssueButton(breadcrumb));
        });
    };

    const interval = setInterval(() => {
        addStyles();
        decorateCards();
        decorateColumns();
        decorateIssueDetail();
    }, 250);
})();
