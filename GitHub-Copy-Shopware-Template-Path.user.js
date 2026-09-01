// ==UserScript==
// @name         GitHub - Copy shopware template path
// @namespace    ott
// @version      1
// @description  Adds a second copy button next to "Copy path" that copies the twig template path (everything after Resources/views/)
// @author       Thomas Lesinski
// @include      https://github.com/*
// @grant        none
// @icon         https://www.google.com/s2/favicons?domain=ottscho-it-service.de
// @downloadURL  https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/GitHub-Copy-Shopware-Template-Path.user.js
// @updateURL    https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/GitHub-Copy-Shopware-Template-Path.user.js
// ==/UserScript==
(function() {
    'use strict';

    const MARKER = '/Resources/views';
    const BTN_CLASS = 'btn-copy-template-path';
    const ICON_CODE = 'm11.28 3.22 4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L13.94 8l-3.72-3.72a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215Zm-6.56 0a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L2.06 8l3.72 3.72a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L.47 8.53a.75.75 0 0 1 0-1.06Z';
    const ICON_CHECK = 'M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z';

    const setIcon = (btn, d) => {
        const path = btn.querySelector('svg path');
        if (path) {
            path.setAttribute('d', d);
            [...btn.querySelectorAll('svg path')].slice(1).forEach(p => p.remove());
        }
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

    // "shopware/src/Storefront/Resources/views/storefront/component/product/listing.html.twig"
    // -> "storefront/component/product/listing.html.twig"
    const getTemplatePath = (container) => {
        const filenameEl = container.querySelector('[data-testid="breadcrumbs-filename"]');
        const links = container.querySelectorAll('[data-testid="breadcrumbs"] a');
        if (!filenameEl || !links.length) {
            return null;
        }
        const fileName = filenameEl.innerText.trim().replace(/^\//, '');
        const lastHref = decodeURIComponent(links[links.length - 1].getAttribute('href') || '');
        const markerIndex = lastHref.lastIndexOf(MARKER);
        if (!fileName || markerIndex === -1) {
            return null;
        }
        const subPath = lastHref.slice(markerIndex + MARKER.length).replace(/^\/|\/$/g, '');
        return subPath ? `${subPath}/${fileName}` : fileName;
    };

    const createButton = (copyPathBtn) => {
        const btn = copyPathBtn.cloneNode(true);
        btn.classList.add(BTN_CLASS);
        btn.removeAttribute('aria-labelledby');
        btn.setAttribute('aria-label', 'Copy template path');
        btn.setAttribute('title', 'Copy template path');
        setIcon(btn, ICON_CODE);
        btn.addEventListener('click', () => {
            const templatePath = getTemplatePath(btn.closest('[class*="Breadcrumb-module__container"]'));
            if (!templatePath) {
                return;
            }
            copyToClipboard(templatePath);
            setIcon(btn, ICON_CHECK);
            setTimeout(() => setIcon(btn, ICON_CODE), 1200);
        });
        return btn;
    };

    const interval = setInterval(() => {
        document.querySelectorAll('[class*="Breadcrumb-module__container"]').forEach((container) => {
            const existingBtn = container.querySelector(`.${BTN_CLASS}`);
            const templatePath = getTemplatePath(container);
            if (!templatePath) {
                if (existingBtn) {
                    existingBtn.remove();
                }
                return;
            }
            if (existingBtn) {
                return;
            }
            const copyPathBtn = [...container.children].find(el => el.tagName === 'BUTTON');
            if (copyPathBtn) {
                copyPathBtn.insertAdjacentElement('afterend', createButton(copyPathBtn));
            }
        });
    }, 250);
})();
