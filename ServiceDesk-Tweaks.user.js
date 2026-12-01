// ==UserScript==
// @name         Service Desk - Tweaks
// @namespace    ott
// @version      3
// @description  Collection of small tweaks for the Service Desk
// @author       Ottscho IT GmbH
// @match        https://support.ottscho-it-service.de/*
// @grant        none
// @icon         https://www.google.com/s2/favicons?domain=ottscho-it-service.de
// @downloadURL  https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/ServiceDesk-Tweaks.user.js
// @updateURL    https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/ServiceDesk-Tweaks.user.js
// ==/UserScript==
(function() {
    'use strict';

    const style = document.createElement('style');
    style.textContent = `
        /* Board: no scrollbar per column, the columns grow and the board scrolls as a whole */
        [data-testid="board-column-list"] {
            overflow-y: visible !important;
        }
        :has(> [data-testid="board-column"]) {
            height: auto !important;
            min-height: 100% !important;
        }
        [data-first-request] > .overflow-y-auto {
            max-height: none !important;
            overflow-y: visible !important;
        }
    `;
    document.head.appendChild(style);
})();
