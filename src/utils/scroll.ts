/**
 * Utility functions for smooth scrolling to internal page elements with navbar offset handling.
 */

const NAVBAR_OFFSET = 80; // Approximate fixed navbar height in pixels

export const scrollToElement = (target: string | HTMLElement, offset = NAVBAR_OFFSET): void => {
  let element: HTMLElement | null = null;

  if (typeof target === 'string') {
    // Strip leading '#' if present
    const id = target.startsWith('#') ? target.slice(1) : target;
    element = document.getElementById(id) || document.querySelector(target);
  } else {
    element = target;
  }

  if (!element) return;

  const elementPosition = element.getBoundingClientRect().top;
  const offsetPosition = elementPosition + window.pageYOffset - offset;

  window.scrollTo({
    top: Math.max(0, offsetPosition),
    behavior: 'smooth'
  });
};

export const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, offset = NAVBAR_OFFSET): void => {
  const href = e.currentTarget.getAttribute('href');
  if (!href) return;

  // Check if it's an internal hash link on current page (e.g., "#section" or "/current-path#section")
  if (href.startsWith('#')) {
    e.preventDefault();
    const targetId = href.slice(1);
    scrollToElement(targetId, offset);
    if (window.history.pushState) {
      window.history.pushState(null, '', href);
    }
  } else if (href.includes('#')) {
    const [path, hash] = href.split('#');
    if (window.location.pathname === path || (path === '' && window.location.pathname === '/')) {
      e.preventDefault();
      scrollToElement(hash, offset);
      if (window.history.pushState) {
        window.history.pushState(null, '', `#${hash}`);
      }
    }
  }
};
