/* runs before the page paints. If one of our own scripts never arrives, everything goes back to plain and visible.
   Only ours: Instagram and Facebook add a script of their own, and that one is blocked */
(d => {
  const c = d.documentElement.classList; c.add('js');
  if (window.WebGL2RenderingContext && !matchMedia('(prefers-reduced-motion: reduce)').matches) c.add('gl');
  addEventListener('error', e => { const t = e.target; if (t && t.tagName === 'SCRIPT' && /\/(yarn|colours|main)\.js(\?|$)/.test(t.src)) c.remove('js', 'gl'); }, true);
})(document);
