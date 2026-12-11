/**
 * 全站 UI：導覽、搜尋、reveal、hero 影片（Softable v3）
 */
(function () {
  function hideLoading() {
    var loading = document.getElementById('loading');
    if (loading) {
      loading.classList.add('hidden');
      loading.style.display = 'none';
    }
  }

  function initLoading() {
    hideLoading();
  }

  /** Dual-layer crossfade so hero feels like a continuous live feed, not a short loop cut. */
  function initHeroVideo() {
    var stack = document.querySelector('.hero-video-stack');
    var videos = stack
      ? stack.querySelectorAll('[data-hero-video]')
      : document.querySelectorAll('.hero-video');
    if (!videos.length) return;

    var reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      videos.forEach(function (video) {
        try {
          video.pause();
        } catch (e) {
          /* ignore */
        }
        video.style.display = 'none';
      });
      return;
    }

    var RATE = 0.72;
    var FADE_LEAD = 1.45;
    var active = 0;

    function safePlay(video) {
      var play = video.play();
      if (play && typeof play.catch === 'function') {
        play.catch(function () {
          /* autoplay blocked — poster remains */
        });
      }
    }

    function armCrossfade(video, index) {
      video.addEventListener('timeupdate', function onTick() {
        if (index !== active) return;
        if (!video.duration || !isFinite(video.duration)) return;
        if (video.currentTime < video.duration - FADE_LEAD) return;
        video.removeEventListener('timeupdate', onTick);

        var next = (active + 1) % videos.length;
        var nextVideo = videos[next];
        nextVideo.currentTime = 0;
        nextVideo.playbackRate = RATE;
        safePlay(nextVideo);
        nextVideo.classList.add('is-active');
        video.classList.remove('is-active');
        active = next;

        window.setTimeout(function () {
          try {
            video.pause();
          } catch (e) {
            /* ignore */
          }
          armCrossfade(nextVideo, next);
        }, 1500);
      });
    }

    if (videos.length === 1) {
      var only = videos[0];
      only.loop = true;
      only.playbackRate = RATE;
      safePlay(only);
      return;
    }

    videos.forEach(function (video, i) {
      video.loop = false;
      video.muted = true;
      video.playsInline = true;
      video.playbackRate = RATE;
      if (i === 0) {
        video.classList.add('is-active');
        safePlay(video);
        armCrossfade(video, 0);
      } else {
        video.classList.remove('is-active');
        try {
          video.pause();
        } catch (e) {
          /* ignore */
        }
      }
    });
  }

  function initHeaderSearch() {
    var inner = document.querySelector('.header-inner');
    if (!inner || document.getElementById('site-search-form')) return;

    var form = document.createElement('form');
    form.id = 'site-search-form';
    form.className = 'site-search';
    form.setAttribute('role', 'search');
    form.action = 'blog.html';
    form.method = 'get';
    form.innerHTML =
      '<label class="visually-hidden" for="site-search-input">搜尋網站</label>' +
      '<input type="search" id="site-search-input" name="q" placeholder="搜尋" maxlength="80" autocomplete="off">' +
      '<button type="submit" class="site-search-btn" aria-label="搜尋">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">' +
      '<circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>' +
      '</button>';

    var menuBtn = document.getElementById('mobile-menu-btn');
    if (menuBtn && menuBtn.parentNode === inner) {
      inner.insertBefore(form, menuBtn);
    } else {
      inner.appendChild(form);
    }
  }

  function injectCoachShareNav() {
    var links = document.querySelectorAll('.nav-drawer-links');
    if (!links.length) return;
    var icon =
      '<span class="nav-link-icon" aria-hidden="true">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="8.5" cy="9" r="2.6"/><circle cx="15.5" cy="9" r="2.6"/>' +
      '<path d="M4.2 18c.7-2.6 2.6-4 4.3-4s3.6 1.4 4.3 4"/>' +
      '<path d="M11.2 14.2c.9-.4 2-.6 3.3-.6 1.9 0 3.6 1.1 4.3 3.4"/>' +
      '</svg></span>';
    links.forEach(function (nav) {
      if (
        nav.querySelector('[data-coach-share]') ||
        nav.querySelector('a[href="coach-share.html"]') ||
        nav.querySelector('a[href$="/coach-share.html"]')
      ) {
        return;
      }
      var a = document.createElement('a');
      a.href = 'coach-share.html';
      a.className = 'nav-link';
      a.setAttribute('data-coach-share', '1');
      a.innerHTML = icon + '<span class="nav-link-label">教練分享區</span>';
      var blog = nav.querySelector('a[href="blog.html"]');
      if (blog && blog.parentNode === nav) {
        if (blog.nextSibling) nav.insertBefore(a, blog.nextSibling);
        else nav.appendChild(a);
      } else {
        nav.appendChild(a);
      }
      try {
        var path = location.pathname || '';
        if (/coach-share\.html$/i.test(path)) a.classList.add('active');
      } catch (e) {
        /* ignore */
      }
    });
  }

  function initMobileNav() {
    var mobileMenuBtn = document.getElementById('mobile-menu-btn');
    var nav = document.getElementById('nav');
    var navBackdrop = document.getElementById('nav-backdrop');
    var navCloseBtn = document.getElementById('nav-close-btn');
    if (!mobileMenuBtn || !nav) return;
    if (nav.getAttribute('data-site-ui-nav') === '1') return;
    nav.setAttribute('data-site-ui-nav', '1');

    function openNav(e) {
      if (e) e.preventDefault();
      nav.classList.add('active');
      if (navBackdrop) navBackdrop.classList.add('active');
      document.body.style.overflow = 'hidden';
      mobileMenuBtn.setAttribute('aria-expanded', 'true');
    }

    function closeNav() {
      nav.classList.remove('active');
      if (navBackdrop) navBackdrop.classList.remove('active');
      document.body.style.overflow = '';
      mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }

    mobileMenuBtn.setAttribute('aria-expanded', 'false');
    mobileMenuBtn.addEventListener('click', openNav);
    if (navCloseBtn) navCloseBtn.addEventListener('click', closeNav);
    if (navBackdrop) navBackdrop.addEventListener('click', closeNav);

    nav.addEventListener('click', function (e) {
      var link = e.target && e.target.closest ? e.target.closest('a.nav-link') : null;
      if (link && nav.contains(link)) closeNav();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('active')) closeNav();
    });
  }

  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!els.length) return;
    function show(el) {
      el.classList.add('visible');
    }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach(show);
      return;
    }
    if (!('IntersectionObserver' in window)) {
      els.forEach(show);
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            show(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.1 }
    );
    els.forEach(function (el) {
      io.observe(el);
    });
  }

  initLoading();
  function onReady() {
    initHeaderSearch();
    injectCoachShareNav();
    initMobileNav();
    initReveal();
    initHeroVideo();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady);
  } else {
    onReady();
  }
})();
