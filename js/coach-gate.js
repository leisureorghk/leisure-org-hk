/**
 * 教練分享區登入碼門檻（靜態站，無需 Firebase）
 * 登入狀態存 sessionStorage；深入頁呼叫 requireCoachAccess()。
 * 注意：限制頁全文仍在公開 HTML，此為禮貌門檻而非機密級保護。
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'leisure_coach_share_ok';
  var FAIL_KEY = 'leisure_coach_share_fail';
  var SESSION_MS = 12 * 60 * 60 * 1000;
  var FAIL_LIMIT = 8;
  var FAIL_LOCK_MS = 60 * 1000;
  var GATE_VERSION = '20261217a';

  /**
   * 登入碼清單：id + SHA-256(明文) hex；可選 exp（ISO 日期，過期後拒收）。
   * 明文登入碼不要寫進倉庫。新增／撤銷：改此清單後部署。
   */
  var PASS_ENTRIES = [
    {
      id: 'default',
      hash: '2d2a4ebda3b5a79b150616c9b649d1adb7795b775e46f983a6db0cf4ad1aa410',
    },
  ];

  var ALLOWED_NEXT = {
    'coach-app/index.html': true,
    'sen-swim-learning.html': true,
    'sen-swim-down-syndrome.html': true,
    'sen-swim-intellectual.html': true,
    'sen-swim-physical.html': true,
    'sen-swim-sensory.html': true,
    'sen-swim-communication.html': true,
    'sen-swim-behavior.html': true,
    'sen-swim-classroom.html': true,
    'sen-swim-wellbeing.html': true,
    'sen-swim-development.html': true,
  };

  function hrefToSiteFile(fileName) {
    var path = String(location.pathname || '').replace(/\\/g, '/');
    var i = path.indexOf('/Learn/');
    if (i === -1) {
      if (/\/coach\//.test(path) || /\/coach-app\//.test(path)) {
        return '../' + fileName;
      }
      if (/特殊需要人士教師課程/.test(path)) {
        var segs = path.split('/').filter(Boolean);
        var learnAt = segs.indexOf('Learn');
        if (learnAt >= 0) {
          var ups = segs.length - 1 - learnAt;
          return '../'.repeat(Math.max(ups, 1)) + fileName;
        }
      }
      return fileName;
    }
    var after = path.slice(i + 1);
    var ups2 = after.split('/').length - 1;
    return '../'.repeat(ups2) + fileName;
  }

  function nowMs() {
    return Date.now();
  }

  function findEntryByHash(hex) {
    var h = String(hex || '').toLowerCase();
    for (var i = 0; i < PASS_ENTRIES.length; i++) {
      if (String(PASS_ENTRIES[i].hash || '').toLowerCase() === h) {
        return PASS_ENTRIES[i];
      }
    }
    return null;
  }

  function entryStillValid(entry) {
    if (!entry) return false;
    if (!entry.exp) return true;
    var t = Date.parse(entry.exp);
    if (isNaN(t)) return true;
    return nowMs() < t;
  }

  function readSessionRaw() {
    try {
      return sessionStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      /* private mode */
    }
  }

  function writeSession(obj) {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch (e) {
      /* private mode */
    }
  }

  function parseSession() {
    var raw = readSessionRaw();
    if (!raw || raw === '1') {
      if (raw === '1') clearSession();
      return null;
    }
    try {
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return null;
      if (!obj.hash || !obj.id || !obj.expAt) return null;
      return obj;
    } catch (e) {
      clearSession();
      return null;
    }
  }

  function isUnlocked() {
    var sess = parseSession();
    if (!sess) return false;
    if (nowMs() > Number(sess.expAt)) {
      clearSession();
      return false;
    }
    var entry = findEntryByHash(sess.hash);
    if (!entry || entry.id !== sess.id || !entryStillValid(entry)) {
      clearSession();
      return false;
    }
    return true;
  }

  /** @deprecated 相容舊呼叫；請改用 verifyPasscode 回傳物件 */
  function setUnlocked(ok) {
    if (!ok) {
      clearSession();
      return;
    }
    /* 無登入碼時不可直接寫入通過狀態 */
  }

  function readFailState() {
    try {
      var raw = sessionStorage.getItem(FAIL_KEY);
      if (!raw) return { count: 0, lockUntil: 0 };
      var obj = JSON.parse(raw);
      return {
        count: Number(obj.count) || 0,
        lockUntil: Number(obj.lockUntil) || 0,
      };
    } catch (e) {
      return { count: 0, lockUntil: 0 };
    }
  }

  function writeFailState(state) {
    try {
      sessionStorage.setItem(FAIL_KEY, JSON.stringify(state));
    } catch (e) {
      /* ignore */
    }
  }

  function clearFailState() {
    try {
      sessionStorage.removeItem(FAIL_KEY);
    } catch (e) {
      /* ignore */
    }
  }

  function lockRemainingMs() {
    var st = readFailState();
    var left = st.lockUntil - nowMs();
    return left > 0 ? left : 0;
  }

  function sha256Hex(text) {
    if (!global.crypto || !global.crypto.subtle) {
      return Promise.reject(new Error('此瀏覽器不支援安全雜湊，請改用較新版本瀏覽器。'));
    }
    var data = new TextEncoder().encode(String(text));
    return global.crypto.subtle.digest('SHA-256', data).then(function (buf) {
      return Array.from(new Uint8Array(buf))
        .map(function (b) {
          return b.toString(16).padStart(2, '0');
        })
        .join('');
    });
  }

  /**
   * @returns {Promise<{ok:boolean, reason?:string, entry?:object}>}
   */
  function verifyPasscode(input) {
    var lockedMs = lockRemainingMs();
    if (lockedMs > 0) {
      var secs = Math.ceil(lockedMs / 1000);
      return Promise.resolve({
        ok: false,
        reason: 'locked',
        message: '嘗試次數過多，請 ' + secs + ' 秒後再試。',
      });
    }

    return sha256Hex(String(input || '').trim()).then(function (hex) {
      var entry = findEntryByHash(hex);
      if (!entry) {
        var st = readFailState();
        st.count += 1;
        if (st.count >= FAIL_LIMIT) {
          st.lockUntil = nowMs() + FAIL_LOCK_MS;
          st.count = 0;
        }
        writeFailState(st);
        return { ok: false, reason: 'invalid', message: '登入碼不正確，請向本會 WhatsApp 索取。' };
      }
      if (!entryStillValid(entry)) {
        return {
          ok: false,
          reason: 'expired',
          message: '此登入碼已停用或過期，請向本會 WhatsApp 索取新碼。',
        };
      }
      clearFailState();
      writeSession({
        id: entry.id,
        hash: entry.hash,
        expAt: nowMs() + SESSION_MS,
      });
      return { ok: true, entry: entry };
    });
  }

  function markNoIndex() {
    try {
      if (document.querySelector('meta[name="robots"][data-coach-gate]')) return;
      var m = document.createElement('meta');
      m.name = 'robots';
      m.content = 'noindex, nofollow';
      m.setAttribute('data-coach-gate', '1');
      document.head.appendChild(m);
    } catch (e) {
      /* ignore */
    }
  }

  function normalizeNextPath(nextRaw) {
    var next = String(nextRaw || '').trim();
    if (!next) return 'coach-app/index.html';
    try {
      next = decodeURIComponent(next);
    } catch (e) {
      /* keep */
    }
    if (/^https?:\/\//i.test(next) || next.indexOf('//') === 0) {
      return 'coach-app/index.html';
    }
    next = next.replace(/\\/g, '/');
    if (next.charAt(0) === '/') next = next.slice(1);
    var q = next.indexOf('?');
    if (q >= 0) next = next.slice(0, q);
    var hash = next.indexOf('#');
    if (hash >= 0) next = next.slice(0, hash);

    /* 舊錯誤連結：單獨 index.html → 會員區 */
    if (next === 'index.html') return 'coach-app/index.html';

    if (!/\.html$/i.test(next) && next.indexOf('/') === -1) {
      next = next + '.html';
    }

    if (ALLOWED_NEXT[next]) return next;
    return 'coach-app/index.html';
  }

  function resolveNext(nextRaw) {
    return hrefToSiteFile(normalizeNextPath(nextRaw));
  }

  function currentNextParam() {
    var path = String(location.pathname || '').replace(/\\/g, '/');
    if (/\/coach-app\//.test(path) || /\/coach\//.test(path)) {
      return 'coach-app/index.html';
    }
    var leaf = path.split('/').pop() || '';
    if (ALLOWED_NEXT[leaf]) return leaf;
    if (leaf === 'index.html') return 'coach-app/index.html';
    return 'coach-app/index.html';
  }

  function revealGatedContent() {
    try {
      document.documentElement.removeAttribute('data-coach-locked');
      var noscriptHint = document.getElementById('coach-js-required');
      if (noscriptHint) noscriptHint.hidden = true;
    } catch (e) {
      /* ignore */
    }
  }

  /** 深入頁／會員區：未登入則導向教練分享區；已登入則顯示正文 */
  function requireCoachAccess() {
    markNoIndex();
    if (isUnlocked()) {
      revealGatedContent();
      return true;
    }
    var gate = hrefToSiteFile('coach-share.html');
    var next = encodeURIComponent(currentNextParam());
    location.replace(gate + (gate.indexOf('?') >= 0 ? '&' : '?') + 'next=' + next);
    return false;
  }

  function logout() {
    clearSession();
    location.href = hrefToSiteFile('coach-share.html');
  }

  global.CoachGate = {
    STORAGE_KEY: STORAGE_KEY,
    GATE_VERSION: GATE_VERSION,
    SESSION_MS: SESSION_MS,
    isUnlocked: isUnlocked,
    setUnlocked: setUnlocked,
    verifyPasscode: verifyPasscode,
    requireCoachAccess: requireCoachAccess,
    hrefToSiteFile: hrefToSiteFile,
    resolveNext: resolveNext,
    normalizeNextPath: normalizeNextPath,
    logout: logout,
    markNoIndex: markNoIndex,
    revealGatedContent: revealGatedContent,
    lockRemainingMs: lockRemainingMs,
  };
})(typeof window !== 'undefined' ? window : globalThis);
