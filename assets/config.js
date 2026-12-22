/* =====================================================================
 * 실습 환경 설정 (학습자가 직접 수정하는 유일한 파일)
 * ---------------------------------------------------------------------
 * gtmId          : 사이트별 GTM 컨테이너 ID. 비워 두면 GTM을 로드하지 않음.
 *                  (실습 권장: KR/US 각각 컨테이너 1개씩 → 나중에 통합 컨테이너 비교)
 * dataLayerLevel : 개발자가 dataLayer를 어디까지 심어 줬는지 시뮬레이션
 *   'starter'  = dataLayer push 없음 (consent_update 제외). GTM만으로 잡아보는 단계
 *   'basic'    = 페이지 공통 컨텍스트(page_context)만 push
 *   'complete' = 핵심 전환·비동기 이벤트까지 모두 push (정답 구현)
 * debugPanel     : 화면 우측 하단에 dataLayer 실시간 뷰어 표시
 *
 * URL로 임시 변경도 가능 (localStorage에 저장됨):
 *   ?dl=starter|basic|complete   ?debug=0|1   ?gpc=1(미국 GPC 신호 시뮬레이션)   ?reset=1(저장값 초기화)
 * ===================================================================== */
window.SANDBOX_CONFIG = {
  gtmId: {
    kr: '',   // 예: 'GTM-ABC1234'
    us: ''    // 예: 'GTM-XYZ5678'
  },
  dataLayerLevel: 'starter',
  debugPanel: true
};
