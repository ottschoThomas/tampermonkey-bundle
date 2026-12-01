// ==UserScript==
// @name         Service Desk - Copy ticket reference
// @namespace    ott
// @version      1
// @description  Adds a button to every board column that copies the whole column as a list
// @author       Ottscho IT GmbH
// @match        https://support.ottscho-it-service.de/*
// @grant        none
// @icon         https://www.google.com/s2/favicons?domain=ottscho-it-service.de
// @downloadURL  https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/ServiceDesk-Copy-Ticket-Reference.user.js
// @updateURL    https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/ServiceDesk-Copy-Ticket-Reference.user.js
// ==/UserScript==
(function() {
    'use strict';

    const COLUMN_SELECTOR = '[data-testid="board-column"]';
    const CARD_SELECTOR = '[data-testid="board-card"]';
    const BTN_CLASS = 'btn-copy-column-references';

    const ICON_LIST = `
        <path d="M2 3.25a1.25 1.25 0 1 1 2.5 0 1.25 1.25 0 0 1-2.5 0Zm0 4.75a1.25 1.25 0 1 1 2.5 0A1.25 1.25 0 0 1 2
            8Zm0 4.75a1.25 1.25 0 1 1 2.5 0 1.25 1.25 0 0 1-2.5 0Z"></path>
        <path d="M6.75 2.5h8a.75.75 0 0 1 0 1.5h-8a.75.75 0 0 1 0-1.5Zm0 4.75h8a.75.75 0 0 1 0 1.5h-8a.75.75 0 0 1
            0-1.5Zm0 4.75h8a.75.75 0 0 1 0 1.5h-8a.75.75 0 0 1 0-1.5Z"></path>
    `;
    const ICON_CHECK = `
        <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1
            .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"></path>
    `;

    const addStyles = () => {
        if (document.getElementById('copy-column-references-styles')) {
            return;
        }
        const style = document.createElement('style');
        style.id = 'copy-column-references-styles';
        style.textContent = `
            .${BTN_CLASS} {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 24px;
                height: 24px;
                padding: 0;
                border: 0;
                border-radius: 4px;
                background: transparent;
                color: #64748b;
                cursor: pointer;
                flex: 0 0 auto;
            }
            .${BTN_CLASS}:hover {
                background: #e2e8f0;
                color: #334155;
            }
            .${BTN_CLASS}.is-copied {
                color: #16a34a;
            }
            .${BTN_CLASS} svg {
                width: 14px;
                height: 14px;
                fill: currentColor;
                pointer-events: none;
            }
        `;
        document.head.appendChild(style);
    };

    // -> "SUP-4554 intern [Plugin eingereicht] CS Plugin zeitgesteuerte Tags"
    const getListLine = card => {
        const [summary, customer] = [...card.querySelectorAll('a > p')].map(p => p.textContent.trim());
        return [card.dataset.cardKey, customer, summary].filter(Boolean).join(' ');
    };

    const getColumnList = column => [...column.querySelectorAll(CARD_SELECTOR)].map(getListLine).join('\n');

    const createColumnButton = column => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = BTN_CLASS;
        btn.title = 'Copy the whole column as a list';
        btn.setAttribute('aria-label', 'Copy all ticket references in this column');
        btn.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true">${ICON_LIST}</svg>`;
        btn.addEventListener('click', async () => {
            const list = getColumnList(column);
            if (!list) {
                return;
            }
            await navigator.clipboard.writeText(list);
            const svg = btn.querySelector('svg');
            svg.innerHTML = ICON_CHECK;
            btn.classList.add('is-copied');
            setTimeout(() => {
                svg.innerHTML = ICON_LIST;
                btn.classList.remove('is-copied');
            }, 1200);
        });
        return btn;
    };

    setInterval(() => {
        addStyles();
        document.querySelectorAll(COLUMN_SELECTOR).forEach(column => {
            const header = column.querySelector('header');
            if (header && !header.querySelector(`.${BTN_CLASS}`)) {
                header.appendChild(createColumnButton(column));
            }
        });
    }, 250);
})();
