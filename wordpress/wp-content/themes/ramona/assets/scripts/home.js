/* Ramona homepage — vanilla JS, no dependencies. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Sticky header: add a hairline once the page has scrolled. */
  var header = doc.getElementById('rh-header');
  if (header) {
    var ticking = false;
    var update = function () {
      header.classList.toggle('is-stuck', window.scrollY > 8);
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  /* Mobile menu (the desktop nav itself becomes the sheet). */
  var burger = doc.querySelector('.rh-burger');
  var panel = doc.getElementById('rh-panel');
  if (burger && panel) {
    var mq = window.matchMedia('(max-width: 960px)');
    var background = doc.querySelectorAll('.rh-main, .rh-footer');
    var setOpen = function (open) {
      root.classList.toggle('rh-menu-open', open);
      background.forEach(function (el) { el.inert = open; });
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'بستن منو' : 'باز کردن منو');
    };
    // While closed on small screens the panel is visibility:hidden, so it is not focusable.
    burger.addEventListener('click', function () {
      setOpen(!root.classList.contains('rh-menu-open'));
    });
    doc.addEventListener('keydown', function (event) {
      if (event.key === 'Tab' && root.classList.contains('rh-menu-open')) {
        var focusable = Array.prototype.filter.call(
          header.querySelectorAll('a[href], button, input, [tabindex="0"]'),
          function (el) { return el.getClientRects().length && window.getComputedStyle(el).visibility !== 'hidden'; }
        );
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (event.shiftKey && doc.activeElement === first) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && doc.activeElement === last) {
          event.preventDefault(); first.focus();
        }
      }
      if (event.key === 'Escape' && root.classList.contains('rh-menu-open')) {
        setOpen(false);
        burger.focus();
      }
    });
    panel.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) {
        setOpen(false);
      }
    });
    var onChange = function () { if (!mq.matches) { setOpen(false); } };
    if (mq.addEventListener) { mq.addEventListener('change', onChange); } else { mq.addListener(onChange); }
  }

  /* Count-up for achievement numbers (Persian digits, runs once). */
  var fa = new Intl.NumberFormat('fa-IR', { useGrouping: false });
  var countUp = function (el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    if (!target || reduceMotion) { return; }
    var duration = 1400;
    var start = null;
    var step = function (now) {
      if (start === null) { start = now; }
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = fa.format(Math.round(target * eased));
      if (progress < 1) { window.requestAnimationFrame(step); }
    };
    el.textContent = fa.format(0);
    window.requestAnimationFrame(step);
  };

  /* Scroll reveal. */
  root.classList.add('rh-js');
  var items = doc.querySelectorAll('[data-reveal]');

  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-in'); });
    return;
  }

  var revealObserver = new IntersectionObserver(function (entries, observer) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) { return; }
      entry.target.classList.add('is-in');
      var counter = entry.target.querySelector('[data-count]');
      if (counter) { countUp(counter); }
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

  items.forEach(function (el) { revealObserver.observe(el); });
})();
