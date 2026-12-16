(function () {
  const nav = document.querySelector('.mobile-nav');
  const toggle = nav.querySelector('.mobile-menu-toggle');
  const links = document.getElementById(toggle.getAttribute('aria-controls'));
  const viewport = window.matchMedia('(max-width: 900px)');

  function isOpen() {
    return toggle.getAttribute('aria-expanded') === 'true';
  }

  function updateLabel() {
    const labels = document.documentElement.lang === 'zh'
      ? ['展开菜单', '收起菜单']
      : ['Open menu', 'Close menu'];
    toggle.setAttribute('aria-label', isOpen() ? labels[1] : labels[0]);
  }

  function setOpen(open) {
    links.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    updateLabel();
  }

  toggle.addEventListener('click', function () {
    const open = !isOpen();
    setOpen(open);
    if (open) links.querySelector('a').focus();
  });

  document.addEventListener('click', function (event) {
    if (isOpen() && (!nav.contains(event.target) || links.contains(event.target.closest('a')))) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || !isOpen()) return;
    setOpen(false);
    toggle.focus();
  });

  viewport.addEventListener('change', function () {
    setOpen(false);
  });

  new MutationObserver(updateLabel).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang']
  });

  updateLabel();
  nav.classList.add('is-ready');
})();
