// ==UserScript==
// @name         GitHub Ottscho IT org page
// @namespace    ott
// @version      2
// @description  Focus repository search input field on page load
// @author       Ottscho IT GmbH
// @match        https://github.com/ottschoIT?view_as=member*
// @grant        none
// @icon         https://www.google.com/s2/favicons?domain=ottscho-it-service.de
// @downloadURL  https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/GitHub-Ottscho-IT-org-page.user.js
// @updateURL    https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/GitHub-Ottscho-IT-org-page.user.js
// ==/UserScript==
!function(){"use strict";document.querySelector("#your-repos-filter").focus()}();