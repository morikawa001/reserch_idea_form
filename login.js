// ── 簡易ログイン管理（レポート用紙風システム共通） ──
(function () {
  'use strict';

  var KEY = 'researchIdeaLogin';
  var LOGIN_PAGE = 'login.html';
  var RESEARCH_KEYS = ['researchIdeaFormData', 'form5DraftData', 'form8DraftData'];
  var pageSession = null;

  // 保存済みログイン情報を返す（未ログインなら null）
  function getLogin() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      // 氏名・所属は任意入力。保存データが存在すればログイン扱いとする。
      return data && data.loggedAt ? data : null;
    } catch (e) {
      return null;
    }
  }

  function clearResearchData() {
    RESEARCH_KEYS.forEach(function (key) { localStorage.removeItem(key); });
  }

  // 新しくログインするときは、旧版で未ログインのまま残った研究データも消去する。
  function saveLogin(obj) {
    try {
      var previous = getLogin();
      if (!previous) clearResearchData();
      var data = {
        user: obj.user,
        affiliation: obj.affiliation,
        loggedAt: previous ? previous.loggedAt : new Date().toISOString()
      };
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function isLoggedIn() {
    var active = getLogin();
    return Boolean(active && (!pageSession || active.loggedAt === pageSession));
  }

  function returnToLoginIfExpired() {
    if (pageSession && !isLoggedIn()) window.location.replace(LOGIN_PAGE);
  }

  function logout() {
    if (!isLoggedIn()) {
      window.location.replace(LOGIN_PAGE);
      return;
    }
    if (!window.confirm('ログアウトすると、研究記録と様式5・8の保存済み下書きがこのブラウザから消えます。必要な記録は先にCSVやPDFで保存してください。\nログアウトしますか？')) return;
    try {
      clearResearchData();
      localStorage.removeItem(KEY);
    } catch (e) {
      window.alert('保存データを削除できなかったため、ログアウトを完了できませんでした。');
      return;
    }
    window.location.replace(LOGIN_PAGE);
  }

  // 未ログイン時は login.html へ遷移する（loginページ自身では何もしない）
  function requireLogin() {
    var login = getLogin();
    if (login) {
      pageSession = login.loggedAt;
      return true;
    }
    var current = (window.location.pathname || '').split('/').pop() || '';
    if (current !== LOGIN_PAGE) {
      window.location.replace(LOGIN_PAGE);
    }
    return false;
  }

  // ヘッダー等の user-chip 要素へ利用者名を反映する
  function renderUserChip() {
    var fill = function () {
      var el = document.getElementById('paperUser');
      if (!el) return;
      var data = getLogin();
      if (data) {
        var parts = [];
        if (data.user) parts.push(data.user);
        if (data.affiliation) parts.push(data.affiliation);
        el.textContent = parts.length ? parts.join(' ／ ') : '利用者';
        el.style.display = '';
      } else {
        el.style.display = 'none';
      }
    };
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', fill);
    } else {
      fill();
    }
  }

  window.ResearchAuth = {
    getLogin: getLogin,
    saveLogin: saveLogin,
    logout: logout,
    requireLogin: requireLogin,
    renderUserChip: renderUserChip,
    clearResearchData: clearResearchData,
    isLoggedIn: isLoggedIn
  };

  window.addEventListener('storage', function (event) {
    if (event.key === KEY || event.key === null) returnToLoginIfExpired();
  });
  window.addEventListener('pageshow', returnToLoginIfExpired);
  renderUserChip();
})();