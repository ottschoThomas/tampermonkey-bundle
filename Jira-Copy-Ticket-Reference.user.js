// ==UserScript==
// @name         Jira - Copy ticket reference
// @namespace    ott
// @version      1
// @description  Adds a copy button to every board card that copies "[SUP-123] Name of ticket" without opening the card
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
    const BTN_CLASS = 'btn-copy-ticket-reference';

    const ICON_COPY = '<path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z"></path><path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"></path>';
    const ICON_CHECK = '<path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"></path>';

    const addStyles = () => {
        if (document.getElementById('copy-ticket-reference-styles')) {
            return;
        }
        const style = document.createElement('style');
        style.id = 'copy-ticket-reference-styles';
        style.textContent = `
            .${BTN_CLASS} {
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
            .${BTN_CLASS}:hover {
                background: var(--ds-background-neutral-hovered, rgba(9, 30, 66, 0.08));
                color: var(--ds-icon, #44546f);
            }
            .${BTN_CLASS}.is-copied {
                color: var(--ds-icon-success, #22a06b);
            }
            .${BTN_CLASS} svg {
                width: 13px;
                height: 13px;
                fill: currentColor;
                pointer-events: none;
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

    // -> "[SUP-35740] Thomas Daily"
    const getTicketReference = (card) => {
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
        return `[${key}] ${summary}`;
    };

    const swallow = (event) => {
        event.stopPropagation();
        if (event.type !== 'mousedown' && event.type !== 'pointerdown') {
            event.preventDefault();
        }
    };

    const createButton = (card) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = BTN_CLASS;
        btn.setAttribute('aria-label', 'Copy ticket reference');
        btn.setAttribute('title', 'Copy "[KEY] Summary"');
        btn.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${ICON_COPY}</svg>`;

        ['pointerdown', 'mousedown', 'mouseup', 'dragstart', 'keydown', 'keyup', 'auxclick', 'dblclick'].forEach((type) => {
            btn.addEventListener(type, swallow, true);
        });

        btn.addEventListener('click', (event) => {
            event.stopPropagation();
            event.preventDefault();
            const reference = getTicketReference(card);
            if (!reference) {
                return;
            }
            copyToClipboard(reference);
            const svg = btn.querySelector('svg');
            svg.innerHTML = ICON_CHECK;
            btn.classList.add('is-copied');
            setTimeout(() => {
                svg.innerHTML = ICON_COPY;
                btn.classList.remove('is-copied');
            }, 1200);
        }, true);

        return btn;
    };

    const interval = setInterval(() => {
        addStyles();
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
                keyContainer.insertAdjacentElement('afterend', createButton(card));
            }
        });
    }, 250);
})();
