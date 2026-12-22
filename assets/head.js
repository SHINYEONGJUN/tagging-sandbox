/* =====================================================================
 * head.js — 모든 페이지 <head>에서 GTM보다 먼저 실행되는 스크립트
 * 실무에서 개발자가 공통 레이아웃(head)에 1회 넣는 코드를 시뮬레이션한다.
 * 실행 순서 (순서가 바뀌면 데이터가 비거나 동의 전 태그가 실행됨):
 *   1) 실습 설정 읽기 (URL 파라미터 → localStorage)
 *   2) Consent Mode 기본값 (gtag('consent','default'))   ← 반드시 GTM 로드 전
 *   3) 페이지 공통 컨텍스트 dataLayer push (page_context) ← 반드시 GTM 로드 전
 *   4) GTM 컨테이너 로드
 * ===================================================================== */
(function () {
  var META = window.PAGE_META || {};
  var SITE = META.site || 'kr';
  var CFG = window.SANDBOX_CONFIG || {};

  /* ---------- 1) 실습 설정 ---------- */
  var qs = new URLSearchParams(location.search);
  if (qs.get('reset') === '1') {
    ['sandbox_dl', 'sandbox_debug', 'sandbox_gpc', 'lumora_consent_kr', 'lumora_consent_us', 'lumora_login']
      .forEach(function (k) { localStorage.removeItem(k); });
  }
  if (qs.get('dl')) localStorage.setItem('sandbox_dl', qs.get('dl'));
  if (qs.get('debug')) localStorage.setItem('sandbox_debug', qs.get('debug'));
  if (qs.get('gpc')) localStorage.setItem('sandbox_gpc', qs.get('gpc'));

  var LEVELS = { starter: 0, basic: 1, complete: 2 };
  var levelName = localStorage.getItem('sandbox_dl') || CFG.dataLayerLevel || 'starter';
  if (!(levelName in LEVELS)) levelName = 'starter';
  var debugOn = (localStorage.getItem('sandbox_debug') || (CFG.debugPanel ? '1' : '0')) === '1';
  var gpc = navigator.globalPrivacyControl === true || localStorage.getItem('sandbox_gpc') === '1';

  window.SANDBOX = {
    site: SITE,
    level: LEVELS[levelName],
    levelName: levelName,
    debug: debugOn,
    gpc: gpc,
    /* 개발자 코드가 dataLayerLevel 에 따라 push 되는지 결정하는 래퍼.
       실제 운영 코드에는 이런 래퍼 없이 window.dataLayer.push(...) 를 직접 호출한다. */
    push: function (obj, minLevel) {
      if (minLevel === undefined) minLevel = 2;
      if (LEVELS[levelName] < minLevel) return false;
      window.dataLayer.push(obj);
      return true;
    }
  };

  /* ---------- 2) Consent Mode v2 기본값 ---------- */
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  var stored = null;
  try { stored = JSON.parse(localStorage.getItem('lumora_consent_' + SITE)); } catch (e) {}

  var consent;
  if (SITE === 'kr') {
    // 한국: 옵트인(Opt-in). 사용자가 동의하기 전까지 분석·광고 쿠키 모두 거부 상태
    consent = {
      analytics_storage: stored ? stored.analytics : 'denied',
      ad_storage: stored ? stored.ads : 'denied',
      ad_user_data: stored ? stored.ads : 'denied',
      ad_personalization: stored ? stored.ads : 'denied'
    };
  } else {
    // 미국(CCPA/CPRA형): 옵트아웃(Opt-out). 기본 허용, "Do Not Sell or Share" 또는 GPC 신호 시 광고 계열 거부
    var adsDenied = gpc || (stored && stored.ads === 'denied');
    consent = {
      analytics_storage: stored ? stored.analytics : 'granted',
      ad_storage: adsDenied ? 'denied' : 'granted',
      ad_user_data: adsDenied ? 'denied' : 'granted',
      ad_personalization: adsDenied ? 'denied' : 'granted'
    };
  }
  consent.wait_for_update = 500;
  gtag('consent', 'default', consent);
  window.SANDBOX.consent = consent;

  /* ---------- 3) 페이지 공통 컨텍스트 (dataLayerLevel >= basic) ----------
   * 값 출처: 서버/CMS가 렌더링 시점에 알고 있는 값 (window.PAGE_META 로 시뮬레이션)
   * 규칙: 값은 언어 무관 영문 코드값. 번역 텍스트·개인정보 금지. */
  var login = localStorage.getItem('lumora_login') === 'hcp';
  var ctx = {
    event: 'page_context',
    site_name: 'lumora_' + SITE,
    site_country: SITE === 'kr' ? 'KR' : 'US',
    site_language: SITE === 'kr' ? 'ko' : 'en',
    page_type: META.page_type || 'other',
    page_category: META.page_category || 'none',
    login_status: login ? 'logged_in' : 'logged_out',
    user_type: login ? 'hcp' : 'guest'
  };
  if (META.product_id) {
    ctx.product_id = META.product_id;
    ctx.product_category = META.product_category;
  }
  window.SANDBOX.push(ctx, 1);

  /* ---------- 4) GTM 로드 ---------- */
  var gtmId = CFG.gtmId && CFG.gtmId[SITE];
  if (gtmId) {
    (function (w, d, s, l, i) {
      w[l] = w[l] || []; w[l].push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      var f = d.getElementsByTagName(s)[0], j = d.createElement(s), dl = l != 'dataLayer' ? '&l=' + l : '';
      j.async = true; j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i + dl; f.parentNode.insertBefore(j, f);
    })(window, document, 'script', 'dataLayer', gtmId);
  }
  window.SANDBOX.gtmId = gtmId || null;
})();
