/**
 * Hero Component
 *
 * Provides the landing hero section used on the home page.
 * Markup is defined in components/html/hero.html and styles in components/css/hero.css.
 */
const HeroComponent = {
    render: async () => {
        return await DOM.loadHTML('components/html/hero.html');
    },
    init: async (containerSelector = '#main-content') => {
        // Currently no interactive behavior required; keep for future use
        // Hook for potential animations on intersection, etc.
    }
};

window.HeroComponent = HeroComponent; 