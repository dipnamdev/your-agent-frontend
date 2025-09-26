# Netlify Deployment Guide

This guide will help you deploy your React chatbot application to Netlify.

## Prerequisites

- GitHub repository with your code
- Netlify account (free tier available)

## Deployment Steps

### 1. Prepare Your Repository

Make sure your repository contains all the necessary files:
- `package.json` with correct dependencies
- `netlify.toml` configuration file
- `public/_redirects` for SPA routing
- `.gitignore` to exclude unnecessary files

### 2. Deploy to Netlify

#### Option A: Connect via GitHub (Recommended)

1. Go to [Netlify](https://netlify.com) and sign in
2. Click "New site from Git"
3. Choose "GitHub" as your Git provider
4. Select your repository
5. Configure build settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Node version**: 20 (or higher)
6. Click "Deploy site"

#### Option B: Manual Deploy

1. Run `npm run build` locally
2. Go to Netlify dashboard
3. Drag and drop the `dist` folder to the deploy area

### 3. Environment Variables (if needed)

If your app uses environment variables:
1. Go to Site settings → Environment variables
2. Add your variables (e.g., API keys, URLs)

### 4. Custom Domain (Optional)

1. Go to Site settings → Domain management
2. Add your custom domain
3. Follow DNS configuration instructions

## Build Configuration

The project includes these configuration files:

### netlify.toml
```toml
[build]
  publish = "dist"
  command = "npm run build"

[build.environment]
  NODE_VERSION = "20"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

### public/_redirects
```
/*    /index.html   200
```

## Troubleshooting

### Common Issues:

1. **Build fails with Node.js version error**
   - Solution: Netlify will use Node.js 20+ as specified in netlify.toml

2. **404 errors on page refresh**
   - Solution: The _redirects file handles SPA routing

3. **CSS not loading**
   - Solution: Tailwind CSS is properly configured in tailwind.config.js

4. **API calls failing**
   - Check if your API endpoints are accessible from the deployed domain
   - Consider CORS settings on your backend

### Build Commands

- **Development**: `npm run dev`
- **Build**: `npm run build`
- **Preview**: `npm run preview`

## Project Structure

```
├── public/
│   ├── _redirects          # SPA routing support
│   └── vite.svg
├── src/
│   ├── App.jsx             # Main application
│   ├── App.css             # Styles
│   ├── main.jsx            # Entry point
│   └── index.css           # Global styles
├── netlify.toml            # Netlify configuration
├── package.json            # Dependencies and scripts
├── tailwind.config.js      # Tailwind CSS configuration
└── vite.config.js          # Vite configuration
```

## Support

If you encounter issues:
1. Check Netlify build logs
2. Verify all dependencies are in package.json
3. Ensure build command works locally
4. Check for any console errors in the deployed site
