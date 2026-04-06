/**
 * Theme management: light/dark/auto.
 */
const THEMES = ['auto', 'light', 'dark'];
const THEME_ICONS = { auto: '🌗', light: '☀️', dark: '🌙' };

let currentTheme = localStorage.getItem('sallyTheme') || 'auto';

export const applyTheme = (theme) => {
  if (theme === 'auto') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', theme);
  }
  
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) {
    themeToggle.textContent = THEME_ICONS[theme];
    themeToggle.setAttribute('aria-label', `Theme: ${theme}`);
    themeToggle.setAttribute('title', `Theme: ${theme.charAt(0).toUpperCase() + theme.slice(1)}`);
  }
  
  const darkMeta = document.querySelector('meta[name="theme-color"][media="(prefers-color-scheme: dark)"]');
  const lightMeta = document.querySelector('meta[name="theme-color"][media="(prefers-color-scheme: light)"]');
  
  if (theme === 'dark') {
    if (darkMeta) darkMeta.removeAttribute('media');
    if (lightMeta) lightMeta.setAttribute('media', 'not all');
  } else if (theme === 'light') {
    if (lightMeta) lightMeta.removeAttribute('media');
    if (darkMeta) darkMeta.setAttribute('media', 'not all');
  } else {
    if (darkMeta) darkMeta.setAttribute('media', '(prefers-color-scheme: dark)');
    if (lightMeta) lightMeta.setAttribute('media', '(prefers-color-scheme: light)');
  }
};

/**
 * Toggles the theme to the next available one.
 * @returns {string} The new theme string.
 */
export const toggleTheme = () => {
  let idx = THEMES.indexOf(currentTheme);
  idx = (idx + 1) % THEMES.length;
  currentTheme = THEMES[idx];
  localStorage.setItem('sallyTheme', currentTheme);
  applyTheme(currentTheme);
  return currentTheme;
};

// Auto-init on import
applyTheme(currentTheme);
