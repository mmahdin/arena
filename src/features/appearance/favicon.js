export function followBrowserFavicon() {
  const icon = document.head.querySelector('link[rel="icon"][data-dark-favicon]');
  if (!icon) return;

  const lightIcon = icon.getAttribute('href');
  const darkScheme = window.matchMedia('(prefers-color-scheme: dark)');
  const update = ({ matches }) => {
    const href = matches ? icon.dataset.darkFavicon : lightIcon;
    if (icon.getAttribute('href') !== href) icon.setAttribute('href', href);
  };

  update(darkScheme);
  darkScheme.addEventListener('change', update);
}
