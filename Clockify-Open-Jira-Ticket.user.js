// ==UserScript==
// @name         Clockify - Open Jira ticket
// @namespace    ott
// @version      2
// @description  Add button left of each time entry description to open the SUP ticket in the Service Desk
// @author       Ottscho IT GmbH
// @include      https://app.clockify.me/*
// @grant        none
// @icon         https://www.google.com/s2/favicons?domain=ottscho-it-service.de
// @downloadURL  https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/Clockify-Open-Jira-Ticket.user.js
// @updateURL    https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/Clockify-Open-Jira-Ticket.user.js
// ==/UserScript==

(function() {
    'use strict';

    const TICKET_BASE_URL = 'https://support.ottscho-it-service.de/tickets/';
    const TICKET_REGEX = /SUP-\d+/i;

    const getTicket = (input) => {
        const match = (input.value || '').match(TICKET_REGEX);
        return match ? match[0].toUpperCase() : null;
    };

    setInterval(() => {
        document.querySelectorAll('input.cl-input-description').forEach((input) => {
            const wrapper = input.parentElement;
            let btn = wrapper.previousElementSibling;

            if (!btn || !btn.classList.contains('btn-open-jira-ticket')) {
                btn = document.createElement('button');
                btn.type = 'button';
                btn.classList.add('btn-open-jira-ticket');
                btn.innerHTML = 'Ticket';
                btn.style.cssText = 'margin-right:6px;padding:2px 6px;font-size:11px;border:1px solid #03a9f4;'
                    + 'border-radius:3px;background:#fff;color:#03a9f4;cursor:pointer;flex-shrink:0;';

                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const ticket = getTicket(input);
                    if (ticket) {
                        window.open(TICKET_BASE_URL + ticket, '_blank');
                    }
                });

                wrapper.insertAdjacentElement('beforebegin', btn);
            }

            const ticket = getTicket(input);
            btn.style.visibility = ticket ? 'visible' : 'hidden';
            btn.title = ticket ? `Open ${ticket} in Service Desk` : '';
        });
    }, 250);
})();
