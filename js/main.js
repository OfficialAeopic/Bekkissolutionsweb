/* =========================================================
   Bekki's Solutions and Things LLC
   Aeopic Prospect Mockup, main.js
   ========================================================= */

(function () {
  'use strict';

  /* ---------------------------------------------------------
     NAV: auto-hide on scroll down, show on scroll up
     ---------------------------------------------------------*/
  const nav = document.querySelector('.site-nav');
  let lastY = 0;
  let ticking = false;

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(() => {
        const currentY = window.scrollY;

        if (currentY > 80) {
          nav.classList.add('nav-scrolled');
        } else {
          nav.classList.remove('nav-scrolled');
        }

        if (currentY > lastY && currentY > 200) {
          nav.classList.add('nav-hidden');
        } else {
          nav.classList.remove('nav-hidden');
        }

        lastY = currentY;
        ticking = false;
      });
      ticking = true;
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------------------------------------------------------
     NAV: hamburger mobile menu
     ---------------------------------------------------------*/
  const hamburger = document.querySelector('.nav-hamburger');
  const mobileMenu = document.querySelector('.nav-mobile');

  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      const isOpen = hamburger.classList.toggle('open');
      mobileMenu.classList.toggle('open', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // Close menu when a link is clicked
    mobileMenu.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        mobileMenu.classList.remove('open');
        document.body.style.overflow = '';
      });
    });
  }

  /* ---------------------------------------------------------
     ACTIVE NAV LINK
     ---------------------------------------------------------*/
  (function setActiveLink() {
    const path = window.location.pathname;
    const links = document.querySelectorAll('.nav-links a, .nav-mobile a');
    links.forEach(link => {
      const href = link.getAttribute('href');
      if (!href) return;
      // Normalize: strip trailing slash for comparison
      const normalizedHref = href.replace(/\/$/, '');
      const normalizedPath = path.replace(/\/$/, '');
      if (normalizedPath === normalizedHref || normalizedPath.startsWith(normalizedHref + '/')) {
        link.classList.add('active');
      }
    });
  })();

  /* ---------------------------------------------------------
     SCROLL REVEAL
     ---------------------------------------------------------*/
  const revealElements = document.querySelectorAll('.reveal');

  if (revealElements.length > 0) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealElements.forEach(el => revealObserver.observe(el));
  }

  /* ---------------------------------------------------------
     SERVICES PAGE: Tab Navigation
     ---------------------------------------------------------*/
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  if (tabBtns.length > 0) {
    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-tab');

        tabBtns.forEach(b => b.classList.remove('active'));
        tabPanels.forEach(p => p.classList.remove('active'));

        btn.classList.add('active');
        const panel = document.querySelector(`[data-panel="${target}"]`);
        if (panel) {
          panel.classList.add('active');
          // Re-trigger reveals inside the newly shown panel
          panel.querySelectorAll('.reveal').forEach(el => {
            el.classList.add('visible');
          });
        }

        // Scroll so the tab nav sits just below the fixed header
        const tabNav = document.querySelector('.services-tab-nav');
        if (tabNav) {
          const offset = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72;
          const top = tabNav.getBoundingClientRect().top + window.scrollY - offset - 16;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      });
    });

    // Activate first tab by default
    if (tabBtns[0]) tabBtns[0].click();
  }

  /* ---------------------------------------------------------
     FAQ ACCORDION
     ---------------------------------------------------------*/
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    if (!question) return;

    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');

      // Close all others
      faqItems.forEach(other => other.classList.remove('open'));

      if (!isOpen) {
        item.classList.add('open');
      }
    });
  });

  /* ---------------------------------------------------------
     CONTACT FORM: simple validation + submission feedback
     ---------------------------------------------------------*/
  const contactForm = document.querySelector('#contact-form');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const submitBtn = contactForm.querySelector('.form-submit');
      const originalText = submitBtn.innerHTML;

      // Basic validation
      const required = contactForm.querySelectorAll('[required]');
      let valid = true;
      required.forEach(field => {
        if (!field.value.trim()) {
          field.style.borderColor = 'rgba(255, 80, 80, 0.8)';
          valid = false;
        } else {
          field.style.borderColor = '';
        }
      });

      if (!valid) return;

      // Simulate submission
      submitBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg> Sending...';
      submitBtn.disabled = true;

      setTimeout(() => {
        submitBtn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Message Sent!';
        submitBtn.style.background = 'var(--gold)';

        setTimeout(() => {
          submitBtn.innerHTML = originalText;
          submitBtn.disabled = false;
          submitBtn.style.background = '';
          contactForm.reset();
        }, 3000);
      }, 1200);
    });

    // Clear error style on input
    contactForm.querySelectorAll('input, select, textarea').forEach(field => {
      field.addEventListener('input', () => {
        field.style.borderColor = '';
      });
    });
  }

  /* ---------------------------------------------------------
     CALENDLY: load embed script if on consultation page
     ---------------------------------------------------------*/
  if (document.querySelector('.calendly-inline-widget')) {
    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    document.head.appendChild(script);
  }

  /* ---------------------------------------------------------
     SMOOTH SCROLL for anchor links
     ---------------------------------------------------------*/
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href').slice(1);
      if (!targetId) return;
      const target = document.getElementById(targetId);
      if (target) {
        e.preventDefault();
        const offset = parseInt(getComputedStyle(document.documentElement)
          .getPropertyValue('--nav-h')) || 72;
        const top = target.getBoundingClientRect().top + window.scrollY - offset - 16;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

})();
