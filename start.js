/* runs before the page paints. If the main script never arrives, everything goes back to plain and visible */
(d => {
  const c = d.documentElement.classList; c.add('js');
  if (window.WebGL2RenderingContext && !matchMedia('(prefers-reduced-motion: reduce)').matches) c.add('gl');
  addEventListener('error', e => { if (e.target && e.target.tagName === 'SCRIPT') c.remove('js', 'gl'); }, true);
})(document);
