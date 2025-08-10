/**
 * Main Application Entry Point
 * 
 * This is the central orchestrator of the entire single-page application (SPA).
 * It manages the initialization sequence, component loading, error handling,
 * and overall application lifecycle.
 * 
 * The App class follows the singleton pattern to ensure only one instance
 * exists throughout the application lifecycle.
 */
class App {
    /**
     * Constructor - Automatically initializes the application
     * Called when the script loads and creates the app instance
     */
    constructor() {
        this.init();
    }
    
    /**
     * Initialize the application
     * Sets up DOM ready detection and starts the initialization sequence
     */
    init() {
        console.log('[App] 🚀 Initializing application');
        
        // Wait for DOM to be ready before starting
        // This ensures all HTML elements are available for manipulation
        if (document.readyState === 'loading') {
            // DOM still loading, wait for DOMContentLoaded event
            document.addEventListener('DOMContentLoaded', () => this.start());
        } else {
            // DOM already loaded, start immediately
            this.start();
        }
    }
    
    /**
     * Start the application - Main initialization sequence
     * This method coordinates the startup of all application systems
     * in the correct order to ensure dependencies are met
     */
    async start() {
        try {
            // Step 1: Load any previously saved application state from localStorage
            // This restores user preferences, current route, etc. from previous sessions
            State.load();
            
            // Step 2: Initialize all UI components (header, navigation, footer, etc.)
            // Initialize independent components in parallel for faster startup
            await this.initializeComponents();
            
            // Step 3: Initialize the client-side router
            // This sets up URL handling, route matching, and navigation
            console.log('[App] Initializing router');
            Router.init();
            
            // Step 4: Set up global error handling
            // Catches unhandled JavaScript errors and promise rejections
            console.log('[App] Setting up global error handling');
            this.setupErrorHandling();
            
            // Step 5: Set up reactive state change listeners
            // Enables components to react to application state changes
            console.log('[App] Setting up state listeners');
            this.setupStateListeners();
            
            console.log('[App] ✅ Initialized successfully');
            
        } catch (error) {
            // If any step fails, handle it gracefully and show user-friendly error
            console.error('❌ Error initializing app:', error);
            this.handleFatalError(error);
        }
    }
    
    /**
     * Initialize all UI components
     * 
     * Components are reusable UI pieces with their own HTML, CSS, and JavaScript.
     * Each component manages its own rendering, event handling, and lifecycle.
     * 
     * This method loads and initializes each component in the correct order,
     * ensuring dependencies are met and UI is properly set up.
     */
    async initializeComponents() {
        console.log('[App] 🔧 Initializing components');
        
        const initializers = [];
        if (typeof HeaderComponent !== 'undefined') {
            initializers.push(HeaderComponent.init());
        }
        if (typeof NavigationComponent !== 'undefined') {
            initializers.push(NavigationComponent.init());
        }
        if (typeof FooterComponent !== 'undefined') {
            initializers.push(FooterComponent.init());
        }

        if (initializers.length) {
            console.log('[App] Waiting for components to initialize');
            await Promise.allSettled(initializers);
        }
        
        console.log('[App] ✅ Components initialized');
    }
    
    // Set up global error handling
    setupErrorHandling() {
        // Handle JavaScript errors
        window.addEventListener('error', (event) => {
            console.error('Global error:', event.error);
            this.showErrorMessage('An unexpected error occurred. Please refresh the page.');
        });
        
        // Handle promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            this.showErrorMessage('An error occurred while loading content.');
        });
    }
    
    // Set up state change listeners
    setupStateListeners() {
        // Listen for route changes
        State.subscribe((key, newValue, oldValue) => {
            if (key === 'route') {
                console.log(`Route changed: ${oldValue} → ${newValue}`);
            }
        });
        
        // Listen for theme changes
        State.subscribe((key, newValue) => {
            if (key === 'theme') {
                document.body.setAttribute('data-theme', newValue);
            }
        });
    }
    
    // Show error message to user
    showErrorMessage(message) {
        const errorDiv = DOM.create('div', {
            className: 'error-message',
            style: 'position: fixed; top: 20px; right: 20px; background: #f8d7da; color: #721c24; padding: 1rem; border-radius: 0.375rem; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); z-index: 9999;'
        }, message);
        
        document.body.appendChild(errorDiv);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 5000);
    }
    
    // Handle fatal errors
    handleFatalError(error) {
        const mainContent = DOM.get('main-content');
        if (mainContent) {
            DOM.setContent(mainContent, `
                <div class="text-center">
                    <h1>⚠️ Application Error</h1>
                    <p>We're sorry, but something went wrong. Please refresh the page to try again.</p>
                    <button onclick="window.location.reload()" class="btn">Refresh Page</button>
                </div>
            `);
        }
    }
    
    // Get app instance (singleton pattern)
    static getInstance() {
        if (!App.instance) {
            App.instance = new App();
        }
        return App.instance;
    }
}

// Initialize the application
const app = App.getInstance();

// Export for debugging/testing
window.App = App;
window.app = app;