/**
 * Project catalog and reusable DOM rendering utilities.
 *
 * Replace `liveUrl`, `repoUrl`, `image`, and placeholder case-study notes
 * once live deployments, repositories, and screenshots are ready.
 */

export const PROJECTS = Object.freeze([
  {
    id: 'syncora',
    category: 'Full-Stack Platform',
    status: 'Preview · Add Links',
    title: 'SYNCORA — AI-Powered Collaborative Work Management Platform',
    shortDescription:
      'A collaborative work management platform designed to help teams organize projects, manage tasks, coordinate workflows, and collaborate efficiently.',
    technologies: [
      'Next.js',
      'React',
      'TypeScript',
      'Tailwind CSS',
      'Supabase',
      'PostgreSQL',
    ],
    image: 'assets/images/syncora-preview.svg',
    imageAlt:
      'Conceptual wireframe preview for SYNCORA collaborative work management platform (placeholder until screenshot is added)',
    liveUrl: null,
    repoUrl: null,
    details: {
      overview:
        'SYNCORA is a collaborative work management platform designed to help teams organize projects, manage tasks, coordinate workflows, and collaborate efficiently.',
      problem:
        'Teams working across concurrent tasks often lose context across disconnected checklists and status updates. SYNCORA focuses on centralizing project organization, task tracking, and team workflow coordination in one structured application.',
      features: [
        'Project and task organization workspaces for structured team workflows',
        'Task management and workflow coordination views built with React, Next.js, and TypeScript',
        'Relational data modeling and backend services powered by Supabase and PostgreSQL',
        '[Placeholder: Add verified AI-assisted workflow features and screenshots from your SYNCORA repository]',
      ],
      challenges:
        '[Placeholder: Document specific schema design choices, authentication flows, or UI state challenges encountered during SYNCORA development.]',
      placeholderNotice:
        'Live demo URL, GitHub repository link, and real application screenshots are pending configuration in js/projects.js.',
    },
  },
  {
    id: 'atlas',
    category: 'Web Application',
    status: 'Preview · Add Links',
    title: 'ATLAS — Intelligent Travel & Experience Platform',
    shortDescription:
      'A modern travel platform focused on destination discovery, trip planning, accommodation exploration, and travel experiences.',
    technologies: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
    image: 'assets/images/atlas-preview.svg',
    imageAlt:
      'Conceptual wireframe preview for ATLAS travel and experience platform (placeholder until screenshot is added)',
    liveUrl: null,
    repoUrl: null,
    details: {
      overview:
        'ATLAS is a modern travel platform focused on destination discovery, trip planning, accommodation exploration, and travel experiences.',
      problem:
        'Planning trips often requires piecing together destination research, accommodation options, and itinerary ideas across separate sites. ATLAS brings discovery, planning, and experience browsing into a unified frontend interface.',
      features: [
        'Destination discovery and structured exploration views',
        'Trip planning and accommodation browsing workflows',
        'Responsive component UI built with Next.js, React, TypeScript, and Tailwind CSS',
        '[Placeholder: Add verified intelligent planning features and screenshots from your ATLAS repository]',
      ],
      challenges:
        '[Placeholder: Document specific routing, filtering, or responsive layout challenges solved while building ATLAS.]',
      placeholderNotice:
        'Live demo URL, GitHub repository link, and real application screenshots are pending configuration in js/projects.js.',
    },
  },
  {
    id: 'portfolio',
    category: 'Frontend Architecture',
    status: 'Active Build',
    title: 'Personal Developer Portfolio',
    shortDescription:
      'A responsive personal portfolio built using semantic HTML, modern CSS, and vanilla JavaScript.',
    technologies: ['HTML5', 'CSS3', 'JavaScript ES6+'],
    image: 'assets/images/portfolio-preview.svg',
    imageAlt:
      'Architectural preview of the Personal Developer Portfolio built with semantic HTML5, modern CSS3, and vanilla ES6+ JavaScript',
    liveUrl: '#home',
    liveLabel: 'Current Site',
    repoUrl: null,
    details: {
      overview:
        'A responsive, zero-framework personal developer portfolio built with semantic HTML5, layered CSS custom properties, and modular vanilla ES6+ JavaScript to showcase projects, skills, and internship progress.',
      problem:
        'Portfolio templates often introduce heavy dependencies, inaccessible custom overlays, or broken mobile navigation. This project prioritizes clean semantic structure, responsive layouts from 320px to 1920px, and native web platform APIs.',
      features: [
        'Light and dark theming using <meta name="color-scheme">, CSS light-dark(), system preference detection, and LocalStorage persistence',
        'Adaptive navigation header using ResizeObserver measurement, native Popover API, and scrollspy section tracking',
        'Reusable project rendering and native <dialog> case-study modal with keyboard, backdrop light-dismiss, and scroll containment',
        'Async Clipboard API email copy with accessible live-region feedback, skill tier filtering, and reduced-motion scroll reveals',
      ],
      challenges:
        'Balancing modern web platform primitives (CSS scroll-target-group, discrete top-layer dialog transitions, and closedby="any") with progressive fallbacks for cross-browser consistency and zero layout shift.',
      placeholderNotice:
        'Repository URL placeholder: add your GitHub repository URL pointing to portfolio/ inside Dethion-Full-Stack-Web-Development-Internship.',
    },
  },
]);

/**
 * Create an external or in-page action link, or an honest placeholder badge if unavailable.
 * @param {string | null} url
 * @param {string} label
 * @param {string} placeholderText
 * @param {() => void} [onInPageNavigate]
 * @returns {HTMLElement}
 */
function createLinkOrPlaceholder(url, label, placeholderText, onInPageNavigate) {
  if (!url) {
    const span = document.createElement('span');
    span.className = 'project-link-placeholder';
    span.textContent = placeholderText;
    return span;
  }

  const anchor = document.createElement('a');
  anchor.className = 'btn btn-sm btn-outline';
  anchor.href = url;
  anchor.textContent = label;

  if (url.startsWith('#')) {
    if (typeof onInPageNavigate === 'function') {
      anchor.addEventListener('click', onInPageNavigate);
    }
  } else {
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
  }

  return anchor;
}

/**
 * Build a single accessible project card DOM element.
 * @param {typeof PROJECTS[number]} project
 * @param {(project: typeof PROJECTS[number]) => void} onOpenDetails
 * @returns {HTMLElement}
 */
export function createProjectCard(project, onOpenDetails) {
  const card = document.createElement('article');
  card.className = 'project-card';
  card.dataset.projectId = project.id;

  const media = document.createElement('div');
  media.className = 'project-media';

  const img = document.createElement('img');
  img.src = project.image;
  img.alt = project.imageAlt;
  img.width = 800;
  img.height = 500;
  img.loading = 'lazy';
  img.decoding = 'async';
  media.append(img);

  const body = document.createElement('div');
  body.className = 'project-body';

  const metaTop = document.createElement('div');
  metaTop.className = 'project-meta-top';

  const category = document.createElement('span');
  category.className = 'project-category';
  category.textContent = project.category;

  const status = document.createElement('span');
  status.className = 'project-status-badge';
  status.textContent = project.status;

  metaTop.append(category, status);

  const title = document.createElement('h3');
  title.className = 'project-title';
  title.textContent = project.title;

  const desc = document.createElement('p');
  desc.className = 'project-desc';
  desc.textContent = project.shortDescription;

  const tagList = document.createElement('ul');
  tagList.className = 'project-tags';
  tagList.setAttribute('aria-label', `${project.title} technologies`);

  for (const tech of project.technologies) {
    const li = document.createElement('li');
    li.textContent = tech;
    tagList.append(li);
  }

  body.append(metaTop, title, desc, tagList);

  const footer = document.createElement('div');
  footer.className = 'project-footer';

  const linksWrap = document.createElement('div');
  linksWrap.className = 'project-links';

  const liveNode = createLinkOrPlaceholder(
    project.liveUrl,
    project.liveLabel ?? 'Live Demo',
    'Demo: Pending URL'
  );
  const repoNode = createLinkOrPlaceholder(
    project.repoUrl,
    'GitHub',
    'Repo: Pending URL'
  );
  linksWrap.append(liveNode, repoNode);

  const detailsBtn = document.createElement('button');
  detailsBtn.type = 'button';
  detailsBtn.className = 'btn btn-sm btn-primary';
  detailsBtn.textContent = 'View Details';
  detailsBtn.setAttribute('aria-label', `View details for ${project.title}`);
  detailsBtn.addEventListener('click', () => onOpenDetails(project));

  footer.append(linksWrap, detailsBtn);
  card.append(media, body, footer);

  return card;
}

/**
 * Render all project cards into the target grid container.
 * @param {HTMLElement | null} container
 * @param {readonly typeof PROJECTS[number][]} projects
 * @param {(project: typeof PROJECTS[number]) => void} onOpenDetails
 */
export function renderProjectsGrid(container, projects, onOpenDetails) {
  if (!container) return;
  const cards = projects.map((project) => createProjectCard(project, onOpenDetails));
  container.replaceChildren(...cards);
}

/**
 * Populate the project details <dialog> using safe DOM construction.
 * @param {{
 *   categoryEl: HTMLElement | null;
 *   titleEl: HTMLElement | null;
 *   bodyEl: HTMLElement | null;
 * }} targets
 * @param {typeof PROJECTS[number]} project
 * @param {() => void} closeDialog
 */
export function populateProjectModal(targets, project, closeDialog) {
  const { categoryEl, titleEl, bodyEl } = targets;
  if (!bodyEl || !titleEl || !categoryEl) return;

  categoryEl.textContent = project.category;
  titleEl.textContent = project.title;

  const nodes = [];

  const media = document.createElement('div');
  media.className = 'modal-media';
  const img = document.createElement('img');
  img.src = project.image;
  img.alt = project.imageAlt;
  img.width = 800;
  img.height = 500;
  media.append(img);
  nodes.push(media);

  const createTextSection = (heading, text) => {
    const section = document.createElement('section');
    section.className = 'modal-section';
    const h2 = document.createElement('h2');
    h2.textContent = heading;
    const p = document.createElement('p');
    p.textContent = text;
    section.append(h2, p);
    return section;
  };

  nodes.push(createTextSection('Project Overview', project.details.overview));
  nodes.push(createTextSection('Problem Being Solved', project.details.problem));

  const featuresSection = document.createElement('section');
  featuresSection.className = 'modal-section';
  const featuresHeading = document.createElement('h2');
  featuresHeading.textContent = 'Main Features';
  const featuresList = document.createElement('ul');
  featuresList.className = 'modal-feature-list';
  for (const feature of project.details.features) {
    const li = document.createElement('li');
    li.textContent = feature;
    featuresList.append(li);
  }
  featuresSection.append(featuresHeading, featuresList);
  nodes.push(featuresSection);

  const stackSection = document.createElement('section');
  stackSection.className = 'modal-section';
  const stackHeading = document.createElement('h2');
  stackHeading.textContent = 'Technology Stack';
  const stackTags = document.createElement('ul');
  stackTags.className = 'project-tags';
  for (const tech of project.technologies) {
    const li = document.createElement('li');
    li.textContent = tech;
    stackTags.append(li);
  }
  stackSection.append(stackHeading, stackTags);
  nodes.push(stackSection);

  nodes.push(
    createTextSection(
      'Challenges & Implementation Details',
      project.details.challenges
    )
  );

  if (project.details.placeholderNotice) {
    const notice = document.createElement('p');
    notice.className = 'modal-note';
    notice.textContent = project.details.placeholderNotice;
    nodes.push(notice);
  }

  const actions = document.createElement('div');
  actions.className = 'modal-actions';
  actions.append(
    createLinkOrPlaceholder(
      project.liveUrl,
      project.liveLabel ?? 'Live Demo',
      'Live Demo: Pending URL',
      closeDialog
    ),
    createLinkOrPlaceholder(
      project.repoUrl,
      'Source Repository',
      'Source Repo: Pending URL'
    )
  );
  nodes.push(actions);

  bodyEl.replaceChildren(...nodes);
}
