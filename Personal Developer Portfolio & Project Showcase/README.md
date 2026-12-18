# Personal Developer Portfolio & Project Showcase

A responsive, accessible, zero-framework personal developer portfolio built for **Task 1** of the **Dethion Full Stack Web Development Internship**. Designed with semantic HTML5, modern layered CSS3, and modular ES6+ vanilla JavaScript, and structured for independent static deployment on Vercel from the `portfolio/` directory.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Objectives](#objectives)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Folder Structure](#project-folder-structure)
- [Screenshots](#screenshots)
- [Local Installation & Running Locally](#local-installation--running-locally)
- [Vercel Deployment Instructions](#vercel-deployment-instructions)
- [GitHub Repository Information](#github-repository-information)
- [Customization Instructions](#customization-instructions)
- [Known Limitations](#known-limitations)
- [Author & Contact Information](#author--contact-information)

---

## Project Overview

This portfolio presents Ibrahim's background as an Information Technology engineering student (ISL Engineering College, Osmania University) and Full Stack Web Development Intern at Dethion. Rather than relying on heavy frontend frameworks or prebuilt templates, the site uses native web platform standards—CSS custom properties, `light-dark()`, CSS Grid & Flexbox, native `<dialog>`, the Popover API, Intersection Observer, `ResizeObserver`, and the Async Clipboard API—with progressive fallbacks for cross-browser compatibility.

---

## Objectives

- Build a polished, recruiter-ready personal developer portfolio using pure HTML5, CSS3, and ES6+ JavaScript.
- Separate project data and card/modal DOM rendering (`js/projects.js`) from application behavior (`js/script.js`).
- Maintain strict honesty regarding skills, experience, resume status, and external project links using clearly documented placeholders where assets or URLs are pending.
- Ensure consistent usability across light and dark themes, keyboard navigation, screen readers, and screen widths from `320px` to `1920px`.

---

## Features

- **Adaptive Theme System**: Supports Light, Dark, and System Default color schemes using `<meta name="color-scheme">`, CSS `light-dark()`, `prefers-color-scheme`, FOUC prevention in `<head>`, `localStorage` persistence, and cross-tab synchronization.
- **Responsive Navigation Header**: Sticky header that measures fit dynamically via `ResizeObserver` and switches seamlessly between an inline desktop bar and a native `popover="auto"` mobile menu supporting outside-click dismissal, `Escape`, and automatic close on link selection.
- **Scrollspy Active Indicator**: Uses modern CSS `scroll-target-group: auto` / `:target-current` with an `IntersectionObserver` fallback to track the active section and synchronize `aria-current`.
- **Interactive Skills Filtering**: Organizes skills into *Frontend*, *Styling*, *Development Tools*, and *Backend & Database*, separating **Confident** core technologies from **Developing** skills without invented percentage bars.
- **Reusable Project Showcase & Native Modal**: Dynamically renders cards for **SYNCORA**, **ATLAS**, and **Personal Developer Portfolio** from `js/projects.js`, paired with an accessible `<dialog>` modal featuring backdrop light-dismiss, `Escape` handling, scroll containment (`overscroll-behavior: contain`), and reduced-motion-aware transitions.
- **Experience & Education Timeline**: Clean timeline layout with configurable internship and degree date tags.
- **Smart Resume Download**: Checks for `assets/resume/Ibrahim-Resume.pdf` when served over HTTP/HTTPS and displays clear live-region guidance until the PDF is added.
- **Direct Contact & Clipboard Copy**: Includes `mailto:` action, external profile links (`rel="noopener noreferrer"`), and one-click email copy via the Async Clipboard API with accessible visual + live-region confirmation.
- **Accessibility & Motion Support**: Semantic landmarks, skip-to-content link, sequential heading hierarchy, visible `:focus-visible` indicators, `forced-colors` support, and `prefers-reduced-motion` handling.

---

## Technology Stack

- **Markup**: Semantic HTML5
- **Styling**: CSS3 (`@layer`, CSS Custom Properties, `light-dark()`, Flexbox, Grid, `clamp()`, Container/Media queries)
- **Scripting**: Vanilla JavaScript (ES6+ Modules)
- **Web APIs**: Native `<dialog>`, Popover API, `IntersectionObserver`, `ResizeObserver`, Async Clipboard API, `LocalStorage`, `matchMedia`
- **Typography**: Google Fonts (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`)
- **Icons & Visuals**: Inline SVGs and custom SVG preview illustrations
- **Deployment**: Vercel (Static Hosting)

---

## Project Folder Structure

```text
portfolio/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── script.js
│   └── projects.js
├── assets/
│   ├── images/
│   │   ├── atlas-preview.svg
│   │   ├── portfolio-preview.svg
│   │   └── syncora-preview.svg
│   ├── icons/
│   │   └── favicon.svg
│   └── resume/
│       └── README.txt
├── README.md
└── .gitignore
```

---

## Screenshots

Conceptual vector previews are currently included in `assets/images/` for **SYNCORA**, **ATLAS**, and **Personal Developer Portfolio**.

### Adding Real Project & Portfolio Screenshots

1. Capture clean screenshots (`16:10` aspect ratio recommended, e.g., `1280×800` or `800×500`, compressed `.webp` or `.png`).
2. Save them inside `portfolio/assets/images/` (for example: `syncora-screen.webp`, `atlas-screen.webp`, `portfolio-desktop.webp`).
3. Update the `image` and `imageAlt` properties for each project entry in `portfolio/js/projects.js`.
4. To display screenshots directly in this README, add them under `assets/images/` and link them here:

```markdown
![SYNCORA Project Screenshot](assets/images/syncora-screen.webp)
![ATLAS Project Screenshot](assets/images/atlas-screen.webp)
```

---

## Local Installation & Running Locally

Because the site uses native ES6+ modules (`<script type="module">`), the Async Clipboard API, and `HEAD` checks for the resume PDF, serve the `portfolio/` directory over a local HTTP server rather than opening `index.html` directly via `file://`.

### Option 1: Node.js (`serve`)

```bash
cd portfolio
npx serve .
```

### Option 2: VS Code Live Server

1. Open the repository folder in VS Code (or Antigravity IDE).
2. Right-click `portfolio/index.html` and select **Open with Live Server**.

### Option 3: Python (if installed)

```bash
cd portfolio
python -m http.server 4173
```

Then visit `http://localhost:4173` (or the printed port) in your browser.

---

## Vercel Deployment Instructions

This project is designed to deploy directly as a static site from the `portfolio/` folder inside the parent repository without any build step or custom `vercel.json`.

1. Push the repository to GitHub (`Dethion-Full-Stack-Web-Development-Internship`).
2. Log in to [Vercel](https://vercel.com/) and click **Add New… → Project**.
3. Import the `Dethion-Full-Stack-Web-Development-Internship` repository.
4. Configure the **Project Settings** exactly as follows:
   - **Framework Preset**: `Other`
   - **Root Directory**: `portfolio`
   - **Build Command**: *(Leave empty / None)*
   - **Output Directory**: `.`
   - **Install Command**: *(Leave empty / None)*
5. Click **Deploy**. Vercel will serve `portfolio/index.html` directly over HTTPS.

> **Verification Note**: Every asset in `index.html`, `css/style.css`, and `js/projects.js` uses relative paths rooted at `portfolio/` (e.g., `css/style.css`, `js/script.js`, `assets/images/...`), so setting Root Directory to `portfolio` and Output Directory to `.` works out of the box with zero build step.

---

## GitHub Repository Information

- **Parent Repository**: `Dethion-Full-Stack-Web-Development-Internship`
- **Task Subfolder**: `portfolio/`
- **Version Control Rule**: Version control is managed from the parent repository root (`Dethion-Full-Stack-Web-Development-Internship`). Do not initialize a separate `.git` directory inside `portfolio/`.

---

## Customization Instructions

1. **Email & Social Links (`index.html`)**:
   - Replace placeholder `ibrahim@example.com` (both inside `#contact-email` and `mailto:ibrahim@example.com`) with your real email address.
   - Replace `https://github.com/your-username` and `https://www.linkedin.com/in/your-profile` (and their visible text in `#contact`) with your actual profile URLs.
2. **Project Links, Screenshots & Case Studies (`js/projects.js`)**:
   - Update `liveUrl`, `repoUrl`, `image`, `imageAlt`, `status`, and the placeholder items in `details` (`features`, `challenges`, `placeholderNotice`) for **SYNCORA**, **ATLAS**, and **Personal Developer Portfolio**.
3. **Experience & Education Dates (`index.html`)**:
   - Update the `.timeline-date` elements in the `#experience` section (`Current · Configurable dates` and `Ongoing · Configurable dates`) with your actual start/end dates.
4. **Resume PDF (`assets/resume/`)**:
   - Place your real resume PDF at `portfolio/assets/resume/Ibrahim-Resume.pdf`. No code changes are required—all download buttons detect it automatically over HTTP/HTTPS.

---

## Known Limitations

- **Static Frontend Only**: There is no backend server or database; contact relies on `mailto:` and clipboard copy rather than a backend submission form.
- **Placeholder Project Assets & Links**: **SYNCORA** and **ATLAS** currently use conceptual SVG wireframe previews and pending URL indicators until real screenshots, repository links, and live deployment URLs are added.
- **Placeholder Profile & Resume Details**: Email, GitHub/LinkedIn profile URLs, timeline dates, and `assets/resume/Ibrahim-Resume.pdf` use documented placeholders to avoid fabricating personal credentials.
- **Secure Context Requirement**: `navigator.clipboard.writeText` and ES module imports require `http://localhost` or `https://` (clicking Resume check or opening via `file://` has browser security limitations).

---

## Author & Contact Information

- **Name**: Ibrahim
- **Role**: Frontend & Full Stack Developer · Full Stack Web Development Intern at Dethion
- **Education**: B.Tech in Information Technology — ISL Engineering College, Osmania University
- **Location**: Hyderabad, India
- **Email**: `ibrahim@example.com` *(replace with real email in `index.html`)*
- **GitHub / LinkedIn**: Configured via links in `#contact` and `#home`
