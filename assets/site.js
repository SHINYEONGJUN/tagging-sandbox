/* =====================================================================
 * site.js — 공통 컴포넌트 동작 (헤더/GNB, 검색, 배너, 필터, 탭, 폼, 모달, 동의 배너)
 * "// [DL]" 주석이 붙은 곳이 개발자가 심은 dataLayer push 지점이다.
 * dataLayerLevel 이 'complete' 일 때만 실제로 push 된다 (consent_update 는 항상 push).
 * ===================================================================== */
(function () {
  var S = window.SANDBOX;
  var META = window.PAGE_META || {};
  var SITE = S.site;
  var T = {
    kr: {
      required: '필수 입력 항목입니다.', email: '이메일 형식이 올바르지 않습니다.', agree: '개인정보 수집·이용에 동의해 주세요.',
      sending: '전송 중...', thanks: '문의가 접수되었습니다. 담당자가 영업일 기준 2일 이내에 연락드립니다.',
      nlThanks: '뉴스레터 구독이 완료되었습니다.', dlThanks: '자료 다운로드가 시작됩니다.',
      resultsFor: '검색 결과', noQuery: '검색어를 입력하세요.', saved: '설정이 저장되었습니다.'
    },
    us: {
      required: 'This field is required.', email: 'Please enter a valid email address.', agree: 'Please agree to the Privacy Policy.',
      sending: 'Sending...', thanks: 'Thank you. A Lumora representative will contact you within 2 business days.',
      nlThanks: 'You are subscribed to the newsletter.', dlThanks: 'Your download is starting.',
      resultsFor: 'Results for', noQuery: 'Please enter a search term.', saved: 'Your preferences have been saved.'
    }
  }[SITE];

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fakeRequest(ms) { return new Promise(function (r) { setTimeout(r, ms || 700); }); }

  /* ---------------- 헤더 / GNB ---------------- */
  $all('.gnb-item > button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.parentNode.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
      $all('.gnb-item').forEach(function (li) { if (li !== btn.parentNode) li.classList.remove('open'); });
    });
  });
  var burger = $('.burger');
  if (burger) burger.addEventListener('click', function () { document.body.classList.toggle('menu-open'); });

  /* 검색 오버레이: GET search.html?q=  → GA4 향상된 측정(사이트 검색)으로 수집 가능, push 불필요 */
  var searchBtn = $('.search-toggle'), searchLayer = $('.search-layer');
  if (searchBtn) searchBtn.addEventListener('click', function () {
    searchLayer.classList.toggle('open'); var i = $('input', searchLayer); if (i) i.focus();
  });

  /* 데모 로그인 토글 (login_status 실습용, 실제 인증 아님) */
  var loginBtn = $('.login-toggle');
  if (loginBtn) {
    var isLogin = localStorage.getItem('lumora_login') === 'hcp';
    loginBtn.textContent = isLogin ? loginBtn.dataset.labelOut : loginBtn.dataset.labelIn;
    loginBtn.addEventListener('click', function () {
      if (isLogin) localStorage.removeItem('lumora_login'); else localStorage.setItem('lumora_login', 'hcp');
      location.reload();
    });
  }

  /* ---------------- 메인 배너 캐러셀 ---------------- */
  var slides = $all('.hero-slide');
  if (slides.length) {
    var idx = 0, timer;
    function show(n) {
      idx = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('active', i === idx); });
      $all('.hero-dots button').forEach(function (d, i) { d.classList.toggle('active', i === idx); });
    }
    var paused = false, hero = $('.hero');
    function auto() { clearInterval(timer); if (!paused) timer = setInterval(function () { show(idx + 1); }, 6000); if (hero) { hero.classList.remove('run'); void hero.offsetWidth; if (!paused) hero.classList.add('run'); } }
    var pauseBtn = $('.hero-pause');
    if (pauseBtn) pauseBtn.addEventListener('click', function () { paused = !paused; pauseBtn.classList.toggle('on', paused); auto(); });
    $all('.hero-dots button').forEach(function (d, i) { d.addEventListener('click', function () { show(i); auto(); }); });
    var prev = $('.hero-prev'), next = $('.hero-next');
    if (prev) prev.addEventListener('click', function () { show(idx - 1); auto(); });
    if (next) next.addEventListener('click', function () { show(idx + 1); auto(); });
    show(0); auto();
  }

  /* ---------------- 제품 목록 필터 (SPA 방식: 새로고침 없이 URL만 변경) ---------------- */
  var filterBar = $('.filter-bar');
  if (filterBar) {
    function applyFilter(val, fromUser) {
      $all('.filter-bar button').forEach(function (b) { b.classList.toggle('active', b.dataset.filter === val); });
      var shown = 0;
      $all('.product-card').forEach(function (c) {
        var ok = val === 'all' || (c.dataset.areas || '').split(' ').indexOf(val) > -1;
        c.style.display = ok ? '' : 'none'; if (ok) shown++;
      });
      $('.result-count').textContent = shown;
      if (fromUser) {
        var u = new URL(location.href);
        if (val === 'all') u.searchParams.delete('area'); else u.searchParams.set('area', val);
        history.pushState({ area: val }, '', u);   // GTM '기록 변경(History Change)' 트리거가 감지하는 지점
        // [DL] 필터 적용: 클릭 텍스트가 국가별 번역어라 DOM으로는 영문 코드값을 얻기 어려움 → push
        S.push({ event: 'filter_apply', filter_type: 'clinical_area', filter_value: val, result_count: shown });
      }
    }
    $all('.filter-bar button').forEach(function (b) {
      b.addEventListener('click', function () { applyFilter(b.dataset.filter, true); });
    });
    window.addEventListener('popstate', function () {
      applyFilter(new URLSearchParams(location.search).get('area') || 'all', false);
    });
    applyFilter(new URLSearchParams(location.search).get('area') || 'all', false);
  }

  /* ---------------- 제품 상세: 탭 / 아코디언 ---------------- */
  var tabs = $all('.tabs [role=tab]');
  if (tabs.length) {
    function openTab(id) {
      tabs.forEach(function (t) { var on = t.dataset.tab === id; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); });
      $all('.tab-panel').forEach(function (p) { p.hidden = p.id !== 'panel-' + id; });
    }
    tabs.forEach(function (t) {
      t.addEventListener('click', function () { openTab(t.dataset.tab); history.replaceState(null, '', '#' + t.dataset.tab); });
    });
    openTab((location.hash || '#overview').slice(1));
  }
  $all('.accordion button').forEach(function (b) {
    b.addEventListener('click', function () { b.parentNode.classList.toggle('open'); });
  });

  // [DL] 제품 상세 조회: GA4 추천 이벤트 view_item (전자상거래 객체 → 이전 객체 초기화 후 push)
  if (META.page_type === 'product_detail') {
    S.push({ ecommerce: null });
    S.push({
      event: 'view_item',
      ecommerce: { items: [{ item_id: META.product_id, item_name: META.product_name, item_brand: 'lumora', item_category: META.product_category, item_category2: META.product_area }] }
    });
  }

  /* ---------------- 폼 공통 검증 ---------------- */
  function validate(form) {
    var errors = [];
    $all('.field-error', form).forEach(function (e) { e.remove(); });
    $all('[required]', form).forEach(function (el) {
      var bad = el.type === 'checkbox' ? !el.checked : !el.value.trim();
      var msg = el.type === 'checkbox' ? T.agree : T.required;
      if (!bad && el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value)) { bad = true; msg = T.email; }
      if (bad) {
        errors.push(el.name);
        var p = document.createElement('p'); p.className = 'field-error'; p.textContent = msg;
        (el.closest('.field') || el.parentNode).appendChild(p);
      }
    });
    return errors;
  }

  /* ---------------- 문의(리드) 폼: 비동기 전송, URL 변화 없음 ---------------- */
  var contact = $('#contact-form');
  if (contact) {
    var pre = new URLSearchParams(location.search).get('product');
    if (pre && contact.product_interest) contact.product_interest.value = pre;
    var started = false;
    contact.addEventListener('input', function () {
      if (started) return; started = true;
      // form_start 는 GTM '양식 상호작용'/요소 이벤트로도 가능 → 개발 push 대상 아님 (P3)
    });
    contact.addEventListener('submit', function (e) {
      e.preventDefault();
      var errs = validate(contact);
      if (errs.length) {
        // [DL] 검증 오류: 오류 필드 "이름"만 전송. 입력값은 절대 전송하지 않음
        S.push({ event: 'form_error', form_name: 'contact', error_fields: errs.join(',') });
        return;
      }
      var btn = $('button[type=submit]', contact); btn.disabled = true; btn.textContent = T.sending;
      fakeRequest(900).then(function () {
        // 서버 응답 성공 후에만 push (클릭 시점 X → 검증 실패/서버 오류 건이 전환으로 잡히는 것 방지)
        // [DL] 핵심 전환. 이름·이메일·전화·기관명·문의내용은 파라미터 금지 → 선택형 코드값만
        S.push({
          event: 'generate_lead',
          form_name: 'contact',
          lead_type: contact.inquiry_type.value,          // 예: demo_request / quote_request / service / other
          product_id: contact.product_interest.value || 'none',
          customer_type: contact.org_type.value           // 예: hospital / clinic / dealer
        });
        contact.outerHTML = '<div class="form-success" role="status"><h2>✔</h2><p>' + T.thanks + '</p></div>';
      });
    });
  }

  /* ---------------- 뉴스레터 (KR: 푸터 비동기 폼) ---------------- */
  $all('.newsletter-form[data-async]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (validate(f).length) return;
      fakeRequest(600).then(function () {
        // [DL] 뉴스레터 구독 = GA4 추천 이벤트 sign_up (method 로 구분). 이메일 금지
        S.push({ event: 'sign_up', method: 'newsletter', form_name: 'newsletter_footer' });
        f.innerHTML = '<p class="form-success-inline">' + T.nlThanks + '</p>';
      });
    });
  });

  /* ---------------- 자료실: 게이트 다운로드 모달 ---------------- */
  var modal = $('#gate-modal'), gateForm = $('#gate-form'), pending = null;
  $all('[data-gated]').forEach(function (b) {
    b.addEventListener('click', function () {
      pending = { file: b.dataset.file, id: b.dataset.contentId };
      modal.hidden = false; $('input', modal).focus();
    });
  });
  $all('[data-close-modal]').forEach(function (b) { b.addEventListener('click', function () { modal.hidden = true; }); });
  if (gateForm) gateForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (validate(gateForm).length) return;
    fakeRequest(700).then(function () {
      var fname = pending.file.split('/').pop();
      // [DL] 게이트 다운로드: 링크 클릭이 아니라 JS가 다운로드를 시작 → GTM 링크 클릭 트리거로 못 잡음
      S.push({ event: 'generate_lead', form_name: 'gated_download', lead_type: 'content_download', content_id: pending.id });
      S.push({ event: 'file_download', file_name: fname, file_extension: 'pdf', content_id: pending.id, content_gated: 'yes' });
      gateForm.reset(); modal.hidden = true;
      alertToast(T.dlThanks);
      // 같은 탭에서 PDF로 이동하면 페이지가 언로드됨 → 태그 전송 시간을 짧게 확보한 뒤 이동
      // (실무 대안: dataLayer push 의 eventCallback + eventTimeout 사용)
      var file = pending.file;
      setTimeout(function () { location.href = file; }, 400);
    });
  });

  /* ---------------- 검색 결과 페이지 ---------------- */
  var sr = $('#search-results');
  if (sr) {
    var q = new URLSearchParams(location.search).get('q') || '';
    $('#search-term').textContent = q ? T.resultsFor + ': "' + q + '"' : T.noQuery;
    var hits = $all('[data-search-index] li').filter(function (li) { return q && li.textContent.toLowerCase().indexOf(q.toLowerCase()) > -1; });
    $all('[data-search-index] li').forEach(function (li) { li.style.display = hits.indexOf(li) > -1 ? '' : 'none'; });
    $('#search-count').textContent = hits.length;
  }

  /* ---------------- 미국: Thank-you 페이지 (의도적 레거시 구현) ---------------- */
  var ty = $('#nl-thanks-name');
  if (ty) ty.textContent = new URLSearchParams(location.search).get('first_name') || '';

  /* ---------------- 동의 배너 ---------------- */
  var KEY = 'lumora_consent_' + SITE;
  function saveConsent(analytics, ads, method) {
    localStorage.setItem(KEY, JSON.stringify({ analytics: analytics, ads: ads, ts: Date.now() }));
    gtag('consent', 'update', { analytics_storage: analytics, ad_storage: ads, ad_user_data: ads, ad_personalization: ads });
    // [DL] 동의 변경 알림: 동의 의존 태그 재평가용. 인프라성 이벤트라 실습 레벨과 무관하게 항상 push
    window.dataLayer.push({ event: 'consent_update', consent_analytics: analytics, consent_ads: ads, consent_method: method });
    $all('.consent-banner, .consent-modal').forEach(function (b) { b.hidden = true; });
  }
  var banner = $('.consent-banner');
  var hasChoice = !!localStorage.getItem(KEY);
  if (banner && !hasChoice) banner.hidden = false;
  $all('[data-consent]').forEach(function (b) {
    b.addEventListener('click', function () {
      var v = b.dataset.consent;
      if (v === 'accept_all') saveConsent('granted', 'granted', 'accept_all');
      else if (v === 'deny_all') saveConsent('denied', 'denied', 'deny_all');
      else if (v === 'acknowledge') saveConsent('granted', S.gpc ? 'denied' : 'granted', 'acknowledge');
      else if (v === 'open_settings') { $('.consent-modal').hidden = false; syncConsentModal(); }
      else if (v === 'save_settings') {
        var m = $('.consent-modal');
        saveConsent($('[name=c_analytics]', m).checked ? 'granted' : 'denied', $('[name=c_ads]', m).checked ? 'granted' : 'denied', 'custom');
        alertToast(T.saved);
      }
    });
  });
  function syncConsentModal() {
    var m = $('.consent-modal'), c = S.consent, st = null;
    try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    $('[name=c_analytics]', m).checked = (st ? st.analytics : c.analytics_storage) === 'granted';
    $('[name=c_ads]', m).checked = (st ? st.ads : c.ad_storage) === 'granted';
    var g = $('.gpc-note', m); if (g) g.hidden = !S.gpc;
  }
  $all('[data-open-consent]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); $('.consent-modal').hidden = false; syncConsentModal(); });
  });

  /* ---------------- 화면 UI 전용 (dataLayer 와 무관) ---------------- */
  var header = $('.site-header');
  function onScroll() { if (header) header.classList.toggle('scrolled', window.scrollY > 10); }
  window.addEventListener('scroll', onScroll); onScroll();
  document.addEventListener('click', function (ev) {          // 메가 메뉴 바깥 클릭 시 닫기
    if (!ev.target.closest('.gnb-item')) $all('.gnb-item.open').forEach(function (li) { li.classList.remove('open'); });
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') { $all('.gnb-item.open').forEach(function (li) { li.classList.remove('open'); }); if (searchLayer) searchLayer.classList.remove('open'); }
  });
  $all('[data-lineup]').forEach(function (b) {                // 홈 제품 라인업 탭
    b.addEventListener('click', function () {
      $all('[data-lineup]').forEach(function (x) { x.classList.toggle('active', x === b); });
      $all('[data-lineup-panel]').forEach(function (p) { p.hidden = p.dataset.lineupPanel !== b.dataset.lineup; });
    });
  });
  $all('[data-rfilter]').forEach(function (b) {               // 자료실 유형 칩
    b.addEventListener('click', function () {
      $all('[data-rfilter]').forEach(function (x) { x.classList.toggle('active', x === b); });
      $all('.res-card').forEach(function (c) { c.style.display = (b.dataset.rfilter === 'all' || c.dataset.rtype === b.dataset.rfilter) ? '' : 'none'; });
    });
  });

  /* ---------------- 토스트 ---------------- */
  function alertToast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2500);
  }

  /* ---------------- 실습용 dataLayer 뷰어 ---------------- */
  if (S.debug) {
    var panel = document.createElement('aside');
    panel.className = 'dl-panel';
    panel.innerHTML = '<header><b>dataLayer</b> <span>level: ' + S.levelName + ' · GTM: ' + (S.gtmId || '미설정') +
      (S.gpc ? ' · GPC' : '') + '</span><button type="button" aria-label="toggle">–</button></header><ol></ol>';
    document.body.appendChild(panel);
    if (localStorage.getItem('sandbox_panel_min') === '1') panel.classList.add('min');
    // 패널이 화면 요소를 가리면 '–' 버튼으로 접기 (상태 기억)
    $('header button', panel).addEventListener('click', function () {
      localStorage.setItem('sandbox_panel_min', panel.classList.toggle('min') ? '1' : '0');
    });
    var list = $('ol', panel), seen = 0;
    function render() {
      var dl = window.dataLayer || [];
      for (; seen < dl.length; seen++) {
        var item = dl[seen], li = document.createElement('li'), txt;
        if (item && typeof item.length === 'number' && !Array.isArray(item) && item[0]) {
          txt = 'gtag(' + Array.prototype.slice.call(item).map(function (a) { return JSON.stringify(a); }).join(', ') + ')';
          li.className = 'gtag';
        } else {
          txt = JSON.stringify(item);
          if (item && item.event && /^gtm\./.test(item.event)) li.className = 'gtm';
          if (item && item.event && !/^gtm\./.test(item.event)) li.className = 'custom';
        }
        li.textContent = txt; list.appendChild(li);
      }
      list.scrollTop = list.scrollHeight;
    }
    render(); setInterval(render, 300);
  }
})();
