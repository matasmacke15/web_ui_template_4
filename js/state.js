/**
 * Global State Management System
 * 
 * Provides centralized state management for the entire application.
 * Implements the Observer pattern for reactive state updates.
 * 
 * Key features:
 * - Centralized state storage
 * - Reactive updates via listener pattern
 * - Automatic localStorage persistence
 * - State change notifications
 * - Type-safe state access methods
 * 
 * Usage:
 * - State.get('route') - Get current route
 * - State.set('theme', 'dark') - Update theme
 * - State.subscribe(callback) - Listen for changes
 */
const State = {
    /**
     * Current Application State
     * 
     * Contains all global application state that needs to be
     * shared between components and persisted across sessions.
     */
    current: {
        route: '/',           // Current URL route
        page: 'home',         // Current main page
        subPage: null,        // Current sub-page (if any)
        user: null,           // Current user data (for future authentication)
        theme: 'light'        // UI theme preference
    },
    
    /**
     * State Change Listeners
     * 
     * Array of callback functions that get notified when state changes.
     * Enables reactive programming - components can respond to state updates.
     */
    listeners: [],
    
    // Get current state
    get: (key) => {
        const val = key ? State.current[key] : State.current;
        console.log('[State] get', key ?? '*', val);
        return val;
    },
    
    // Set state value
    set: (key, value) => {
        const oldValue = State.current[key];
        State.current[key] = value;
        console.log('[State] set', key, { old: oldValue, new: value });
        
        // Notify listeners of state change
        State.notifyListeners(key, value, oldValue);
    },
    
    // Update multiple state values
    update: (newState) => {
        console.log('[State] update', newState);
        Object.keys(newState).forEach(key => {
            State.set(key, newState[key]);
        });
    },
    
    // Add state change listener
    subscribe: (callback) => {
        State.listeners.push(callback);
        console.log('[State] subscribe (count)', State.listeners.length);
        
        // Return unsubscribe function
        return () => {
            State.listeners = State.listeners.filter(listener => listener !== callback);
            console.log('[State] unsubscribe (count)', State.listeners.length);
        };
    },
    
    // Notify all listeners of state change
    notifyListeners: (key, newValue, oldValue) => {
        console.log('[State] notify', key, { old: oldValue, new: newValue, listeners: State.listeners.length });
        State.listeners.forEach(listener => {
            try {
                listener(key, newValue, oldValue);
            } catch (error) {
                console.error('Error in state listener:', error);
            }
        });
    },
    
    // Reset state to initial values
    reset: () => {
        State.current = {
            route: '/',
            page: 'home',
            subPage: null,
            user: null,
            theme: 'light'
        };
        console.log('[State] reset to defaults');
        State.notifyListeners('reset', State.current, {});
    },
    
    // Save state to localStorage
    save: () => {
        try {
            localStorage.setItem('appState', JSON.stringify(State.current));
            console.log('[State] saved to localStorage');
        } catch (error) {
            console.error('Error saving state:', error);
        }
    },
    
    // Load state from localStorage
    load: () => {
        try {
            const saved = localStorage.getItem('appState');
            if (saved) {
                const parsedState = JSON.parse(saved);
                console.log('[State] loaded from localStorage', parsedState);
                State.update(parsedState);
            }
        } catch (error) {
            console.error('Error loading state:', error);
        }
    }
};

// Auto-save state changes
State.subscribe(() => {
    State.save();
});

// Export for use in other modules
window.State = State;