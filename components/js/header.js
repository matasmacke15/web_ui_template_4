/**
 * Header Component
 * 
 * Manages the top navigation bar with logo and primary actions.
 * Appears on all pages and provides consistent site navigation.
 * 
 * Features:
 * - Responsive logo display
 * - Primary navigation actions
 * - Scroll effects (optional)
 * - Consistent branding across pages
 */
const HeaderComponent = {
    /**
     * Render Header Content
     * 
     * Loads the header HTML template and returns it as a string.
     * Template contains logo and main action buttons.
     * 
     * @returns {string} - HTML content for header
     */
    render: async () => {
        return await DOM.loadHTML('components/html/header.html');
    },
    
    // Initialize header functionality
    init: async () => {
        console.log('[Header] Initializing');
        const header = DOM.get('header');
        const content = await HeaderComponent.render();
        DOM.setContent(header, content);
        
        // Add any header-specific event listeners here
        HeaderComponent.bindEvents();
        console.log('[Header] Initialized');
    },
    
    // Bind header events
    bindEvents: () => {
        // Example: Add scroll effect
        window.addEventListener('scroll', () => {
            const header = DOM.get('header');
            if (window.scrollY > 100) {
                DOM.addClass(header, 'scrolled');
            } else {
                DOM.removeClass(header, 'scrolled');
            }
        });
        console.log('[Header] Events bound');
    }
};

// Export for use in other modules
window.HeaderComponent = HeaderComponent;