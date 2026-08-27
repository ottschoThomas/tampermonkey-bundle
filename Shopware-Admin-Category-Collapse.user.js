// ==UserScript==
// @name         Shopware Admin Category Collapse
// @namespace    ott
// @version      3
// @description  Adds a button above the admin category tree to collapse all categories
// @author       Thomas Lesinski
// @match        */admin*
// @icon         https://www.google.com/s2/favicons?domain=shopware.com
// @grant        none
// @downloadURL  https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/Shopware-Admin-Category-Collapse.user.js
// @updateURL    https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/Shopware-Admin-Category-Collapse.user.js
// ==/UserScript==

(function() {
    'use strict';

    // The OttAdminCategoryCollapse plugin renders its own button with this class.
    const buttonClass = 'ott-category-collapse-button';

    let ownButton = null;

    function collapseAll(tree) {
        const toggles = Array.from(tree.querySelectorAll('.sw-tree-item.is--opened > .sw-tree-item__element .sw-tree-item__toggle'));

        // Reverse order: children get closed before their parents
        toggles.reverse().forEach(toggle => toggle.click());
    }

    function hasForeignButton() {
        return Array.from(document.querySelectorAll(`.${buttonClass}`)).some(button => button !== ownButton);
    }

    function createButton(tree) {
        const button = document.createElement('button');
        button.classList.add(buttonClass);
        button.type = 'button';
        button.textContent = 'Collapse all categories';
        button.style.cssText = `
            display: block;
            width: 100%;
            margin: 0 0 8px 0;
            padding: 6px 12px;
            border: 1px solid #d1d9e0;
            border-radius: 4px;
            background: #fff;
            color: #303a4f;
            font: inherit;
            font-size: 12px;
            cursor: pointer;
        `;

        button.addEventListener('click', () => collapseAll(tree));

        return button;
    }

    function syncButton() {
        // The plugin renders its button asynchronously, so it can show up after ours. Keep
        // checking on every tick and step aside as soon as another button is there.
        if (hasForeignButton()) {
            if (ownButton) {
                ownButton.remove();
                ownButton = null;
            }

            return;
        }

        if (ownButton && ownButton.isConnected) {
            return;
        }

        ownButton = null;

        const tree = document.querySelector('.sw-category-tree');

        if (!tree) {
            return;
        }

        const content = tree.closest('.sw-collapse__content');

        if (!content) {
            return;
        }

        ownButton = createButton(tree);
        content.parentNode.insertBefore(ownButton, content);
    }

    setInterval(function () {
        if ('undefined' === typeof Shopware) {
            return;
        }

        syncButton();
    }, 250);
})();
