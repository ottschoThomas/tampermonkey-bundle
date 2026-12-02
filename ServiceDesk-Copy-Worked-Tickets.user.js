// ==UserScript==
// @name         Service Desk - Copy worked tickets
// @namespace    ott
// @version      1
// @description  Adds a button to the times page that copies all tickets worked on as a list
// @author       Ottscho IT GmbH
// @match        https://support.ottscho-it-service.de/*
// @grant        none
// @icon         https://www.google.com/s2/favicons?domain=ottscho-it-service.de
// @downloadURL  https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/ServiceDesk-Copy-Worked-Tickets.user.js
// @updateURL    https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/ServiceDesk-Copy-Worked-Tickets.user.js
// ==/UserScript==
(function() {
    'use strict';

    const BTN_ID = 'btn-copy-worked-tickets';
    const BTN_LABEL = 'Tickets kopieren';

    // -> "SUP-4693 Begriff anpassen", one line per ticket, duplicates (week view) removed
    const getTicketList = () => {
        const lines = [...document.querySelectorAll('main li a[href^="/tickets/"]')].map(link => {
            const summary = link.nextElementSibling?.textContent.trim();
            return [link.textContent.trim(), summary].filter(Boolean).join(' ');
        });
        return [...new Set(lines)].join('\n');
    };

    const createButton = className => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = BTN_ID;
        btn.className = className;
        btn.textContent = BTN_LABEL;
        btn.addEventListener('click', async () => {
            const list = getTicketList();
            if (!list) {
                return;
            }
            await navigator.clipboard.writeText(list);
            btn.textContent = 'Kopiert';
            setTimeout(() => {
                btn.textContent = BTN_LABEL;
            }, 1200);
        });
        return btn;
    };

    // The app is a SPA, so the button has to be re-added after every navigation
    setInterval(() => {
        if ('/zeiten' !== location.pathname || document.getElementById(BTN_ID)) {
            return;
        }
        const reference = document.querySelector('main h1')?.parentElement.querySelector('div > button');
        reference?.after(createButton(reference.className));
    }, 250);
})();
