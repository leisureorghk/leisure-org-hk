/**
 * 文章／週報分享：Web Share API、複製連結、WhatsApp、LinkedIn、Facebook、複製短文
 * 標記：[data-share-root]
 * 可選：data-share-title / data-share-text / data-share-url
 *       data-share-whatsapp-text / data-share-linkedin-text
 */
(function () {
  function findRoots() {
    return Array.prototype.slice.call(document.querySelectorAll('[data-share-root]'));
  }

  function pageMeta(root) {
    var title =
      (root && root.getAttribute('data-share-title')) ||
      document.title ||
      '';
    var text =
      (root && root.getAttribute('data-share-text')) ||
      (document.querySelector('meta[name="description"]') &&
        document.querySelector('meta[name="description"]').getAttribute('content')) ||
      '';
    var url =
      (root && root.getAttribute('data-share-url')) ||
      (document.querySelector('link[rel="canonical"]') &&
        document.querySelector('link[rel="canonical"]').getAttribute('href')) ||
      location.href;
    var whatsappText =
      (root && root.getAttribute('data-share-whatsapp-text')) ||
      title + '\n' + url;
    var linkedinText =
      (root && root.getAttribute('data-share-linkedin-text')) ||
      title + '\n\n' + text + '\n\n' + url;
    return {
      title: title,
      text: text,
      url: url,
      whatsappText: whatsappText,
      linkedinText: linkedinText,
    };
  }

  function toast(msg) {
    var el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.textContent = msg;
    el.style.cssText =
      'position:fixed;bottom:1.25rem;left:50%;transform:translateX(-50%);background:#0d2847;color:#fff;padding:0.55rem 1rem;border-radius:999px;font-size:0.9rem;z-index:9999;box-shadow:0 4px 16px rgba(0,0,0,.2)';
    document.body.appendChild(el);
    setTimeout(function () {
      el.remove();
    }, 2200);
  }

  function copyText(text, okMsg) {
    var done = function () {
      toast(okMsg || '已複製');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function wire(root) {
    var meta = pageMeta(root);
    var wa = root.querySelector('[data-share-whatsapp]');
    if (wa) {
      wa.href =
        'https://wa.me/?text=' + encodeURIComponent(meta.whatsappText);
    }
    var li = root.querySelector('[data-share-linkedin]');
    if (li) {
      li.href =
        'https://www.linkedin.com/sharing/share-offsite/?url=' +
        encodeURIComponent(meta.url);
    }
    var fb = root.querySelector('[data-share-facebook]');
    if (fb) {
      fb.href =
        'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(meta.url);
    }

    var nativeBtn = root.querySelector('[data-share-native]');
    if (nativeBtn) {
      nativeBtn.addEventListener('click', function () {
        if (navigator.share) {
          navigator
            .share({ title: meta.title, text: meta.text, url: meta.url })
            .catch(function () {});
        } else {
          toast('請使用下方按鈕分享');
        }
      });
      if (!navigator.share) {
        nativeBtn.hidden = true;
      }
    }

    var copyBtn = root.querySelector('[data-share-copy]');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        copyText(meta.url, '已複製連結');
      });
    }

    var copyWa = root.querySelector('[data-share-copy-whatsapp]');
    if (copyWa) {
      copyWa.addEventListener('click', function () {
        copyText(meta.whatsappText, '已複製 WhatsApp 短文');
      });
    }

    var copyLi = root.querySelector('[data-share-copy-linkedin]');
    if (copyLi) {
      copyLi.addEventListener('click', function () {
        copyText(meta.linkedinText, '已複製 LinkedIn 短文');
      });
    }
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      done();
    } catch (e) {
      toast('請手動複製網址列連結');
    }
    ta.remove();
  }

  findRoots().forEach(wire);
})();
