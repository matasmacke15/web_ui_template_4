/**
 * Navigation Component
 * 
 * Manages the main site navigation menu with dropdown support.
 * Handles both desktop and mobile navigation patterns.
 * 
 * Features:
 * - Multi-level navigation menus
 * - Mobile hamburger menu
 * - Active state management
 * - Dropdown menu support
 * - Responsive behavior
 * - Router integration for SPA navigation
 */
const NavigationComponent = {
    /**
     * Render Navigation Content
     * 
     * Loads the navigation HTML template containing the menu structure.
     * Template includes main navigation items and dropdown menus.
     * 
     * @returns {string} - HTML content for navigation
     */
    render: async () => {
        return await DOM.loadHTML('components/html/navigation.html');
    },
    
    // Initialize navigation functionality
    init: async () => {
        console.log('[Navigation] Initializing');
        const navigation = DOM.get('navigation');
        const content = await NavigationComponent.render();
        DOM.setContent(navigation, content);
        
        // Bind navigation events
        NavigationComponent.bindEvents();
        console.log('[Navigation] Initialized');
    },
    
    // Bind navigation events
    bindEvents: () => {
        console.log('[Navigation] Binding events');
        // Mobile menu toggle
        const navToggle = DOM.select('.nav-toggle');
        const navList = DOM.select('.nav-list');
        
        if (navToggle && navList) {
            DOM.on(navToggle, 'click', () => {
                const isActive = navList.classList.toggle('active');
                navToggle.setAttribute('aria-expanded', isActive ? 'true' : 'false');
                console.log('[Navigation] Toggle', { active: isActive });
            });
        }
        
        // Close mobile menu when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('#navigation')) {
                if (navList) {
                    DOM.removeClass(navList, 'active');
                }
                if (navToggle) {
                    navToggle.setAttribute('aria-expanded', 'false');
                }
            }
        });
        
        // Close mobile menu when route changes
        State.subscribe((key) => {
            if (key === 'route') {
                if (navList) {
                    DOM.removeClass(navList, 'active');
                }
                if (navToggle) {
                    navToggle.setAttribute('aria-expanded', 'false');
                }
                console.log('[Navigation] Route change -> close mobile menu');
            }
        });
    }
};

// Export for use in other modules
window.NavigationComponent = NavigationComponent;

// Add ability to enable/disable the navigation bar
NavigationComponent.setDisabled = (isDisabled) => {
  const nav = DOM.get('navigation');
  if (!nav) return;
  if (isDisabled) {
    console.log('[Navigation] Disabling navigation bar');
    DOM.addClass(nav, 'disabled');
  } else {
    console.log('[Navigation] Enabling navigation bar');
    DOM.removeClass(nav, 'disabled');
  }
};