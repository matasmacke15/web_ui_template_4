# Multi-Page Web App Template - Comprehensive Documentation

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Project Structure](#project-structure)
4. [Core Systems](#core-systems)
5. [Components](#components)
6. [Pages & Routing](#pages--routing)
7. [Dynamic Content](#dynamic-content)
8. [Styling Architecture](#styling-architecture)
9. [Development Guide](#development-guide)
10. [Deployment](#deployment)
11. [API Reference](#api-reference)
12. [Best Practices](#best-practices)
13. [Troubleshooting](#troubleshooting)

---

## Overview

This is a modern, modular single-page application (SPA) template built with vanilla HTML, CSS, and JavaScript. It provides a solid foundation for building scalable web applications without the complexity of large frameworks.

### Key Features

- ✅ **Single Page Application** - Smooth navigation without page reloads
- ✅ **Modular Components** - Reusable UI components with separate HTML, CSS, and JS
- ✅ **Client-Side Routing** - Hash-based routing with browser history support
- ✅ **State Management** - Global state with localStorage persistence
- ✅ **Dynamic Pages** - Template-based dynamic content generation
- ✅ **Responsive Design** - Mobile-first approach with flexible layouts
- ✅ **No Dependencies** - Pure vanilla JavaScript, no external frameworks
- ✅ **Production Ready** - Error handling, animations, and SEO considerations

### Technology Stack

- **HTML5** - Semantic markup with accessibility in mind
- **CSS3** - Modern styling with Flexbox, Grid, and animations
- **JavaScript ES6+** - Modern JavaScript with modules and async/await
- **No Build Process** - Works directly in browsers, no compilation needed

---

## Current Milestone: UI Ready State (2025-08)

This milestone focuses on performance, clarity, and robust UX while keeping functionality intact.

- Performance
  - `DOM.loadHTML` caches templates in-memory and `DOM.setContent` skips writes when content is unchanged.
  - Router debounced; avoids double-renders and guards multiple initializations.
  - App initializes header, navigation, and footer in parallel.
- UX & Visuals
  - Hero glow is full-bleed via `.hero-bg` behind content; eliminates boxed glow artifact.
  - Footer is transparent, no separator line, and shows only the copyright text.
- File Uploads
  - Upload selection is scoped per page via `FileUpload.mount(container, { scope: 'templates'|'extraction' })` so pages don’t interfere.
  - Same-file re-uploads enabled by resetting file input value after each selection.
  - Templates page enforces duplicate document-name guard; preview handled via `TemplateBlobs`.
  - Data Extraction page’s Validate toggle is driven by `ValidationUtils` probing `data/test/<PDF_BASENAME>.json`.

These changes reduce network and layout work, improve navigation smoothness, and keep the code modular and maintainable.

---

## Architecture

### Design Patterns

The application follows several key design patterns:

#### 1. **Component Pattern**
Each UI component consists of three files:
- `component.html` - Template markup
- `component.css` - Component-specific styles
- `component.js` - Component logic and behavior

#### 2. **Module Pattern**
JavaScript modules expose specific APIs:
```javascript
const ComponentName = {
    render: async () => { /* render logic */ },
    init: () => { /* initialization */ },
    bindEvents: () => { /* event handling */ }
};
```

#### 3. **Observer Pattern**
State management uses observers for reactive updates:
```javascript
State.subscribe((key, newValue, oldValue) => {
    // React to state changes
});
```

#### 4. **Template Pattern**
HTML templates with placeholder replacement:
```html
<h1>{{PROJECT_TITLE}}</h1>
<p>{{PROJECT_DESCRIPTION}}</p>
```

### Application Flow

```
1. User loads index.html
2. App.js initializes application
3. Components load and render
4. Router sets up navigation
5. User interacts with UI
6. Router handles navigation
7. Pages render dynamically
8. State updates trigger reactions
```

---

## Project Structure

```
web_app/
├── index.html                 # Main SPA entry point
├── css/
│   └── styles.css            # Global styles and utilities
├── components/               # Reusable UI components
│   ├── html/                 # Component HTML templates
│   │   ├── header.html
│   │   ├── navigation.html
│   │   ├── footer.html
│   │   └── project-card.html
│   ├── css/                  # Component-specific styles
│   │   ├── header.css
│   │   ├── navigation.css
│   │   ├── footer.css
│   │   └── project-card.css
│   └── js/                   # Component JavaScript logic
│       ├── header.js
│       ├── navigation.js
│       ├── footer.js
│       └── project-card.js
├── pages/                    # Page HTML templates
│   ├── home.html
│   ├── about.html
│   ├── services.html
│   ├── project-detail.html
│   ├── project-not-found.html
│   └── services/
│       ├── web-development.html
│       └── mobile-development.html
└── js/                       # Core JavaScript modules
    ├── app.js               # Main application orchestrator
    ├── router.js            # Client-side routing system
    ├── state.js             # Global state management
    ├── pages/               # Page-specific JavaScript
    │   ├── home.js
    │   ├── about.js
    │   ├── services.js
    │   ├── project-detail.js
    │   └── services/
    │       ├── web-development.js
    │       └── mobile-development.js
    └── utils/
        └── dom.js           # DOM manipulation utilities
```

### File Naming Conventions

- **HTML files**: `kebab-case.html`
- **CSS files**: `kebab-case.css`
- **JavaScript files**: `kebab-case.js`
- **Component names**: `PascalCase` in JavaScript
- **CSS classes**: `kebab-case`
- **IDs**: `kebab-case`

---

## Core Systems

### 1. Application Orchestrator (app.js)

The main application class that coordinates initialization:

```javascript
class App {
    constructor() { /* Auto-initialize */ }
    init() { /* DOM ready detection */ }
    async start() { /* Main initialization sequence */ }
    async initializeComponents() { /* Load UI components */ }
    setupErrorHandling() { /* Global error handling */ }
    setupStateListeners() { /* Reactive state updates */ }
}
```

**Initialization Sequence:**
1. Load saved state from localStorage
2. Initialize UI components (header, nav, footer)
3. Initialize router for navigation
4. Set up global error handling
5. Set up state change listeners

### 2. Router System (router.js)

Handles client-side navigation with hash-based routing:

#### Static Routes
```javascript
routes: {
    '/': { page: 'home', title: 'Home' },
    '/about': { page: 'about', title: 'About' },
    '/services': { page: 'services', title: 'Services' }
}
```

#### Dynamic Routes
```javascript
dynamicRoutes: [
    {
        pattern: /^\/project\/(.+)$/,  // Regex pattern
        handler: 'projectDetail'       // Handler function
    }
]
```

**Route Handling Process:**
1. User clicks link with `data-route` attribute
2. Router captures click and prevents default
3. URL hash updates (e.g., `/#/about`)
4. Router matches route pattern
5. Appropriate page handler is called
6. Content is rendered and injected into DOM

### 3. State Management (state.js)
### 4. Validation Utilities (validation.js)

Centralized utilities for validation-related checks used by pages and components.

```javascript
ValidationUtils.probeTestJsonForFileName(fileName) // -> { exists, expected, url }
```

Purpose:
- Given a PDF filename, checks for a matching test JSON in `data/test/<PDF_BASENAME>.json`.
- Used by the Data Extraction page and File Upload component to enable/disable the Validate toggle consistently.

Loaded globally via `index.html` before router initialization.


Centralized state management with reactive updates:

```javascript
const State = {
    current: { /* Current state */ },
    listeners: [ /* Change listeners */ ],
    
    get: (key) => { /* Get state value */ },
    set: (key, value) => { /* Set state value */ },
    subscribe: (callback) => { /* Listen for changes */ },
    save: () => { /* Persist to localStorage */ },
    load: () => { /* Restore from localStorage */ }
}
```

**State Properties:**
- `route` - Current URL route
- `page` - Current main page
- `subPage` - Current sub-page (if any)
- `user` - User data (for future authentication)
- `theme` - UI theme preference

### 4. DOM Utilities (utils/dom.js)

Simplified DOM manipulation API:

```javascript
const DOM = {
    // Element selection
    get: (id) => { /* Get by ID */ },
    select: (selector) => { /* Query selector */ },
    selectAll: (selector) => { /* Query all */ },
    
    // Content manipulation
    setContent: (element, content) => { /* Set innerHTML */ },
    create: (tag, attributes, content) => { /* Create element */ },
    
    // Class management
    addClass: (element, className) => { /* Add class */ },
    removeClass: (element, className) => { /* Remove class */ },
    toggleClass: (element, className) => { /* Toggle class */ },
    
    // Event handling
    on: (element, event, handler) => { /* Add listener */ },
    off: (element, event, handler) => { /* Remove listener */ },
    
    // File loading
    loadHTML: async (url) => { /* Load HTML file */ },
    
    // Animations
    animate: (element, className) => { /* Add animation */ }
}
```

---

## Components

### Component Architecture

Each component follows a three-file pattern:

#### 1. HTML Template (`components/html/component.html`)
```html
<div class="component-container">
    <h2>{{COMPONENT_TITLE}}</h2>
    <p>{{COMPONENT_CONTENT}}</p>
</div>
```

#### 2. CSS Styles (`components/css/component.css`)
```css
.component-container {
    /* Component-specific styles */
}
```

#### 3. JavaScript Logic (`components/js/component.js`)
```javascript
const ComponentName = {
    render: async () => {
        const template = await DOM.loadHTML('components/html/component.html');
        return template.replace('{{PLACEHOLDER}}', actualValue);
    },
    
    init: async () => {
        const container = DOM.get('component-container');
        const content = await ComponentName.render();
        DOM.setContent(container, content);
        ComponentName.bindEvents();
    },
    
    bindEvents: () => {
        // Add event listeners
    }
};
```

### Available Components

#### 1. Header Component
**Purpose:** Top navigation bar with logo and primary actions
**Files:** `header.html`, `header.css`, `header.js`
**Features:**
- Responsive logo display
- Primary action buttons
- Scroll effects

#### 2. Navigation Component
**Purpose:** Main site navigation with dropdown menus
**Files:** `navigation.html`, `navigation.css`, `navigation.js`
**Features:**
- Multi-level navigation
- Mobile hamburger menu
- Active state management
- Dropdown menus

#### 3. Footer Component
**Purpose:** Site footer with links and information
**Files:** `footer.html`, `footer.css`, `footer.js`
**Features:**
- Multi-column layout
- Dynamic copyright year
- Contact information
- Quick links

#### 4. Project Card Component
**Purpose:** Reusable project display cards
**Files:** `project-card.html`, `project-card.css`, `project-card.js`
**Features:**
- Project information display
- Technology tags
- Status indicators
- Interactive buttons
- Hover effects

### Creating New Components

1. **Create HTML template** in `components/html/`
2. **Create CSS styles** in `components/css/`
3. **Create JavaScript logic** in `components/js/`
4. **Include CSS** in `index.html`
5. **Include JavaScript** in `index.html`
6. **Initialize in app.js** if needed globally

---

## Pages & Routing (Updated)

- Home (`/`)
- Transactions (`/transactions`)
  - Data Extraction (`/transactions/data-extraction`)
  - Templates (`/transactions/templates`)
  - History (`/transactions/history`)
- E-Forms (`/e-forms`)
- Project Detail (`/project/{id}`)

#### Data Extraction Page (Validation Toggle)

- The Validate toggle remains disabled until a PDF is selected and a matching JSON file is present under `data/test/` with the same base name.
  - Example: Uploading `Report.pdf` expects `data/test/Report.json`.
- The probe is centralized in `ValidationUtils.probeTestJsonForFileName()` and invoked by:
  - `js/pages/transactions/data-extraction.js` during init and on file selection
  - `components/js/file-upload.js` when mounted with `{ scope: 'extraction' }`
- This keeps behavior consistent and logs helpful messages to the console.

### Page Types

#### 1. Static Pages
Fixed content pages with dedicated HTML files:
- **Home** (`pages/home.html`) - Landing page with project showcase
- **About** (`pages/about.html`) - Company/project information
- **Services** (`pages/services.html`) - Service offerings overview

#### 2. Sub-Pages
Nested pages within main sections:
- **Services/Web Development** - Detailed service information
- **Services/Mobile Development** - Mobile app development details

#### 3. Dynamic Pages
Template-based pages with parameter-driven content:
- **Project Details** (`/project/{id}`) - Individual project pages

### Page Structure

Each page consists of:

#### 1. HTML Template (`pages/page.html`)
```html
<div class="fade-in">
    <h1>Page Title</h1>
    <div class="content">
        <!-- Page content -->
    </div>
</div>
```

#### 2. JavaScript Handler (`js/pages/page.js`)
```javascript
const pagePage = {
    render: async () => {
        return await DOM.loadHTML('pages/page.html');
    },
    
    init: () => {
        console.log('Page initialized');
        pagePage.bindEvents();
    },
    
    bindEvents: () => {
        // Page-specific event handlers
    }
};
```

### Adding New Pages

1. **Create HTML template** in `pages/`
2. **Create JavaScript handler** in `js/pages/`
3. **Add route definition** in `router.js`
4. **Include JavaScript** in `index.html`
5. **Add navigation link** if needed

---

## Dynamic Content

### Template System

The application uses a simple but powerful template system:

#### Placeholder Format
```html
{{PLACEHOLDER_NAME}}
```

#### Replacement Process
```javascript
template.replace(/\{\{PLACEHOLDER_NAME\}\}/g, actualValue)
```

### Dynamic Pages

#### Project Detail Pages

**URL Pattern:** `/#/project/{project-id}`

**Process:**
1. Router matches `/project/(.+)` pattern
2. Extracts project ID from URL
3. Calls `projectDetailPage.render(projectId)`
4. Looks up project data by ID
5. Loads HTML template
6. Replaces placeholders with project data
7. Returns rendered content

**Data Structure:**
```javascript
{
    id: 'project-id',
    title: 'Project Title',
    description: 'Brief description',
    category: 'Web Development',
    image: '🚀',
    technologies: ['React', 'Node.js'],
    status: 'Completed',
    details: {
        overview: 'Detailed description',
        features: ['Feature 1', 'Feature 2'],
        challenges: 'Technical challenges faced',
        solution: 'How challenges were solved'
    }
}
```

### Creating Dynamic Pages

1. **Define route pattern** in `router.js`
2. **Create HTML template** with placeholders
3. **Create page handler** with `render(params)` method
4. **Implement data lookup logic**
5. **Add template replacement logic**

---

## Styling Architecture

### CSS Organization

#### 1. Global Styles (`css/styles.css`)
- Reset and base styles
- Typography system
- Layout utilities
- Animation definitions
- Global responsive rules

#### 2. Component Styles (`components/css/*.css`)
- Component-specific styling
- Scoped to component classes
- Independent and reusable

#### 3. Utility Classes
```css
.text-center { text-align: center; }
.btn { /* Button styles */ }
.card { /* Card layout */ }
.fade-in { /* Animation */ }
```

### Design System

#### Colors
```css
:root {
    --primary-color: #007bff;
    --secondary-color: #6c757d;
    --success-color: #28a745;
    --warning-color: #ffc107;
    --error-color: #dc3545;
}
```

#### Typography Scale
```css
h1 { font-size: 2.5rem; }   /* 40px */
h2 { font-size: 2rem; }     /* 32px */
h3 { font-size: 1.5rem; }   /* 24px */
h4 { font-size: 1.25rem; }  /* 20px */
h5 { font-size: 1rem; }     /* 16px */
```

#### Spacing System
```css
.m-1 { margin: 0.25rem; }   /* 4px */
.m-2 { margin: 0.5rem; }    /* 8px */
.m-3 { margin: 1rem; }      /* 16px */
.m-4 { margin: 1.5rem; }    /* 24px */
```

### Responsive Design

#### Breakpoints
```css
/* Mobile first approach */
@media (min-width: 576px) { /* Small devices */ }
@media (min-width: 768px) { /* Medium devices */ }
@media (min-width: 992px) { /* Large devices */ }
@media (min-width: 1200px) { /* Extra large devices */ }
```

#### Grid System
```css
.grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 1rem;
}
```

---

## Development Guide

### Getting Started

1. **Clone or download** the template
2. **Open in code editor** (VS Code recommended)
3. **Start local server**:
   ```bash
   # Python
   python -m http.server 8000
   
   # Node.js
   npx http-server
   
   # PHP
   php -S localhost:8000
   ```
4. **Open in browser**: `http://localhost:8000`

### Development Workflow

#### 1. Adding Content
- **Static content**: Edit HTML files directly
- **Dynamic content**: Update data structures in JavaScript
- **Styling**: Add CSS to appropriate component files

#### 2. Adding Functionality
- **Page behavior**: Add to page JavaScript files
- **Global behavior**: Add to core system files
- **Reusable behavior**: Create new components

#### 3. Testing
- **Manual testing**: Use browser dev tools
- **Cross-browser**: Test in Chrome, Firefox, Safari, Edge
- **Responsive**: Test different screen sizes
- **Performance**: Check loading times and animations

### File Organization Rules

#### HTML Files
- Use semantic HTML5 elements
- Include proper ARIA attributes
- Keep templates minimal and focused
- Use placeholders for dynamic content

#### CSS Files
- Follow BEM naming convention
- Use relative units (rem, em, %)
- Mobile-first responsive design
- Organize properties logically

#### JavaScript Files
- Use ES6+ features
- Follow functional programming patterns
- Include comprehensive error handling
- Add detailed comments

### Code Style Guidelines

#### JavaScript
```javascript
// Use const/let, avoid var
const elementId = 'my-element';
let isActive = false;

// Use arrow functions for short functions
const multiply = (a, b) => a * b;

// Use async/await for promises
const loadData = async () => {
    try {
        const response = await fetch(url);
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
    }
};

// Use template literals
const message = `Hello, ${name}!`;
```

#### CSS
```css
/* Use kebab-case for classes */
.project-card { }

/* Group related properties */
.component {
    /* Display & positioning */
    display: flex;
    position: relative;
    
    /* Box model */
    width: 100%;
    padding: 1rem;
    margin: 0.5rem;
    
    /* Typography */
    font-size: 1rem;
    font-weight: 500;
    
    /* Visual */
    background: white;
    border: 1px solid #ddd;
    
    /* Animation */
    transition: all 0.3s ease;
}
```

---

## Deployment

### Static Hosting

The application can be deployed to any static hosting service:

#### GitHub Pages
1. Push code to GitHub repository
2. Enable GitHub Pages in repository settings
3. Select source branch (usually `main`)
4. Access via `https://username.github.io/repository-name`

#### Netlify
1. Connect GitHub repository to Netlify
2. Set build command: (none needed)
3. Set publish directory: `/` (root)
4. Deploy automatically on git push

#### Vercel
1. Import GitHub repository to Vercel
2. No build configuration needed
3. Automatic deployments on git push

#### Traditional Web Hosting
1. Upload all files via FTP/SFTP
2. Ensure `index.html` is in root directory
3. Configure server for SPA routing (optional)

### Server Configuration (Optional)

For clean URLs without `#` in production:

#### Apache (.htaccess)
```apache
RewriteEngine On
RewriteRule ^(?!.*\.).*$ /index.html [L]
```

#### Nginx
```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

#### Node.js/Express
```javascript
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});
```

### Performance Optimization

#### 1. File Optimization
- Minify CSS and JavaScript for production
- Optimize images (WebP format when possible)
- Use proper image sizes for different screen resolutions

#### 2. Caching Strategy
```html
<!-- Add cache headers for static assets -->
<link rel="stylesheet" href="css/styles.css?v=1.0.0">
<script src="js/app.js?v=1.0.0"></script>
```

#### 3. Loading Optimization
- Defer non-critical JavaScript
- Preload critical resources
- Use resource hints

```html
<link rel="preload" href="css/styles.css" as="style">
<link rel="dns-prefetch" href="//fonts.googleapis.com">
```

---

## API Reference

### Core Classes

#### App Class
```javascript
class App {
    constructor()                    // Initialize application
    init()                          // Set up DOM ready detection
    async start()                   // Main startup sequence
    async initializeComponents()    // Load UI components
    setupErrorHandling()            // Global error handling
    setupStateListeners()          // Reactive state setup
    showErrorMessage(message)       // Display user error
    handleFatalError(error)         // Handle critical errors
    static getInstance()            // Get singleton instance
}
```

#### Router Object
```javascript
Router = {
    routes: {},                     // Static route definitions
    dynamicRoutes: [],             // Dynamic route patterns
    init()                         // Initialize routing system
    navigate(route)                // Navigate to route
    handleRoute()                  // Handle current route
    checkDynamicRoutes(path)       // Match dynamic patterns
    loadPage(page, subPage)        // Load static page
    loadDynamicPage(handler, params) // Load dynamic page
    updateNavigation(path)         // Update nav active state
    handle404()                    // Handle not found
    getCurrentRoute()              // Get current route info
}
```

#### State Object
```javascript
State = {
    current: {},                   // Current state object
    listeners: [],                 // Change listener functions
    get(key)                      // Get state value
    set(key, value)               // Set state value
    update(newState)              // Update multiple values
    subscribe(callback)           // Add change listener
    notifyListeners(key, new, old) // Notify all listeners
    reset()                       // Reset to defaults
    save()                        // Save to localStorage
    load()                        // Load from localStorage
}
```

#### DOM Object
#### ValidationUtils Object
```javascript
ValidationUtils = {
  probeTestJsonForFileName(fileName)  // { exists: boolean, expected: string, url: string }
}
```

```javascript
DOM = {
    get(id)                       // Get element by ID
    select(selector)              // Query single element
    selectAll(selector)           // Query all elements
    create(tag, attrs, content)   // Create new element
    setContent(element, content)  // Set element content
    addClass(element, className)  // Add CSS class
    removeClass(element, className) // Remove CSS class
    toggleClass(element, className) // Toggle CSS class
    on(element, event, handler)   // Add event listener
    off(element, event, handler)  // Remove event listener
    loadHTML(url)                 // Load HTML file
    animate(element, className)   // Add animation
}
```

### Component Interface

All components should implement this interface:

```javascript
const ComponentName = {
    render: async (data) => {
        // Return HTML string
    },
    
    init: async (container) => {
        // Initialize component
    },
    
    bindEvents: () => {
        // Set up event listeners
    },
    
    destroy: () => {
        // Clean up (optional)
    }
}
```

### Page Interface

All pages should implement this interface:

```javascript
const pagePage = {
    render: async (params) => {
        // Return HTML string or {content, title}
    },
    
    init: (params) => {
        // Initialize page functionality
    },
    
    bindEvents: () => {
        // Set up page-specific events
    },
    
    cleanup: () => {
        // Clean up before navigation (optional)
    }
}
```

---

## Best Practices

### Code Organization

#### 1. Separation of Concerns
- **HTML**: Structure and content only
- **CSS**: Presentation and styling only
- **JavaScript**: Behavior and interaction only

#### 2. Component Isolation
- Each component manages its own state
- Components communicate through events or state
- No direct DOM manipulation between components

#### 3. Consistent Naming
- Use descriptive, meaningful names
- Follow established conventions
- Be consistent across the codebase

### Performance

#### 1. Lazy Loading
```javascript
// Load components only when needed
const loadComponent = async (name) => {
    if (!window[name]) {
        await import(`./components/${name}.js`);
    }
    return window[name];
};
```

#### 2. Event Delegation
```javascript
// Use event delegation for dynamic content
document.addEventListener('click', (e) => {
    if (e.target.matches('.dynamic-button')) {
        handleButtonClick(e);
    }
});
```

#### 3. Debouncing
```javascript
// Debounce expensive operations
const debounce = (func, wait) => {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};
```

### Accessibility

#### 1. Semantic HTML
```html
<nav role="navigation">
    <ul>
        <li><a href="#section1">Section 1</a></li>
    </ul>
</nav>
```

#### 2. ARIA Attributes
```html
<button aria-expanded="false" aria-controls="menu">
    Menu
</button>
<div id="menu" aria-hidden="true">
    <!-- Menu content -->
</div>
```

#### 3. Keyboard Navigation
```javascript
// Support keyboard navigation
element.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleActivation();
    }
});
```

### Security

#### 1. Input Sanitization
```javascript
// Sanitize user input
const sanitizeHTML = (str) => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
};
```

#### 2. Safe DOM Manipulation
```javascript
// Use textContent for user data
element.textContent = userInput; // Safe
// element.innerHTML = userInput; // Potentially dangerous
```

---

## Troubleshooting

### Common Issues

#### 1. "Cannot GET /route" Error
**Problem**: Direct navigation to routes fails
**Solution**: 
- Use hash-based routing (default)
- Or configure server for SPA routing

#### 2. Components Not Loading
**Problem**: Components don't appear or function
**Solution**:
- Check browser console for errors
- Verify script loading order in `index.html`
- Ensure async/await usage is correct

#### 3. Styles Not Applied
**Problem**: CSS styles not appearing
**Solution**:
- Check CSS file paths in `index.html`
- Verify CSS selector specificity
- Check for CSS syntax errors

#### 4. Navigation Not Working
**Problem**: Links don't navigate properly
**Solution**:
- Ensure `data-route` attributes are set
- Check router initialization
- Verify route definitions

#### 5. Dynamic Content Not Rendering
**Problem**: Dynamic pages show errors or don't load
**Solution**:
- Check data structure matches template placeholders
- Verify async function usage
- Check browser network tab for file loading errors

### Debugging Tools

#### 1. Browser Developer Tools
- **Console**: Check for JavaScript errors
- **Network**: Monitor file loading
- **Elements**: Inspect DOM structure
- **Sources**: Debug JavaScript code

#### 2. Application Debugging
```javascript
// Enable debug mode
window.DEBUG = true;

// Add debug logging
const debug = (message, data) => {
    if (window.DEBUG) {
        console.log(`[DEBUG] ${message}`, data);
    }
};
```

#### 3. State Inspection
```javascript
// Inspect current state
console.log('Current State:', State.get());

// Watch state changes
State.subscribe((key, newVal, oldVal) => {
    console.log(`State change: ${key}`, {old: oldVal, new: newVal});
});
```

### Performance Debugging

#### 1. Loading Performance
```javascript
// Measure loading times
console.time('Component Load');
await ComponentName.init();
console.timeEnd('Component Load');
```

#### 2. Memory Usage
```javascript
// Monitor memory usage
const measureMemory = () => {
    if (performance.memory) {
        console.log('Memory:', {
            used: Math.round(performance.memory.usedJSHeapSize / 1048576) + 'MB',
            total: Math.round(performance.memory.totalJSHeapSize / 1048576) + 'MB'
        });
    }
};
```

---

## Conclusion

This documentation provides a comprehensive guide to understanding, using, and extending the Multi-Page Web App Template. The template is designed to be:

- **Educational**: Learn modern web development patterns
- **Practical**: Use as a foundation for real projects
- **Extensible**: Easy to modify and enhance
- **Production-Ready**: Suitable for deployment

For additional support or questions, refer to the code comments throughout the application or create an issue in the project repository.

---

**Version**: 1.0.0  
**Last Updated**: 2024  
**Maintainer**: Web App Template Team