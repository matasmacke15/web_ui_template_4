// Footer Component
const FooterComponent = {
    // Render footer content
    render: async () => {
        const content = await DOM.loadHTML('components/html/footer.html');
        return content;
    },
    
    // Initialize footer functionality
    init: async () => {
        console.log('[Footer] Initializing');
        const footer = DOM.get('footer');
        const content = await FooterComponent.render();
        DOM.setContent(footer, content);
        
        // Set current year dynamically
        const yearElement = DOM.get('current-year');
        if (yearElement) {
            yearElement.textContent = new Date().getFullYear();
        }
        console.log('[Footer] Initialized');
    }
};

// Export for use in other modules
window.FooterComponent = FooterComponent;