// ==UserScript==
// @name         Shopware - Category/Product url
// @namespace    ott
// @version      2
// @description  Display url in console to directly open category/product/cms page in admin and add a button in admin to open the category/product/landingpage in storefront
// @author       Ottscho IT GmbH
// @include      *
// @grant        none
// @icon         https://www.google.com/s2/favicons?domain=ottscho-it-service.de
// @downloadURL  https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/Shopware-Category-Product-Url.user.js
// @updateURL    https://github.com/ottschoThomas/tampermonkey-bundle/raw/main/Shopware-Category-Product-Url.user.js
// ==/UserScript==

(function() {
    'use strict';

    const logStyle =
        'background: #e7f3ff; color: #0066cc; font-weight: bold; padding: 2px 6px; border-radius: 4px;';
    const valueStyle =
        'color: #0099ff; font-weight: bold; text-decoration: underline;';

    const logValue = (label, value) => {
        console.log(
            `%c${label}: %c%s`,
            logStyle,
            valueStyle,
            value
        );
    };

    // The storefront does not know the cms page id. This flag tells the admin part of this
    // script to look up the cms page of the opened entity and to redirect to it.
    const openCmsParameter = 'ottOpenCms=1';

    const adminRoutes = [
        {
            pattern: /^#\/sw\/product\/detail\/([0-9a-f]{32})/i,
            entity: 'product',
            storefrontPath: 'detail',
        },
        {
            pattern: /^#\/sw\/category\/index\/([0-9a-f]{32})/i,
            entity: 'category',
            storefrontPath: 'navigation',
        },
        {
            pattern: /^#\/sw\/category\/landingPage\/([0-9a-f]{32})/i,
            entity: 'landing_page',
            storefrontPath: 'landingPage',
        },
    ];

    function getActiveAdminRoute() {
        for (const route of adminRoutes) {
            const match = window.location.hash.match(route.pattern);

            if (match) {
                return { ...route, id: match[1] };
            }
        }

        return null;
    }

    function initStorefront() {
        let activeRouteParameters = {};

        try {
            activeRouteParameters = JSON.parse(window.activeRouteParameters || '{}');
        } catch (error) {
            console.warn('Could not parse activeRouteParameters:', window.activeRouteParameters);
        }

        const referencedIdInput = document.querySelector(
            '#productDetailPageBuyProductForm input[name$="[referencedId]"]'
        );

        const productId = referencedIdInput
            ? referencedIdInput.value
            : activeRouteParameters.productId;

        if (productId) {
            window.referencedId = productId;
            window.referencedIdUrl = `${window.location.origin}/admin#/sw/product/detail/${window.referencedId}/base`;
            window.referencedIdCmsUrl = `${window.referencedIdUrl}?${openCmsParameter}`;

            logValue('Product id', window.referencedId);
            logValue('Product url', window.referencedIdUrl);
            logValue('Product cms url', window.referencedIdCmsUrl);
        }

        if (window.activeRoute === 'frontend.landing.page') {
            if (activeRouteParameters.landingPageId) {
                window.activeLandingpageId = activeRouteParameters.landingPageId;
                window.activeLandingpageUrl = `${window.location.origin}/admin#/sw/category/landingPage/${window.activeLandingpageId}/base`;
                window.activeLandingpageCmsUrl = `${window.activeLandingpageUrl}?${openCmsParameter}`;

                logValue('Landingpage id', window.activeLandingpageId);
                logValue('Landingpage url', window.activeLandingpageUrl);
                logValue('Landingpage cms url', window.activeLandingpageCmsUrl);
            }

            return;
        }

        if (window.activeNavigationId) {
            window.activeNavigationUrl = `${window.location.origin}/admin#/sw/category/index/${window.activeNavigationId}/base`;
            window.activeNavigationCmsUrl = `${window.activeNavigationUrl}?${openCmsParameter}`;

            logValue('Navigation id', window.activeNavigationId);
            logValue('Navigation url', window.activeNavigationUrl);
            logValue('Navigation cms url', window.activeNavigationCmsUrl);
        }
    }

    function initAdmin() {
        const buttonClass = 'ott-open-storefront-button';

        const maxCmsPageAttempts = 20;

        // Kept in the session storage, the admin reloads the page after the login
        const pendingCmsRouteKey = 'ott-pending-cms-route';

        let pendingCmsRoute = null;

        try {
            pendingCmsRoute = JSON.parse(window.sessionStorage.getItem(pendingCmsRouteKey));
        } catch (error) {
            pendingCmsRoute = null;
        }

        function setPendingCmsRoute(route) {
            pendingCmsRoute = route;

            if (route) {
                window.sessionStorage.setItem(
                    pendingCmsRouteKey,
                    JSON.stringify({ entity: route.entity, id: route.id })
                );

                return;
            }

            window.sessionStorage.removeItem(pendingCmsRouteKey);
        }

        let isLoadingCmsPage = false;
        let cmsPageAttempts = 0;

        function createButton() {
            const button = document.createElement('button');
            button.classList.add(buttonClass);
            button.type = 'button';
            button.title = 'Open in storefront';
            button.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                    <path d="M15 3h6v6"/>
                    <path d="M10 14 21 3"/>
                </svg>
            `;
            button.style.cssText = `
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                width: 40px;
                height: 40px;
                padding: 0;
                border: 1px solid #cdced4;
                border-radius: 4px;
                background: #fff;
                color: #1e1e24;
                cursor: pointer;
            `;

            button.addEventListener('click', () => {
                // Read the route on click, the admin changes it without reloading the page
                const route = getActiveAdminRoute();

                if (route) {
                    window.open(`${window.location.origin}/${route.storefrontPath}/${route.id}`, '_blank');
                }
            });

            return button;
        }

        function syncButton() {
            const button = document.querySelector(`.${buttonClass}`);

            if (!getActiveAdminRoute()) {
                if (button) {
                    button.remove();
                }

                return;
            }

            if (button) {
                return;
            }

            const actions = document.querySelector('.sw-page__head-area .smart-bar__actions');

            if (!actions) {
                return;
            }

            actions.prepend(createButton());
        }

        async function getCmsPageId(route) {
            const repository = Shopware.Service('repositoryFactory').create(route.entity);
            const entity = await repository.get(route.id, Shopware.Context.api);

            if (!entity) {
                return null;
            }

            if (entity.cmsPageId) {
                return entity.cmsPageId;
            }

            // Variants inherit the layout of their parent product
            if (entity.parentId && 'product' === route.entity) {
                const parent = await repository.get(entity.parentId, Shopware.Context.api);

                return parent ? parent.cmsPageId : null;
            }

            return null;
        }

        function openCmsPage() {
            if (!pendingCmsRoute || isLoadingCmsPage) {
                return;
            }

            // The Shopware global exists before the admin has booted. Wait for the rendered
            // page, the services and the login are not available before that.
            if (!document.querySelector('.sw-page__head-area')) {
                return;
            }

            const route = pendingCmsRoute;

            isLoadingCmsPage = true;

            getCmsPageId(route).then(cmsPageId => {
                setPendingCmsRoute(null);

                if (!cmsPageId) {
                    console.warn(`No cms page assigned to ${route.entity} ${route.id}`);

                    return;
                }

                window.location.replace(
                    `${window.location.origin}${window.location.pathname}#/sw/cms/detail/${cmsPageId}`
                );
            }).catch(error => {
                cmsPageAttempts++;

                if (cmsPageAttempts >= maxCmsPageAttempts) {
                    setPendingCmsRoute(null);

                    console.warn(`Could not load cms page of ${route.entity} ${route.id}:`, error);
                }
            }).finally(() => {
                isLoadingCmsPage = false;
            });
        }

        function readCmsRoute() {
            if (!window.location.hash.includes(openCmsParameter)) {
                return;
            }

            const route = getActiveAdminRoute();

            if (!route) {
                return;
            }

            setPendingCmsRoute(route);
            cmsPageAttempts = 0;

            // Remove the flag right away, the admin drops it on its own redirects (e.g. login)
            window.history.replaceState(
                window.history.state,
                '',
                window.location.href.replace(new RegExp(`[?&]${openCmsParameter}`), '')
            );
        }

        // Read the flag before the admin boots, it does not survive the redirects of the admin
        readCmsRoute();

        setInterval(function () {
            readCmsRoute();

            if ('undefined' === typeof Shopware) {
                return;
            }

            syncButton();
            openCmsPage();
        }, 250);
    }

    if (/\/admin\/?$/.test(window.location.pathname)) {
        initAdmin();

        return;
    }

    initStorefront();
})();
