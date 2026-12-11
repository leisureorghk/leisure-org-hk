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

  /** Softable home: delayed copy, scroll fade, rotating line, ambient sound (opt-in). */
  function initHeroEnhance() {
    var hero = document.querySelector('[data-hero-enhance]');
    if (!hero) return;

    var copy = hero.querySelector('[data-hero-copy]');
    var rotator = hero.querySelector('[data-hero-rotator]');
    var soundBtn = document.getElementById('hero-sound-btn');
    var ambient = document.getElementById('hero-ambient');
    var reduce =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var lines = [
      '從怕水，到敢下水',
      '慢慢來，我們陪著你。',
      '安全感，比泳姿更早。',
    ];
    var lineIdx = 0;
    var rotateTimer = null;

    function showCopy() {
      if (copy) copy.classList.add('is-in');
    }

    if (reduce) {
      showCopy();
    } else {
      window.setTimeout(showCopy, 520);
    }

    function onScrollLeave() {
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      var h = Math.max(hero.offsetHeight || 1, 1);
      var leaving = y > h * 0.18;
      hero.classList.toggle('is-leaving', leaving && !reduce);
      if (ambient && !ambient.paused && leaving) {
        try {
          ambient.pause();
        } catch (e) {
          /* ignore */
        }
        if (soundBtn) {
          soundBtn.setAttribute('aria-pressed', 'false');
          var lab = soundBtn.querySelector('.hero-sound-label');
          if (lab) lab.textContent = '環境音 · 關';
          soundBtn.title = '開啟環境音（預設關閉）';
        }
      }
    }

    window.addEventListener('scroll', onScrollLeave, { passive: true });
    onScrollLeave();

    function swapLine() {
      if (!rotator || reduce || lines.length < 2) return;
      rotator.classList.add('is-swap');
      window.setTimeout(function () {
        lineIdx = (lineIdx + 1) % lines.length;
        rotator.textContent = lines[lineIdx];
        rotator.classList.remove('is-swap');
      }, 420);
    }

    if (!reduce && rotator) {
      rotateTimer = window.setInterval(swapLine, 7200);
      document.addEventListener(
        'visibilitychange',
        function () {
          if (document.hidden) {
            if (rotateTimer) {
              clearInterval(rotateTimer);
              rotateTimer = null;
            }
          } else if (!rotateTimer) {
            rotateTimer = window.setInterval(swapLine, 7200);
          }
        },
        false
      );
    }

    if (soundBtn && ambient && !reduce) {
      ambient.volume = 0.28;
      soundBtn.addEventListener('click', function () {
        var on = soundBtn.getAttribute('aria-pressed') === 'true';
        if (on) {
          try {
            ambient.pause();
          } catch (e) {
            /* ignore */
          }
          soundBtn.setAttribute('aria-pressed', 'false');
          var labOff = soundBtn.querySelector('.hero-sound-label');
          if (labOff) labOff.textContent = '環境音 · 關';
          soundBtn.title = '開啟環境音（預設關閉）';
          return;
        }
        var play = ambient.play();
        if (play && typeof play.catch === 'function') {
          play.catch(function () {
            /* user gesture / autoplay policy */
          });
        }
        soundBtn.setAttribute('aria-pressed', 'true');
        var labOn = soundBtn.querySelector('.hero-sound-label');
        if (labOn) labOn.textContent = '環境音 · 開';
        soundBtn.title = '關閉環境音';
      });
    } else if (soundBtn) {
      soundBtn.hidden = true;
    }
  }

  initLoading();
  function onReady() {
    initHeaderSearch();
    injectCoachShareNav();
    initMobileNav();
    initReveal();
    initHeroVideo();
    initHeroEnhance();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady);
  } else {
    onReady();
  }
})();
