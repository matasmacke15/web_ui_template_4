# Quick Start Guide

## 🚀 Get Up and Running in 5 Minutes

### 1. Download & Setup
```bash
# Option A: Clone if using Git
git clone <repository-url> my-web-app
cd my-web-app

# Option B: Download and extract ZIP
# Extract files to your project folder
```

### 2. Start Local Server
```bash
# Python (most common)
python -m http.server 8000

# Node.js
npx http-server

# PHP
php -S localhost:8000
```

### 3. Open in Browser
Navigate to: `http://localhost:8000`

---

## ✨ What You Get Out of the Box

- **🏠 Home Page** - Project showcase with dynamic cards
- **📄 About Page** - Company/project information
- **🛠️ Services Page** - Service offerings with sub-pages
- **🔗 Dynamic Project Pages** - Individual project detail pages
- **📱 Responsive Design** - Works on all devices
- **🎨 Modern Styling** - Clean, professional appearance

---

## 🛠️ Quick Customization

### Change Site Title & Branding
**File:** `components/html/header.html`
```html
<a href="/" data-route="/" class="logo">
    YourBrand  <!-- Change this -->
</a>
```

### Add Your Projects
**File:** `js/pages/home.js`
```javascript
projectData: [
    {
        id: 'your-project',           // URL-friendly ID
        title: 'Your Project Name',   // Display title
        description: 'Brief description of your project',
        category: 'Web Development',  // Project category
        image: '🚀',                 // Icon/emoji
        technologies: ['React', 'Node.js'], // Tech stack
        status: 'Completed',         // Project status
        details: {
            overview: 'Detailed project description...',
            features: ['Feature 1', 'Feature 2'],
            challenges: 'Technical challenges you solved',
            solution: 'How you solved them'
        }
    }
    // Add more projects...
]
```

### Update Contact Information
**File:** `components/html/footer.html`
```html
<p>Email: your@email.com<br>
Phone: (555) 123-4567<br>
Address: Your Address</p>
```

### Customize Colors
**File:** `css/styles.css`
```css
:root {
    --primary-color: #your-color;
    --secondary-color: #your-secondary;
}
```

---

## 📁 Project Structure Overview

```
your-project/
├── index.html              # Main page (loads everything)
├── css/styles.css         # Global styles
├── components/            # Reusable UI pieces
├── pages/                 # Page content
└── js/                    # Application logic
```

---

## 🔧 Common Customizations

### Add a New Page
1. **Create HTML**: `pages/new-page.html`
2. **Create JavaScript**: `js/pages/new-page.js`
3. **Add Route**: In `js/router.js`:
   ```javascript
   routes: {
       '/new-page': { page: 'newpage', title: 'New Page' }
   }
   ```
4. **Include Script**: In `index.html`:
   ```html
   <script src="js/pages/new-page.js"></script>
   ```
5. **Add Navigation**: In `components/html/navigation.html`

### Change Navigation Menu
**File:** `components/html/navigation.html`
```html
<li class="nav-item">
    <a href="/your-page" data-route="/your-page" class="nav-link">Your Page</a>
</li>
```

### Add New Component
1. **HTML**: `components/html/component.html`
2. **CSS**: `components/css/component.css`
3. **JavaScript**: `components/js/component.js`
4. **Include**: Add to `index.html`

---

## 🌐 Deployment Options

### GitHub Pages (Free)
1. Push code to GitHub repository
2. Go to Settings → Pages
3. Select source branch
4. Your site: `https://username.github.io/repo-name`

### Netlify (Free)
1. Connect GitHub repo to Netlify
2. Deploy automatically on git push
3. Custom domain support

### Traditional Hosting
1. Upload all files via FTP
2. Ensure `index.html` is in root
3. Works on any web server

---

## 🆘 Need Help?

### Common Issues
- **"Cannot GET /route"**: Use hash-based routing (default setup)
- **Styles not loading**: Check file paths in `index.html`
- **JavaScript errors**: Check browser console for details

### Resources
- **Full Documentation**: See `DOCUMENTATION.md`
- **Browser Tools**: Use F12 developer tools for debugging
- **Code Comments**: Detailed explanations throughout the code

---

## 🎯 Next Steps

1. **Customize content** with your own projects and information
2. **Modify styling** to match your brand
3. **Add new features** using the existing patterns
4. **Deploy** to your hosting platform of choice

**Happy coding!** 🚀