/**
 * Home Page Handler
 *
 * Manages the main landing page of the application.
 */
const homePage = {
  // Render home page content
  render: async () => {
    let htmlContent = await DOM.loadHTML('pages/home.html');
    htmlContent = await homePage.injectHero(htmlContent);
    // Remove projects section entirely since it's not used
    htmlContent = htmlContent.replace(/<section class="section projects">[\s\S]*?<\/section>/, '');
    return htmlContent;
  },

  // Inject hero component into HTML
  injectHero: async (htmlContent) => {
    const heroHTML = await HeroComponent.render();
    return htmlContent.replace('{{HERO}}', heroHTML);
  },

  // Initialize home page functionality
  init: () => {
    console.log('Home page initialized');
  }
};

// Export for use in other modules
window.homePage = homePage;