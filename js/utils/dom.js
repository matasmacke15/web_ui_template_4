/**
 * DOM Utility Functions
 * 
 * A comprehensive set of helper functions for DOM manipulation and interaction.
 * Provides a simplified, consistent API for common DOM operations while
 * maintaining compatibility with vanilla JavaScript.
 * 
 * Key benefits:
 * - Simplified API for complex DOM operations
 * - Consistent error handling
 * - Support for both element objects and string selectors
 * - Built-in safety checks for null elements
 * - Async file loading capabilities
 * - Animation helpers
 */
const DOM = {
    // In-memory cache for fetched HTML templates
    _htmlCache: new Map(),
    /**
     * Get Element by ID
     * 
     * Shorthand for document.getElementById() with better naming.
     * 
     * @param {string} id - The element ID to find
     * @returns {Element|null} - The DOM element or null if not found
     */
    get: (id) => document.getElementById(id),
    
    /**
     * Get Element by CSS Selector
     * 
     * Shorthand for document.querySelector() for single element selection.
     * 
     * @param {string} selector - CSS selector string
     * @returns {Element|null} - First matching element or null
     */
    select: (selector) => document.querySelector(selector),
    
    /**
     * Get All Elements by CSS Selector
     * 
     * Shorthand for document.querySelectorAll() for multiple element selection.
     * 
     * @param {string} selector - CSS selector string
     * @returns {NodeList} - NodeList of all matching elements
     */
    selectAll: (selector) => document.querySelectorAll(selector),
    
    // Create element
    create: (tag, attributes = {}, content = '') => {
        const element = document.createElement(tag);
        
        // Set attributes
        Object.keys(attributes).forEach(key => {
            if (key === 'className') {
                element.className = attributes[key];
            } else if (key === 'innerHTML') {
                element.innerHTML = attributes[key];
            } else {
                element.setAttribute(key, attributes[key]);
            }
        });
        
        // Set content
        if (content) {
            element.textContent = content;
        }
        
        return element;
    },
    
    // Set content of element (skips DOM writes if unchanged)
    setContent: (element, content) => {
        if (typeof element === 'string') {
            element = DOM.get(element);
        }
        if (element) {
            if (element.innerHTML !== content) {
                element.innerHTML = content;
            }
        }
    },
    
    // Add class to element
    addClass: (element, className) => {
        if (typeof element === 'string') {
            element = DOM.get(element);
        }
        if (element) {
            element.classList.add(className);
        }
    },
    
    // Remove class from element
    removeClass: (element, className) => {
        if (typeof element === 'string') {
            element = DOM.get(element);
        }
        if (element) {
            element.classList.remove(className);
        }
    },
    
    // Toggle class on element
    toggleClass: (element, className) => {
        if (typeof element === 'string') {
            element = DOM.get(element);
        }
        if (element) {
            element.classList.toggle(className);
        }
    },
    
    // Add event listener
    on: (element, event, handler) => {
        if (typeof element === 'string') {
            element = DOM.get(element);
        }
        if (element) {
            element.addEventListener(event, handler);
        }
    },
    
    // Remove event listener
    off: (element, event, handler) => {
        if (typeof element === 'string') {
            element = DOM.get(element);
        }
        if (element) {
            element.removeEventListener(event, handler);
        }
    },
    
    // Load HTML content from file with simple in-memory caching
    loadHTML: async (url) => {
        try {
            // Resolve relative to current location (works under sub-path hosting)
            const resolved = new URL(url, window.location.href).toString();
            if (DOM._htmlCache.has(resolved)) {
                return DOM._htmlCache.get(resolved);
            }
            const response = await fetch(resolved, { cache: 'no-store' });
            const text = await response.text();
            DOM._htmlCache.set(resolved, text);
            return text;
        } catch (error) {
            console.error('Error loading HTML:', error);
            return '<p>Error loading content</p>';
        }
    },
    
    // Clear HTML cache (optionally with predicate)
    clearHTMLCache: (predicate) => {
        if (!predicate) {
            DOM._htmlCache.clear();
            return;
        }
        for (const [key] of DOM._htmlCache) {
            try {
                if (predicate(key)) DOM._htmlCache.delete(key);
            } catch (_) { /* ignore predicate errors */ }
        }
    },

    // Escape text to prevent HTML injection when interpolating strings
    escapeHTML: (value) => {
        const str = String(value ?? '');
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },
    
    // Animate element
    animate: (element, className = 'fade-in') => {
        if (typeof element === 'string') {
            element = DOM.get(element);
        }
        if (element) {
            element.classList.add(className);
            setTimeout(() => {
                element.classList.remove(className);
            }, 300);
        }
    }
};

// Export for use in other modules
window.DOM = DOM;