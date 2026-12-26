// Switches the app between theme CSS modules.
//
// To add a theme: create src/themes/<name>.module.css with the same class names
// as classic.module.css, then add it to the list below. Settings picks it up.
import classic from './classic.module.css';
import neumorphism from './neumorphism.module.css';

const STORAGE_KEY = 'mytube_theme';

export const themes = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'The original look: flat colors and hard shadows.',
    styles: classic,
  },
  {
    id: 'neumorphism',
    name: 'Neumorphism',
    description: 'Soft grey surfaces, rounded shapes and a pink accent.',
    styles: neumorphism,
  },
];

// Unknown ids fall back to the first theme
export function getTheme(id) {
  return themes.find((theme) => theme.id === id) || themes[0];
}

export function getStoredThemeId() {
  try {
    return getTheme(localStorage.getItem(STORAGE_KEY)).id;
  } catch {
    return themes[0].id;
  }
}

export function storeThemeId(id) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // The theme still applies for this session
  }
}

// Puts the theme's variables, background and font on <html>.
// Components get the rest of the theme's classes from AppContext.
export function applyTheme(id) {
  const root = document.documentElement;
  themes.forEach((theme) => root.classList.remove(theme.styles.root));
  root.classList.add(getTheme(id).styles.root);
}
