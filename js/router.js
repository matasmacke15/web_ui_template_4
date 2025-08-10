/**
 * Single Page Application (SPA) Router
 * 
 * This router enables client-side navigation without page reloads.
 * It manages both static routes (fixed URLs) and dynamic routes (parameterized URLs).
 * 
 * Key features:
 * - Hash-based routing (/#/about) for compatibility without server configuration
 * - Static route mapping for fixed pages
 * - Dynamic route patterns with regex for parameterized URLs
 * - Browser history integration with back/forward button support
 * - Automatic page title updates
 * - Loading states and error handling
 */
const Router = {
    /**
     * Static Route Definitions
     * 
     * Maps URL paths to page handlers and metadata.
     * Each route specifies:
     * - page: The main page handler to call
     * - subPage: Optional sub-page within a main page
     * - title: Page title for browser tab and SEO
     */
    routes: {
        '': { page: 'home', title: 'Home' },                    // Root hash route
        '/': { page: 'home', title: 'Home' },                   // Home page
        '/home': { page: 'home', title: 'Home' },               // Alternative home route
        '/transactions': { page: 'transactions', title: 'Transactions' },
        '/transactions/data-extraction': { page: 'transactions', subPage: 'data-extraction', title: 'Data Extraction' },
        '/transactions/templates': { page: 'transactions', subPage: 'templates', title: 'Templates' },
        '/transactions/history': { page: 'transactions', subPage: 'history', title: 'History' },
        '/e-forms': { page: 'eforms', title: 'E-Forms' }
    },

    /**
     * Dynamic Route Patterns
     * 
     * Defines regex patterns for URLs with parameters (e.g., /project/123).
     * Each pattern includes:
     * - pattern: Regex to match the URL format
     * - handler: The page handler function to call
     * 
     * The regex capture groups become parameters passed to the handler.
     */
    dynamicRoutes: [
        {
            pattern: /^\/transactions\/templates\/configure\/(.+)$/,
            handler: 'templateConfig'
        }
    ],
    
    // Initialize router
    init: () => {
        console.log('[Router] Init requested');
        // Prevent multiple init calls from double-binding listeners
        if (Router._initialized) return;
        Router._initialized = true;
        Router._isHandling = false;
        Router._pendingHash = null;
        // Ensure we have a hash prefix; default to '#/' for root
        if (!window.location.hash || window.location.hash === '#') {
            window.location.hash = '#/';
        }

        // Handle browser back/forward and hash changes
        const debouncedHandle = () => {
            // Coalesce multiple hashchange events in same tick
            if (Router._isHandling) {
                Router._pendingHash = window.location.hash;
                return;
            }
            Router._isHandling = true;
            Promise.resolve()
                .then(() => Router.handleRoute())
                .finally(() => {
                    Router._isHandling = false;
                    if (Router._pendingHash !== null && Router._pendingHash !== window.location.hash) {
                        Router._pendingHash = null;
                        debouncedHandle();
                    } else {
                        Router._pendingHash = null;
                    }
                });
        };
        window.addEventListener('popstate', debouncedHandle);
        window.addEventListener('hashchange', debouncedHandle);
        
        // Handle initial route
        console.log('[Router] Handling initial route');
        Router.handleRoute();
        
        // Handle navigation clicks with delegation
        document.addEventListener('click', (e) => {
            const routeTarget = e.target.closest('[data-route]');
            if (routeTarget) {
                // If navigation is disabled, ignore route handling
                const nav = document.getElementById('navigation');
                if (nav && nav.classList.contains('disabled')) {
                    console.log('[Router] Navigation disabled; ignoring route click');
                    e.preventDefault();
                    e.stopPropagation();
                    return;
                }
                e.preventDefault();
                const route = routeTarget.getAttribute('data-route');
                Router.navigate(route);
            }
        });
    },
    
    // Navigate to route (hash-only)
    navigate: (route) => {
        const normalized = route.startsWith('/') ? route : `/${route}`;
        if (window.location.hash === `#${normalized}`) {
            // Already on route; still trigger handler to allow refresh
            window.dispatchEvent(new HashChangeEvent('hashchange'));
            return;
        }
        window.location.hash = `#${normalized}`;
    },
    
    // Handle current route
    handleRoute: () => {
        // Read route from hash (strip leading '#')
        const hashPath = window.location.hash.slice(1); // e.g., '/about' or '/'
        const currentPath = hashPath || '/';
        const route = Router.routes[currentPath];
        
        if (route) {
            // Handle static routes
            console.log('[Router] Static route match', currentPath);
            State.update({
                route: currentPath,
                page: route.page,
                subPage: route.subPage || null,
                dynamicData: null
            });
            
            document.title = `${route.title} - Multi-Page Web App`;
            Router.loadPage(route.page, route.subPage);
            Router.updateNavigation(currentPath);
        } else {
            // Check dynamic routes
            const dynamicMatch = Router.checkDynamicRoutes(currentPath);
            if (dynamicMatch) {
                console.log('[Router] Dynamic route match', currentPath, dynamicMatch);
                State.update({
                    route: currentPath,
                    page: dynamicMatch.handler,
                    subPage: null,
                    dynamicData: dynamicMatch.params
                });
                
                Router.loadDynamicPage(dynamicMatch.handler, dynamicMatch.params);
                Router.updateNavigation(currentPath);
            } else {
                // Handle 404
                console.warn('[Router] No route matched, showing 404 for', currentPath);
                Router.handle404();
            }
        }
    },

    // Check if route matches any dynamic patterns
    checkDynamicRoutes: (path) => {
        for (const route of Router.dynamicRoutes) {
            const match = path.match(route.pattern);
            if (match) {
                return {
                    handler: route.handler,
                    params: match.slice(1) // Remove full match, keep capture groups
                };
            }
        }
        return null;
    },
    
    // Load page content
    loadPage: async (page, subPage = null) => {
        const mainContent = DOM.get('main-content');
        
        try {
            // Show loading state
            DOM.setContent(mainContent, '<div class="loading">Loading...</div>');
            
            let content = '';
            
            if (subPage) {
                // Load subpage content
                const subPageHandler = window[`${page}${subPage.replace('-', '')}Page`];
                if (subPageHandler && typeof subPageHandler.render === 'function') {
                    content = await subPageHandler.render();
                } else {
                    content = `<h1>${subPage.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())}</h1><p>Subpage content coming soon...</p>`;
                }
            } else {
                // Load main page content
                const pageHandler = window[`${page}Page`];
                if (pageHandler && typeof pageHandler.render === 'function') {
                    content = await pageHandler.render();
                } else {
                    content = `<h1>${page.replace(/\b\w/g, l => l.toUpperCase())}</h1><p>Page content coming soon...</p>`;
                }
            }
            
            // Set content with animation
            DOM.setContent(mainContent, content);
            DOM.animate(mainContent);
            
            // Initialize page-specific functionality
            if (subPage) {
                const subPageHandler = window[`${page}${subPage.replace('-', '')}Page`];
                if (subPageHandler && typeof subPageHandler.init === 'function') {
                    subPageHandler.init();
                }
            } else {
                const pageHandler = window[`${page}Page`];
                if (pageHandler && typeof pageHandler.init === 'function') {
                    pageHandler.init();
                }
            }
            
        } catch (error) {
            console.error('Error loading page:', error);
            DOM.setContent(mainContent, '<div class="error">Error loading page content</div>');
        }
    },

    // Load dynamic page content
    loadDynamicPage: async (handler, params) => {
        const mainContent = DOM.get('main-content');
        
        try {
            // Show loading state
            DOM.setContent(mainContent, '<div class="loading">Loading...</div>');
            
            let content = '';
            let title = 'Page';
            
            // Handle different dynamic page types
            if (handler === 'templateConfig') {
                const templateId = params[0];
                const pageHandler = window.transactionstemplateConfigPage;
                if (pageHandler && typeof pageHandler.render === 'function') {
                    content = await pageHandler.render(templateId);
                    title = 'Template Configuration';
                } else {
                    content = `<h1>Template Configuration</h1><p>Unable to load configuration page.</p>`;
                }
            }
            
            // Update page title
            document.title = `${title} - Multi-Page Web App`;
            
            // Set content with animation
            DOM.setContent(mainContent, content);
            DOM.animate(mainContent);
            
            // Initialize page-specific functionality
            if (handler === 'templateConfig') {
                const pageHandler = window.transactionstemplateConfigPage;
                if (pageHandler && typeof pageHandler.init === 'function') {
                    pageHandler.init(params[0]);
                }
            }
            
        } catch (error) {
            console.error('Error loading dynamic page:', error);
            DOM.setContent(mainContent, '<div class="error">Error loading page content</div>');
        }
    },
    
    // Update navigation active state
    updateNavigation: (currentPath) => {
        // Remove active class from all nav links
        const navLinks = DOM.selectAll('.nav-link');
        navLinks.forEach(link => {
            DOM.removeClass(link, 'active');
        });
        
        // Add active class to current route
        const routeToMatch = currentPath === '' ? '/' : currentPath;
        const activeLink = DOM.select(`[data-route="${routeToMatch}"]`);
        if (activeLink) {
            DOM.addClass(activeLink, 'active');
        }
    },
    
    // Handle 404 errors
    handle404: () => {
        State.update({
            route: '/404',
            page: '404',
            subPage: null
        });
        
        document.title = '404 - Page Not Found';
        
        const content = `
            <div class="text-center">
                <h1>404 - Page Not Found</h1>
                <p>The page you're looking for doesn't exist.</p>
                <a href="/" data-route="/" class="btn">Go Home</a>
            </div>
        `;
        
        DOM.setContent('main-content', content);
    },
    
    // Get current route info (hash-based)
    getCurrentRoute: () => {
        const currentPath = window.location.hash.slice(1) || '/';
        return Router.routes[currentPath] || null;
    }
};

// Export for use in other modules
window.Router = Router;