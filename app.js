(function () {
  'use strict';

  var CONFIG = window.APP_CONFIG;
  var root = document.getElementById('app');

  /**
   * 모든 상태는 브라우저 메모리 안에서만 유지되며
   * localStorage / sessionStorage / 서버 등 어디에도 저장하거나 전송하지 않습니다.
   */
  var state = {
    screen: 'start', // 'start' | 'comic-hub' | 'mission-hub' | 'sticker-print' | 'comic' | 'explain' | 'mission' | 'pledge' | 'badge-reveal' | 'showcase' | 'certificate'
    valueIndex: 0,
    comicCutIndex: 0,
    comicStarted: false,
    comicPreviewMode: false,
    missionPreviewMode: false,
    soundEnabled: false,
    earnedBadges: [],
    checkedPledges: {},
    missionAnswers: {},
    previewMissionAnswers: {},
    focusedShowcaseId: CONFIG.values[0].id,
    confirmReset: false,
    studentName: '',
    pledgeQuote: CONFIG.defaultPledgeQuote,
    signatureDataUrl: '',
    exportMessage: '',
    stickerExportMessage: '',
  };

  var comicTimerId = null;
  var comicRafId = null;
  var comicAudio = typeof Audio !== 'undefined' ? new Audio() : null;

  function stopComicPlayback() {
    if (comicTimerId !== null) {
      clearTimeout(comicTimerId);
      comicTimerId = null;
    }
    if (comicRafId !== null) {
      cancelAnimationFrame(comicRafId);
      comicRafId = null;
    }
    if (comicAudio) {
      comicAudio.onended = null;
      comicAudio.onerror = null;
      try {
        comicAudio.pause();
      } catch (_e) {}
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getStepsForValue(val) {
    var steps = [];
    if (val.comic && Array.isArray(val.comic.cuts) && val.comic.cuts.length > 0) {
      steps.push('comic');
    }
    steps.push('explain');
    if (
      val.mission &&
      ((val.mission.type && Array.isArray(val.mission.items) && val.mission.items.length > 0) ||
        (val.mission.prompt &&
          Array.isArray(val.mission.options) &&
          val.mission.options.length > 0))
    ) {
      steps.push('mission');
    }
    steps.push('pledge');
    return steps;
  }

  function getFirstStepForValue(val) {
    return getStepsForValue(val)[0];
  }

  function getNextStepInValue(val, currentStep) {
    var steps = getStepsForValue(val);
    var idx = steps.indexOf(currentStep);
    if (idx === -1 || idx + 1 >= steps.length) {
      return 'badge-reveal';
    }
    return steps[idx + 1];
  }

  function getPrevStepInValue(val, currentStep) {
    var steps = getStepsForValue(val);
    var idx = steps.indexOf(currentStep);
    if (idx > 0) {
      return { screen: steps[idx - 1], valueIndex: state.valueIndex };
    }
    if (state.valueIndex === 0) {
      return { screen: 'start', valueIndex: 0 };
    }
    return { screen: 'showcase', valueIndex: state.valueIndex - 1 };
  }

  function getTodayLabel() {
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return y + '.' + m + '.' + d;
  }

  function getSerialCode() {
    var seed = (state.studentName || 'YP2026').trim();
    var hash = 1024;
    for (var i = 0; i < seed.length; i++) {
      hash += seed.charCodeAt(i);
    }
    return 'YP-' + String(hash).slice(0, 4) + '-2026';
  }

  function renderAiCredit(isAiGenerated) {
    if (!isAiGenerated) return '';
    return '<p class="ai-credit">' + escapeHtml(CONFIG.aiGeneratedLabel) + '</p>';
  }

  function renderCrest(extraClass) {
    var cls = 'crest-slot' + (extraClass ? ' ' + extraClass : '');
    if (CONFIG.crestImageUrl) {
      return (
        '<div>' +
        '<div class="' +
        cls +
        '"><img src="' +
        escapeHtml(CONFIG.crestImageUrl) +
        '" alt="' +
        escapeHtml(CONFIG.crestLabel) +
        '" /></div>' +
        renderAiCredit(CONFIG.isCrestAiGenerated) +
        '</div>'
      );
    }
    return '<div class="' + cls + '">' + escapeHtml(CONFIG.crestLabel) + '</div>';
  }

  function getPledgeText(item) {
    return typeof item === 'string' ? item : item.text;
  }

  function getPledgeSource(item) {
    return typeof item === 'string' ? '' : item.source || '';
  }

  function renderBadgeCredit(isAiGenerated) {
    if (!isAiGenerated) return '';
    return '<p class="ai-credit">' + escapeHtml(CONFIG.badgeCreditLabel || CONFIG.aiGeneratedLabel) + '</p>';
  }

  function renderBadgeSlot(val, sizeClass, isEarned, showCredit) {
    if (val.badgeImageUrl) {
      var imgCls = 'badge-png' + (sizeClass ? ' ' + sizeClass : '');
      return (
        '<div style="display:flex;flex-direction:column;align-items:center;">' +
        '<img class="' +
        imgCls +
        '" src="' +
        escapeHtml(val.badgeImageUrl) +
        '" alt="' +
        escapeHtml(val.badgeName) +
        '" />' +
        (showCredit ? renderBadgeCredit(val.isBadgeAiGenerated) : '') +
        '</div>'
      );
    }
    var boxCls = 'badge-slot-box' + (sizeClass ? ' ' + sizeClass : '');
    return '<div class="' + boxCls + '">' + escapeHtml(val.badgeName) + '</div>';
  }

  function renderStarburst(label, color) {
    return (
      '<div class="starburst-wrap" aria-hidden="true">' +
      '<svg width="74" height="74" viewBox="0 0 80 80" fill="none">' +
      '<polygon points="40,4 48,22 68,14 58,32 76,40 58,48 68,66 48,58 40,76 32,58 12,66 22,48 4,40 22,32 12,14 32,22" fill="#0D0D0D" transform="translate(3,3)" />' +
      '<polygon points="40,4 48,22 68,14 58,32 76,40 58,48 68,66 48,58 40,76 32,58 12,66 22,48 4,40 22,32 12,14 32,22" fill="' +
      escapeHtml(color || '#FF4D8D') +
      '" stroke="#0D0D0D" stroke-width="3" stroke-linejoin="round" />' +
      '</svg>' +
      '<span class="starburst-text">' +
      escapeHtml(label) +
      '</span>' +
      '</div>'
    );
  }

  function renderBackdropLayer() {
    if (!CONFIG.backdropImageUrl) return '';
    var isVivid = state.screen === 'start' || state.screen === 'showcase';
    return (
      '<div class="backdrop-layer ' +
      (isVivid ? 'is-vivid' : 'is-soft') +
      '" aria-hidden="true">' +
      '<img class="backdrop-img" src="' +
      escapeHtml(CONFIG.backdropImageUrl) +
      '" alt="" />' +
      '</div>'
    );
  }

  function getStageLabel(screen) {
    var map = {
      start: '입장 안내',
      'comic-hub': '만화 모아보기',
      'mission-hub': '미션 모아보기',
      'sticker-print': '스티커 인쇄',
      comic: '4컷 만화',
      explain: '가치 설명',
      mission: '상황 미션',
      pledge: '약속 체크',
      'badge-reveal': '배지 획득',
      showcase: '가치 선택 · 진열대',
      certificate: '다짐서 발급',
    };
    return map[screen] || '';
  }

  function renderTopBar() {
    var val = CONFIG.values[state.valueIndex] || CONFIG.values[0];
    var centerText = '';

    if (state.screen === 'start') {
      centerText = escapeHtml(CONFIG.schoolName) + ' · 5대 핵심 가치 · 15가지 약속';
    } else if (state.screen === 'comic-hub') {
      centerText = '만화 모아보기 · 5대 핵심 가치 4컷 만화';
    } else if (state.screen === 'mission-hub') {
      centerText = '미션 모아보기 · 5대 핵심 가치 상황 미션';
    } else if (state.screen === 'sticker-print') {
      centerText = '스티커 인쇄 · 디벗 이름표 & 실천 점검용 시트';
    } else if (state.screen === 'certificate') {
      centerText = '최종 단계 · 영수증 다짐서 발급';
    } else if (state.screen === 'showcase') {
      centerText = '가치 고르기 · 모은 배지 ' + state.earnedBadges.length + '/5';
    } else {
      centerText =
        '0' +
        val.order +
        '. ' +
        escapeHtml(val.name) +
        ' · ' +
        escapeHtml(getStageLabel(state.screen)) +
        ' · 배지 ' +
        state.earnedBadges.length +
        '/5';
    }

    var rightHtml = '';
    if (state.confirmReset) {
      rightHtml =
        '<button type="button" class="nb-btn topbar-mini-btn" style="background:#FF4D8D;" data-action="confirm-reset">초기화 확인</button>' +
        '<button type="button" class="nb-btn topbar-mini-btn" data-action="cancel-reset">취소</button>';
    } else if (state.screen === 'start') {
      rightHtml =
        '<button type="button" class="nb-btn topbar-mini-btn" data-action="open-showcase">가치 5개 보기</button>';
    } else {
      rightHtml =
        '<button type="button" class="nb-btn topbar-mini-btn" data-action="ask-reset">처음으로</button>';
    }

    var soundBtnHtml =
      '<button type="button" class="nb-btn topbar-sound-btn ' +
      (state.soundEnabled ? 'is-on' : '') +
      '" data-action="toggle-sound" aria-pressed="' +
      (state.soundEnabled ? 'true' : 'false') +
      '">' +
      (state.soundEnabled ? '🔊 소리 켜짐' : '🔇 소리 꺼짐') +
      '</button>';

    return (
      '<header class="topbar">' +
      '<div class="topbar-brand">' +
      '<button type="button" class="topbar-title-btn" data-action="go-start">' +
      escapeHtml(CONFIG.promiseTitle) +
      '</button>' +
      '</div>' +
      '<div class="topbar-meta">' +
      centerText +
      '</div>' +
      '<div class="topbar-actions">' +
      soundBtnHtml +
      rightHtml +
      '</div>' +
      '</header>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 1. 시작 화면 (배경 그림 + 반투명 판 + 하단 AI 제작 표기)                    */
  /* ------------------------------------------------------------------------ */
  function renderStartScreen() {
    var hasProgress = state.earnedBadges.length > 0;
    var ctaHtml = hasProgress
      ? '<button type="button" class="nb-btn nb-btn-primary" data-action="continue-flow">이어서 진행하기 (' +
        state.earnedBadges.length +
        '/5) →</button>' +
        '<button type="button" class="nb-btn nb-btn-secondary" data-action="open-showcase">가치 선택</button>' +
        '<button type="button" class="nb-btn nb-btn-secondary" data-action="start-fresh">처음부터</button>'
      : '<button type="button" class="nb-btn nb-btn-primary" data-action="start-fresh">입장하고 약속 시작 →</button>' +
        '<button type="button" class="nb-btn nb-btn-yellow" data-action="open-showcase">5대 가치 먼저 보기</button>';

    return (
      '<div class="start-stage">' +
      '<div class="guideline-banner">' +
      escapeHtml(CONFIG.guidelineNotice) +
      '</div>' +
      '<div class="translucent-panel start-hero-panel">' +
      '<div class="school-row">' +
      renderCrest('') +
      '<div>' +
      '<div class="school-name-tag">' +
      escapeHtml(CONFIG.schoolName) +
      '</div>' +
      '<div style="font-size:0.95rem;font-weight:700;color:#374151;">' +
      escapeHtml(CONFIG.promiseTitle) +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="hero-headline-row">' +
      '<h1 class="hero-title">약속하고<br /><span class="hero-highlight">배지 받기!</span></h1>' +
      renderStarburst('NEW', '#FF4D8D') +
      '</div>' +
      '<div class="nb-box start-intro-card">' +
      '<h2>성수동 스타일 AI 굿즈 팝업 팩토리</h2>' +
      '<p>5대 핵심 가치를 차례대로 살펴보고 가치별 약속 3개씩 총 15개를 체크해 배지 5개를 모아 보세요. 모두 모으면 영수증·라벨 티켓 다짐서를 PNG로 내려받을 수 있습니다.</p>' +
      '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;">' +
      ctaHtml +
      '</div>' +
      '</div>' +
      '<div class="start-bottom-row">' +
      '<p class="bg-ai-credit">' +
      escapeHtml(CONFIG.backdropCredit) +
      '</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:10px;">' +
      '<button type="button" class="nb-btn nb-btn-yellow" style="padding:9px 18px;font-size:1.05rem;" data-action="open-comic-hub">만화 모아보기</button>' +
      '<button type="button" class="nb-btn nb-btn-primary" style="padding:9px 18px;font-size:1.05rem;" data-action="open-mission-hub">미션 모아보기</button>' +
      '<button type="button" class="nb-btn nb-btn-secondary" style="padding:9px 18px;font-size:1.05rem;background:#DCF5FD;" data-action="open-sticker-print">스티커 인쇄</button>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 1-2. 만화 모아보기 화면 (학생 진행/배지에 영향 없이 5편 자유 감상)           */
  /* ------------------------------------------------------------------------ */
  function renderComicHubScreen() {
    var cardsHtml = CONFIG.values
      .map(function (val, idx) {
        var cuts = val.comic && Array.isArray(val.comic.cuts) ? val.comic.cuts : [];
        var firstCut = cuts[0] || {};
        return (
          '<button type="button" class="nb-btn comic-hub-card" style="background:' +
          escapeHtml(val.lightTint) +
          ';" data-action="watch-comic-hub" data-value-idx="' +
          idx +
          '">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:6px;">' +
          '<span class="font-mono" style="font-size:0.78rem;font-weight:800;">0' +
          val.order +
          '</span>' +
          '<span class="comic-hub-cta" style="background:' +
          escapeHtml(val.color) +
          ';">바로 보기 →</span>' +
          '</div>' +
          '<div class="comic-hub-thumb">' +
          '<img src="' +
          escapeHtml(firstCut.imageUrl || '') +
          '" alt="' +
          escapeHtml(val.name) +
          ' 만화 미리보기" />' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:4px;width:100%;">' +
          '<div class="comic-hub-title">' +
          escapeHtml(val.name) +
          '</div>' +
          '<p class="comic-hub-line">' +
          escapeHtml(firstCut.dialogue || val.description) +
          '</p>' +
          '</div>' +
          '</button>'
        );
      })
      .join('');

    return (
      '<div class="stage-container" style="max-width:1280px;">' +
      '<div class="stage-head">' +
      '<div class="stage-head-plate">' +
      '<p class="stage-kicker">' +
      escapeHtml(CONFIG.schoolName) +
      ' · 배지 진행에 영향 없이 다섯 편을 골라 볼 수 있어요</p>' +
      '<h2 class="stage-title">5대 핵심 가치 만화 모아보기</h2>' +
      '</div>' +
      '</div>' +
      '<div class="comic-hub-grid">' +
      cardsHtml +
      '</div>' +
      '<div class="stage-footer">' +
      '<button type="button" class="nb-btn nb-btn-secondary" data-action="go-start">← 첫 화면으로</button>' +
      '<p class="ai-credit" style="margin:0;">' +
      escapeHtml(CONFIG.comicCreditLabel || CONFIG.aiGeneratedLabel) +
      '</p>' +
      '<div></div>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 1-3. 미션 모아보기 화면 (학생 진행/배지에 영향 없이 5개 미션 체험)           */
  /* ------------------------------------------------------------------------ */
  function renderMissionHubScreen() {
    var hubEmojiMap = {
      order: '🎯',
      dismiss: '🔔',
      rewrite: '💬',
      redact: '🔒',
      sticker: '🏷️',
    };

    var cardsHtml = CONFIG.values
      .map(function (val, idx) {
        var mission = val.mission || {};
        var heroEmoji = hubEmojiMap[mission.type] || '📱';
        return (
          '<button type="button" class="nb-btn comic-hub-card" style="background:' +
          escapeHtml(val.lightTint) +
          ';" data-action="watch-mission-hub" data-value-idx="' +
          idx +
          '">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;width:100%;gap:6px;">' +
          '<span class="font-mono" style="font-size:0.78rem;font-weight:800;">0' +
          val.order +
          '</span>' +
          '<span class="comic-hub-cta" style="background:' +
          escapeHtml(val.color) +
          ';">바로 하기 →</span>' +
          '</div>' +
          '<div class="mission-hub-preview">' +
          '<span class="mission-hub-emoji" aria-hidden="true">' +
          heroEmoji +
          '</span>' +
          '<span class="mission-hub-device">' +
          escapeHtml(mission.deviceTitle || '디벗 화면') +
          '</span>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:4px;width:100%;">' +
          '<div class="comic-hub-title">' +
          escapeHtml(val.name) +
          '</div>' +
          '<p class="comic-hub-line">' +
          escapeHtml(mission.title || val.description) +
          '</p>' +
          '</div>' +
          '</button>'
        );
      })
      .join('');

    return (
      '<div class="stage-container" style="max-width:1280px;">' +
      '<div class="stage-head">' +
      '<div class="stage-head-plate">' +
      '<p class="stage-kicker">' +
      escapeHtml(CONFIG.schoolName) +
      ' · 배지 진행에 영향 없이 다섯 미션을 골라 해 볼 수 있어요</p>' +
      '<h2 class="stage-title">5대 핵심 가치 미션 모아보기</h2>' +
      '</div>' +
      '</div>' +
      '<div class="comic-hub-grid">' +
      cardsHtml +
      '</div>' +
      '<div class="stage-footer">' +
      '<button type="button" class="nb-btn nb-btn-secondary" data-action="go-start">← 첫 화면으로</button>' +
      '<div></div>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 2-1. 4컷 만화 화면 (음성 재생 후 / 무음 시 4초 뒤 자동 진행)               */
  /* ------------------------------------------------------------------------ */
  function renderComicScreen(val) {
    var cuts = val.comic && Array.isArray(val.comic.cuts) ? val.comic.cuts : [];
    var idx = Math.max(0, Math.min(state.comicCutIndex, cuts.length - 1));
    var cut = cuts[idx] || {};

    var progressSegmentsHtml = cuts
      .map(function (_item, segIdx) {
        var isDone = state.comicStarted && segIdx < idx;
        var isActive = state.comicStarted && segIdx === idx;
        var fillClass = 'comic-progress-fill' + (isDone ? ' is-done' : '');
        var fillId = isActive ? ' id="comic-active-progress-fill"' : '';
        return (
          '<div class="comic-progress-seg">' +
          '<div' +
          fillId +
          ' class="' +
          fillClass +
          '" style="background:' +
          escapeHtml(val.color) +
          ';"></div>' +
          '</div>'
        );
      })
      .join('');

    var bubblePosClass = 'pos-' + (cut.bubblePos || 'top-left');
    var speakerBg =
      cut.speaker === '수아'
        ? '#4CC9F0'
        : cut.speaker === '선생님'
          ? '#95EE63'
          : val.color;
    var bubbleHtml =
      state.comicStarted && cut.dialogue
        ? '<div class="comic-bubble ' +
          escapeHtml(bubblePosClass) +
          '">' +
          (cut.speaker
            ? '<span class="comic-speaker-tag" style="background:' +
              escapeHtml(speakerBg) +
              ';">' +
              escapeHtml(cut.speaker) +
              '</span>'
            : '') +
          '<span class="comic-dialogue-text">' +
          escapeHtml(cut.dialogue) +
          '</span>' +
          '</div>'
        : '';

    var startGateHtml = !state.comicStarted
      ? '<div class="comic-start-gate">' +
        '<div class="comic-start-card">' +
        '<p class="font-display" style="margin:0;font-size:1.5rem;">' +
        escapeHtml(val.name) +
        ' 4컷 만화</p>' +
        '<p style="margin:0;font-size:0.98rem;font-weight:700;color:#374151;">대사 목소리를 함께 들으려면 아래 버튼을 눌러 주세요.</p>' +
        '<button type="button" class="nb-btn nb-btn-primary" style="background:' +
        escapeHtml(val.color) +
        ';" data-action="start-comic-sound">🔊 소리 켜고 보기</button>' +
        '<button type="button" class="nb-btn nb-btn-secondary" style="font-size:0.88rem;padding:7px 14px;" data-action="start-comic-muted">소리 끄고 보기</button>' +
        '</div>' +
        '</div>'
      : '';

    var hasAnyAi = cuts.some(function (c) {
      return Boolean(c.isAiGenerated || c.isAudioAiGenerated);
    });
    var creditHtml = hasAnyAi
      ? '<p class="ai-credit">' +
        escapeHtml(CONFIG.comicCreditLabel || CONFIG.aiGeneratedLabel) +
        '</p>'
      : '';

    return (
      '<div class="stage-container" style="max-width:1040px;">' +
      '<div class="stage-head">' +
      '<div class="stage-head-plate">' +
      '<p class="stage-kicker">' +
      val.order +
      '번째 가치</p>' +
      '<h2 class="stage-title"><span class="value-pill-tag" style="background:' +
      escapeHtml(val.color) +
      ';">' +
      escapeHtml(val.name) +
      '</span>4컷 만화</h2>' +
      '</div>' +
      '</div>' +
      '<div class="comic-stage">' +
      '<div class="comic-progress-track" aria-label="만화 진행 바">' +
      progressSegmentsHtml +
      '</div>' +
      '<div class="comic-frame-wrap">' +
      '<img class="comic-frame-img" src="' +
      escapeHtml(cut.imageUrl || '') +
      '" alt="' +
      escapeHtml(val.name) +
      ' 만화" />' +
      bubbleHtml +
      startGateHtml +
      '</div>' +
      creditHtml +
      '</div>' +
      '<div class="stage-footer">' +
      '<button type="button" class="nb-btn nb-btn-secondary" data-action="prev-step">← 이전</button>' +
      '<div></div>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 2-2. 가치 설명 화면                                                       */
  /* ------------------------------------------------------------------------ */
  function renderExplainScreen(val) {
    var nextStep = getNextStepInValue(val, 'explain');
    var nextLabel = nextStep === 'mission' ? '다음: 상황 미션 →' : '다음: 약속 체크 →';

    return (
      '<div class="stage-container" style="max-width:1040px;">' +
      '<div class="stage-head">' +
      '<div class="stage-head-plate">' +
      '<p class="stage-kicker">' +
      val.order +
      '번째 가치 · 핵심 가치 설명</p>' +
      '<h2 class="stage-title">' +
      escapeHtml(val.name) +
      '이란 무엇일까요?</h2>' +
      '</div>' +
      '</div>' +
      '<div class="nb-box-lg explain-card" style="background:' +
      escapeHtml(val.color) +
      ';">' +
      '<div class="explain-top">' +
      '<div style="display:flex;align-items:center;gap:12px;">' +
      '<span class="explain-num">0' +
      val.order +
      '</span>' +
      '<span class="font-display" style="font-size:clamp(2rem,4vw,3.1rem);">' +
      escapeHtml(val.name) +
      '</span>' +
      '</div>' +
      renderBadgeSlot(val, '', true, true) +
      '</div>' +
      '<div class="explain-body-box">' +
      '<p class="explain-body-text">' +
      escapeHtml(val.description) +
      '</p>' +
      '</div>' +
      '</div>' +
      '<div class="stage-footer">' +
      '<button type="button" class="nb-btn nb-btn-secondary" data-action="prev-step">← 이전</button>' +
      '<button type="button" class="nb-btn nb-btn-primary" style="background:' +
      escapeHtml(val.color) +
      ';" data-action="next-step">' +
      nextLabel +
      '</button>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 2-3. 상황 미션 화면 (디벗 화면 5가지 인터랙션)                             */
  /* ------------------------------------------------------------------------ */
  function getMissionStore() {
    return state.missionPreviewMode ? state.previewMissionAnswers : state.missionAnswers;
  }

  function getMissionState(val) {
    var store = getMissionStore();
    var existing = store[val.id];
    if (!existing || typeof existing !== 'object') {
      existing = {
        orderPicked: [],
        actedIds: {},
        feedbackType: '',
        lastWrongId: '',
        shakeNonce: 0,
        completed: false,
      };
      store[val.id] = existing;
    }
    return existing;
  }

  function computeMissionCompleted(mission, mState) {
    var items = Array.isArray(mission.items) ? mission.items : [];
    if (mission.type === 'order') {
      return mState.orderPicked.length === items.length && items.length > 0;
    }
    var targets = items.filter(function (it) {
      return Boolean(it.shouldAct);
    });
    return (
      targets.length > 0 &&
      targets.every(function (it) {
        return Boolean(mState.actedIds[it.id]);
      })
    );
  }

  function renderMissionScreen(val) {
    var mission = val.mission;
    var items = Array.isArray(mission.items) ? mission.items : [];
    var mState = getMissionState(val);
    var completed = computeMissionCompleted(mission, mState);
    mState.completed = completed;

    var hasInteraction = false;
    var stepTrackHtml = '';
    var idlePromptHtml = '';

    if (mission.type === 'order') {
      var nextNum = mState.orderPicked.length + 1;
      hasInteraction = mState.orderPicked.length > 0;
      stepTrackHtml = items
        .map(function (_item, idx) {
          var stepNum = idx + 1;
          var isDone = idx < mState.orderPicked.length;
          var isCurrent = !completed && stepNum === nextNum;
          return (
            '<span class="divot-seq-pill ' +
            (isDone ? 'is-done' : isCurrent ? 'is-current' : '') +
            '" style="' +
            (isDone
              ? 'background:' + escapeHtml(val.color) + ';'
              : isCurrent
                ? 'background:' + escapeHtml(val.lightTint) + ';'
                : '') +
            '">' +
            (isDone ? '✓ ' + stepNum + '번' : isCurrent ? '지금 ' + stepNum + '번' : stepNum + '번') +
            '</span>'
          );
        })
        .join('');
      idlePromptHtml =
        '👆 지금 누를 순서: <strong>' + nextNum + '번 할 일</strong>을 위 디벗 화면에서 눌러 보세요.';
    } else {
      var targets = items.filter(function (it) {
        return Boolean(it.shouldAct);
      });
      var doneCount = targets.filter(function (it) {
        return Boolean(mState.actedIds[it.id]);
      }).length;
      hasInteraction = doneCount > 0;
      var undonePillMap = {
        dismiss: '방해 알림',
        rewrite: '고칠 말풍선',
        redact: '가릴 정보',
        sticker: '붙일 카드',
      };
      var donePillMap = {
        dismiss: '✓ 닫음',
        rewrite: '✓ 고침',
        redact: '✓ 가림',
        sticker: '✓ 스티커',
      };
      var undonePillLabel = undonePillMap[mission.type] || '할 일';
      var donePillLabel = donePillMap[mission.type] || '✓ 완료';
      stepTrackHtml = targets
        .map(function (_t, idx) {
          var isDone = idx < doneCount;
          return (
            '<span class="divot-seq-pill ' +
            (isDone ? 'is-done' : '') +
            '" style="' +
            (isDone ? 'background:' + escapeHtml(val.color) + ';' : '') +
            '">' +
            (isDone ? donePillLabel : undonePillLabel) +
            '</span>'
          );
        })
        .join('');

      var verbHintMap = {
        dismiss: '방해되는 알림만 오른쪽 <strong>✕ 닫기</strong>를 눌러 보세요.',
        rewrite: '바꿔야 할 <strong>말풍선</strong>을 위 디벗 채팅방에서 눌러 보세요.',
        redact: '가려야 할 <strong>개인·민감정보</strong>를 위 디벗 입력창에서 눌러 보세요.',
        sticker: '출처·AI 표기가 필요한 <strong>카드</strong>를 눌러 스티커를 붙여 보세요.',
      };
      idlePromptHtml =
        '👆 ' + (verbHintMap[mission.type] || '위 디벗 화면에서 알맞은 항목을 눌러 보세요.');
    }

    var bodyHtml = '<div class="divot-seq-bar" style="grid-template-columns:repeat(' +
      (mission.type === 'order'
        ? items.length
        : Math.max(
            1,
            items.filter(function (it) {
              return Boolean(it.shouldAct);
            }).length,
          )) +
      ', 1fr);" aria-label="미션 진행 상태">' +
      stepTrackHtml +
      '</div>';

    if (mission.type === 'order') {
      bodyHtml +=
        '<div class="divot-order-grid">' +
        items
          .map(function (item) {
            var pickedIndex = mState.orderPicked.indexOf(item.id);
            var isPicked = pickedIndex !== -1;
            var isWrong = !isPicked && mState.feedbackType === 'hint' && mState.lastWrongId === item.id;
            return (
              '<button type="button" class="nb-btn divot-order-card ' +
              (isPicked ? 'is-done' : '') +
              (isWrong ? ' is-wrong' : '') +
              '" style="' +
              (isPicked ? 'background:' + escapeHtml(val.color) + ';' : '') +
              '" data-action="mission-order-pick" data-item-id="' +
              escapeHtml(item.id) +
              '" ' +
              (isWrong ? 'data-shake-nonce="' + String(mState.shakeNonce || 0) + '"' : '') +
              ' ' +
              (isPicked ? 'disabled' : '') +
              '>' +
              '<span class="divot-step-num" style="' +
              (isPicked ? 'background:#FFFFFF;' : '') +
              '">' +
              (isPicked ? String(pickedIndex + 1) : '?') +
              '</span>' +
              '<span class="divot-item-emoji" aria-hidden="true">' +
              escapeHtml(item.emoji || '') +
              '</span>' +
              '<span class="divot-item-text">' +
              escapeHtml(item.text) +
              '</span>' +
              '<span class="divot-state-label">' +
              (isPicked ? '✓ ' + (pickedIndex + 1) + '번 완료' : '누르기') +
              '</span>' +
              '</button>'
            );
          })
          .join('') +
        '</div>';
    } else if (mission.type === 'dismiss') {
      bodyHtml +=
        '<div class="divot-notif-list">' +
        items
          .map(function (item) {
            var isDismissed = Boolean(mState.actedIds[item.id]);
            var isWrong = !isDismissed && mState.feedbackType === 'hint' && mState.lastWrongId === item.id;
            if (isDismissed) {
              return (
                '<div class="divot-notif-row is-dismissed" style="background:' +
                escapeHtml(val.lightTint) +
                ';">' +
                '<span class="divot-item-emoji" aria-hidden="true">' +
                escapeHtml(item.emoji || '') +
                '</span>' +
                '<span class="divot-notif-dismissed-text">' +
                escapeHtml(item.label) +
                ' — 닫힘</span>' +
                '<span class="divot-state-label" style="background:' +
                escapeHtml(val.color) +
                ';">✓ 닫힘 완료</span>' +
                '</div>'
              );
            }
            return (
              '<div class="divot-notif-row' +
              (isWrong ? ' is-wrong' : '') +
              '" ' +
              (isWrong ? 'data-shake-nonce="' + String(mState.shakeNonce || 0) + '"' : '') +
              '>' +
              '<div class="divot-notif-info">' +
              '<span class="divot-item-emoji" aria-hidden="true">' +
              escapeHtml(item.emoji || '') +
              '</span>' +
              '<div style="min-width:0;">' +
              '<div class="divot-notif-title">' +
              escapeHtml(item.label || '') +
              '</div>' +
              '<div class="divot-notif-desc">' +
              escapeHtml(item.text) +
              '</div>' +
              '</div>' +
              '</div>' +
              '<button type="button" class="nb-btn divot-close-btn" data-action="mission-toggle-item" data-item-id="' +
              escapeHtml(item.id) +
              '" aria-label="' +
              escapeHtml((item.label || item.text) + ' 알림 닫기') +
              '">✕ 닫기</button>' +
              '</div>'
            );
          })
          .join('') +
        '</div>';
    } else if (mission.type === 'rewrite') {
      bodyHtml +=
        '<div class="divot-chat-list">' +
        items
          .map(function (item) {
            var isFixed = Boolean(mState.actedIds[item.id]);
            var isWrong = !isFixed && mState.feedbackType === 'hint' && mState.lastWrongId === item.id;
            return (
              '<button type="button" class="nb-btn divot-chat-row ' +
              (isFixed ? 'is-done' : '') +
              (isWrong ? ' is-wrong' : '') +
              '" style="' +
              (isFixed ? 'background:#DCFCE7;' : '') +
              '" data-action="mission-toggle-item" data-item-id="' +
              escapeHtml(item.id) +
              '" ' +
              (isWrong ? 'data-shake-nonce="' + String(mState.shakeNonce || 0) + '"' : '') +
              ' ' +
              (isFixed ? 'disabled' : '') +
              '>' +
              '<span class="divot-chat-sender" style="' +
              (isFixed ? 'background:' + escapeHtml(val.color) + ';' : '') +
              '">' +
              escapeHtml(item.sender || '') +
              '</span>' +
              '<span class="divot-item-emoji" aria-hidden="true">' +
              (isFixed ? '🤝' : escapeHtml(item.emoji || '')) +
              '</span>' +
              '<span class="divot-item-text">“' +
              escapeHtml(isFixed ? item.rewritten : item.text) +
              '”</span>' +
              '<span class="divot-state-label" style="' +
              (isFixed ? 'background:' + escapeHtml(val.color) + ';' : '') +
              '">' +
              (isFixed ? '✓ 고침 완료' : '눌러서 고치기') +
              '</span>' +
              '</button>'
            );
          })
          .join('') +
        '</div>';
    } else if (mission.type === 'redact') {
      bodyHtml +=
        '<div class="divot-prompt-box">' +
        '<div class="divot-prompt-header">' +
        '<span>AI에게 보낼 질문 내용</span>' +
        '<span class="divot-prompt-status" style="' +
        (completed ? 'background:' + escapeHtml(val.color) + ';' : '') +
        '">' +
        (completed ? '🔒 개인정보 가림 완료' : '전송 전 점검 중') +
        '</span>' +
        '</div>' +
        '<div class="divot-redact-list">' +
        items
          .map(function (item) {
            var isMasked = Boolean(mState.actedIds[item.id]);
            var isWrong = !isMasked && mState.feedbackType === 'hint' && mState.lastWrongId === item.id;
            return (
              '<button type="button" class="nb-btn divot-redact-chip ' +
              (isMasked ? 'is-masked' : '') +
              (isWrong ? ' is-wrong' : '') +
              '" data-action="mission-toggle-item" data-item-id="' +
              escapeHtml(item.id) +
              '" ' +
              (isWrong ? 'data-shake-nonce="' + String(mState.shakeNonce || 0) + '"' : '') +
              ' ' +
              (isMasked ? 'disabled' : '') +
              '>' +
              '<span class="divot-item-emoji" aria-hidden="true">' +
              (isMasked ? '🔒' : escapeHtml(item.emoji || '')) +
              '</span>' +
              '<span class="divot-item-text">' +
              (isMasked
                ? '████ [' + escapeHtml(item.redactedLabel || '개인정보 가림') + ']'
                : escapeHtml(item.text)) +
              '</span>' +
              '<span class="divot-state-label" style="' +
              (isMasked ? 'background:' + escapeHtml(val.color) + ';' : '') +
              '">' +
              (isMasked ? '✓ 가림 완료' : '눌러서 가리기') +
              '</span>' +
              '</button>'
            );
          })
          .join('') +
        '</div>' +
        '</div>';
    } else if (mission.type === 'sticker') {
      bodyHtml +=
        '<div class="divot-sticker-grid">' +
        items
          .map(function (item) {
            var isStamped = Boolean(mState.actedIds[item.id]);
            var isWrong = !isStamped && mState.feedbackType === 'hint' && mState.lastWrongId === item.id;
            return (
              '<button type="button" class="nb-btn divot-sticker-card ' +
              (isStamped ? 'is-done' : '') +
              (isWrong ? ' is-wrong' : '') +
              '" style="' +
              (isStamped ? 'background:' + escapeHtml(val.lightTint) + ';' : '') +
              '" data-action="mission-toggle-item" data-item-id="' +
              escapeHtml(item.id) +
              '" ' +
              (isWrong ? 'data-shake-nonce="' + String(mState.shakeNonce || 0) + '"' : '') +
              ' ' +
              (isStamped ? 'disabled' : '') +
              '>' +
              '<div class="divot-sticker-top">' +
              '<span class="divot-item-emoji" aria-hidden="true">' +
              escapeHtml(item.emoji || '') +
              '</span>' +
              '<span class="divot-item-text">' +
              escapeHtml(item.text) +
              '</span>' +
              '</div>' +
              '<div class="divot-sticker-stamp" style="' +
              (isStamped ? 'background:' + escapeHtml(val.color) + ';' : '') +
              '">' +
              (isStamped ? escapeHtml(item.stickerText || '🏷️ 출처·AI 표기') : '＋ 표기 스티커 붙이기') +
              '</div>' +
              '</button>'
            );
          })
          .join('') +
        '</div>';
    }

    var nextCtaHtml = state.missionPreviewMode
      ? '<button type="button" class="nb-btn nb-btn-primary" style="background:' +
        escapeHtml(val.color) +
        ';" data-action="open-mission-hub">미션 목록으로 →</button>'
      : '<button type="button" class="nb-btn nb-btn-primary" style="background:' +
        escapeHtml(val.color) +
        ';" data-action="next-step">약속 보러 가기 →</button>';

    var resultHtml = '';
    if (completed) {
      resultHtml =
        '<div class="nb-box mission-result-card is-success">' +
        '<div class="mission-result-copy">' +
        '<div class="mission-result-badge">🎉 미션 완료!</div>' +
        '<p class="mission-result-text">' +
        escapeHtml(mission.takeaway) +
        '</p>' +
        '</div>' +
        nextCtaHtml +
        '</div>';
    } else if (mState.feedbackType === 'hint') {
      resultHtml =
        '<div class="nb-box mission-result-card is-hint">' +
        '<p class="mission-result-text">💡 <strong>힌트:</strong> ' +
        escapeHtml(mission.hint) +
        '</p>' +
        '</div>';
    } else {
      resultHtml =
        '<div class="nb-box mission-result-card">' +
        '<p class="mission-result-text">' +
        idlePromptHtml +
        '</p>' +
        '</div>';
    }

    return (
      '<div class="stage-container is-mission" style="max-width:1060px;">' +
      '<div class="stage-head">' +
      '<div class="stage-head-plate">' +
      '<p class="stage-kicker">' +
      val.order +
      '번째 가치 · ' +
      escapeHtml(val.name) +
      '</p>' +
      '<h2 class="stage-title"><span class="value-pill-tag" style="background:' +
      escapeHtml(val.color) +
      ';">미션</span>' +
      escapeHtml(mission.title || '') +
      '</h2>' +
      '</div>' +
      '</div>' +
      '<div class="mission-stage">' +
      '<div class="nb-box-sm mission-guide-bar" style="background:' +
      escapeHtml(val.lightTint) +
      ';">' +
      '<p class="mission-situation-text">' +
      escapeHtml(mission.situation) +
      '</p>' +
      '<p class="mission-instruction-text">' +
      escapeHtml(mission.instruction) +
      '</p>' +
      '</div>' +
      '<div class="nb-box-lg divot-shell">' +
      '<div class="divot-topbar">' +
      '<span class="divot-device-title">📱 ' +
      escapeHtml(mission.deviceTitle || '디벗 화면') +
      '</span>' +
      (hasInteraction
        ? '<button type="button" class="nb-btn divot-reset-btn" data-action="mission-reset">다시 하기</button>'
        : '') +
      '</div>' +
      '<div class="divot-body">' +
      bodyHtml +
      '</div>' +
      '</div>' +
      resultHtml +
      '</div>' +
      '<div class="stage-footer">' +
      '<button type="button" class="nb-btn nb-btn-secondary" data-action="prev-step">← 이전</button>' +
      '<div></div>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 2-4. 약속 체크 화면 (가치마다 약속 자리 3개)                               */
  /* ------------------------------------------------------------------------ */
  function renderPledgeScreen(val) {
    var checkedMap = state.checkedPledges[val.id] || {};
    var allChecked = val.pledges.every(function (_p, idx) {
      return Boolean(checkedMap[idx]);
    });

    var itemsHtml = val.pledges
      .map(function (pledgeItem, idx) {
        var isChecked = Boolean(checkedMap[idx]);
        var pText = getPledgeText(pledgeItem);
        var pSource = getPledgeSource(pledgeItem);
        return (
          '<button type="button" class="nb-btn pledge-item-btn ' +
          (isChecked ? 'checked' : '') +
          '" data-action="toggle-pledge" data-pledge-idx="' +
          idx +
          '">' +
          '<span class="pledge-checkbox" style="' +
          (isChecked ? 'background:' + escapeHtml(val.color) + ';' : '') +
          '">' +
          (isChecked ? '✓' : '') +
          '</span>' +
          '<div style="display:flex;flex-direction:column;">' +
          '<span class="pledge-text">' +
          (idx + 1) +
          '. ' +
          escapeHtml(pText) +
          '</span>' +
          (pSource ? '<span class="pledge-source">' + escapeHtml(pSource) + '</span>' : '') +
          '</div>' +
          '</button>'
        );
      })
      .join('');

    return (
      '<div class="stage-container" style="max-width:1040px;">' +
      '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;" class="stage-head">' +
      '<div class="stage-head-plate">' +
      '<p class="stage-kicker">' +
      val.order +
      '번째 가치 · 약속 체크 (3개 모두 체크 시 배지 획득)</p>' +
      '<h2 class="stage-title"><span class="value-pill-tag" style="background:' +
      escapeHtml(val.color) +
      ';">' +
      escapeHtml(val.name) +
      '</span>약속하고 배지 받기!</h2>' +
      '</div>' +
      '<button type="button" class="nb-btn nb-btn-secondary" data-action="check-all-pledges">' +
      (allChecked ? '모두 체크 완료' : '3개 한 번에 체크') +
      '</button>' +
      '</div>' +
      '<div class="nb-box-lg pledge-card" style="background:' +
      escapeHtml(val.color) +
      ';">' +
      itemsHtml +
      '</div>' +
      '<div class="stage-footer">' +
      '<button type="button" class="nb-btn nb-btn-secondary" data-action="prev-step">← 이전</button>' +
      '<button type="button" class="nb-btn nb-btn-primary" style="background:' +
      escapeHtml(val.color) +
      ';" data-action="complete-pledge" ' +
      (allChecked ? '' : 'disabled') +
      '>약속하기 → 배지 받기</button>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 2-5. 배지 획득 연출 (한정판 스티커가 기울어져 찰싹 붙는 연출)                */
  /* ------------------------------------------------------------------------ */
  function renderBadgeRevealScreen(val) {
    return (
      '<div class="reveal-wrap">' +
      '<div class="nb-box-lg reveal-card" style="background:' +
      escapeHtml(val.lightTint) +
      ';">' +
      '<div style="position:absolute;top:16px;right:20px;">' +
      renderStarburst('GET!', val.color) +
      '</div>' +
      '<p class="font-mono" style="margin:0;font-weight:700;font-size:0.95rem;color:#374151;">' +
      escapeHtml(val.badgeCode) +
      ' · STICKER UNLOCKED (' +
      state.earnedBadges.length +
      '/5)</p>' +
      '<div class="sticker-mat">' +
      '<div class="animate-sticker-slap">' +
      renderBadgeSlot(val, 'large', true, false) +
      '</div>' +
      '</div>' +
      renderBadgeCredit(val.isBadgeAiGenerated) +
      '<div>' +
      '<h2 class="font-display" style="margin:0;font-size:clamp(2rem,4vw,3.1rem);">「' +
      escapeHtml(val.name) +
      '」 배지 찰싹 획득!</h2>' +
      '<p style="margin:6px 0 0;font-size:1.1rem;font-weight:700;color:#374151;">' +
      escapeHtml(val.badgeName) +
      ' 배지가 내 굿즈 진열대에 추가되었습니다.</p>' +
      '</div>' +
      '<button type="button" class="nb-btn nb-btn-yellow" style="background:' +
      escapeHtml(val.color) +
      ';" data-action="open-showcase">내 굿즈 진열대 확인하기 →</button>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 2-6. 가치를 고르는 화면 & 대형 굿즈 진열대 (그림 속 5개 진열대 자리 배치)       */
  /* ------------------------------------------------------------------------ */
  function renderShowcaseScreen() {
    var allCollected = state.earnedBadges.length === CONFIG.values.length;

    // 다음으로 진행할 첫 미획득 가치 찾기
    var nextPendingIndex = -1;
    for (var i = 0; i < CONFIG.values.length; i++) {
      if (state.earnedBadges.indexOf(CONFIG.values[i].id) === -1) {
        nextPendingIndex = i;
        break;
      }
    }
    var nextVal = nextPendingIndex !== -1 ? CONFIG.values[nextPendingIndex] : null;

    var stationButtonsHtml = CONFIG.values
      .map(function (val, idx) {
        var isEarned = state.earnedBadges.indexOf(val.id) !== -1;
        var spot = val.spot || { x: 20 + idx * 15, y: 50 };
        var bgStyle = isEarned ? 'background:' + val.lightTint + ';' : 'background:#F3F4F6;';

        return (
          '<button type="button" class="station-btn ' +
          (isEarned ? '' : 'is-unearned') +
          '" style="left:' +
          spot.x +
          '%;top:' +
          spot.y +
          '%;' +
          bgStyle +
          '" data-action="open-value-station" data-value-idx="' +
          idx +
          '">' +
          '<div style="width:100%;display:flex;justify-content:space-between;font-size:0.72rem;font-weight:700;" class="font-mono">' +
          '<span>0' +
          val.order +
          '</span>' +
          '<span>' +
          (isEarned ? '완료' : '미획득') +
          '</span>' +
          '</div>' +
          renderBadgeSlot(val, 'station', isEarned, true) +
          '<div class="station-title">' +
          escapeHtml(val.name) +
          '</div>' +
          '<span class="station-status" style="' +
          (isEarned ? 'background:' + escapeHtml(val.color) + ';' : '') +
          '">' +
          (isEarned ? '획득 완료 · 다시 보기' : '눌러서 시작') +
          '</span>' +
          '</button>'
        );
      })
      .join('');

    var ctaHtml = allCollected
      ? '<button type="button" class="nb-btn nb-btn-primary" data-action="go-certificate">5개 완성! 다짐서 티켓 발급 →</button>'
      : '<button type="button" class="nb-btn nb-btn-yellow" data-action="open-value-station" data-value-idx="' +
        nextPendingIndex +
        '">다음 가치: ' +
        nextVal.order +
        '. ' +
        escapeHtml(nextVal.name) +
        ' →</button>';

    return (
      '<div class="showcase-shell">' +
      '<div class="showcase-top-bar">' +
      '<div class="stage-head-plate">' +
      '<p class="stage-kicker">' +
      escapeHtml(CONFIG.schoolName) +
      ' · 가치를 골라 눌러 보세요 (미획득 배지는 흑백)</p>' +
      '<h2 class="stage-title">모은 배지 (' +
      state.earnedBadges.length +
      ' / 5)</h2>' +
      '</div>' +
      '<span class="nb-box-sm font-mono translucent-white" style="padding:8px 14px;font-weight:700;">' +
      (allCollected ? 'ALL 5 COLLECTED!' : 5 - state.earnedBadges.length + '개 남음') +
      '</span>' +
      '</div>' +
      '<div class="stations-cover-frame">' +
      stationButtonsHtml +
      '</div>' +
      '<div class="nb-box-sm showcase-bottom-bar">' +
      '<span style="font-weight:800;font-size:0.95rem;">팝업 팩토리 진열대 위 5개 가치 중 하나를 직접 선택하거나 순서대로 이어갈 수 있습니다.</span>' +
      ctaHtml +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* 3. 다짐서 작성 및 영수증·라벨 티켓 미리보기 화면                             */
  /* ------------------------------------------------------------------------ */
  function renderCertificateScreen() {
    var dateLabel = getTodayLabel();
    var serialCode = getSerialCode();
    var canDownload = state.studentName.trim().length > 0 && state.signatureDataUrl.length > 0;

    var ticketBadgesHtml = CONFIG.values
      .map(function (val) {
        return (
          '<div style="display:flex;flex-direction:column;align-items:center;gap:2px;">' +
          renderBadgeSlot(val, 'ticket', true, false) +
          '<span class="font-display" style="font-size:11px;">' +
          escapeHtml(val.name) +
          '</span>' +
          '</div>'
        );
      })
      .join('');

    var checklistRowsHtml = CONFIG.values
      .map(function (val) {
        var linesHtml = val.pledges
          .map(function (pledgeItem, idx) {
            return (
              '<div class="ticket-pledge-line">' +
              '<span class="ticket-check-sq">✓</span>' +
              '<span>' +
              (idx + 1) +
              '. ' +
              escapeHtml(getPledgeText(pledgeItem)) +
              '</span>' +
              '</div>'
            );
          })
          .join('');

        return (
          '<div class="ticket-value-row" style="background:' +
          escapeHtml(val.lightTint) +
          ';">' +
          '<div class="ticket-value-label" style="background:' +
          escapeHtml(val.color) +
          ';">' +
          '<span class="font-display" style="font-size:0.95rem;line-height:1;">' +
          val.order +
          '. ' +
          escapeHtml(val.name) +
          '</span>' +
          '<span class="font-mono" style="font-size:9px;font-weight:700;margin-top:2px;">' +
          escapeHtml(val.badgeCode) +
          '</span>' +
          '</div>' +
          '<div class="ticket-value-pledges">' +
          linesHtml +
          '</div>' +
          '</div>'
        );
      })
      .join('');

    return (
      '<div class="cert-layout">' +
      '<div class="nb-box cert-form">' +
      '<div style="display:flex;flex-direction:column;gap:8px;">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #0D0D0D;padding-bottom:6px;">' +
      '<h2 class="font-display" style="margin:0;font-size:1.55rem;">다짐서 티켓 발급</h2>' +
      '<button type="button" class="nb-btn" style="padding:4px 10px;font-size:0.8rem;font-weight:700;" data-action="open-showcase">← 진열대</button>' +
      '</div>' +
      '<div class="form-field">' +
      '<label class="form-label" for="student-name-input">학년·반 또는 이름</label>' +
      '<input id="student-name-input" class="nb-input" type="text" maxlength="24" placeholder="예: 2학년 3반 김영파" value="' +
      escapeHtml(state.studentName) +
      '" />' +
      '</div>' +
      '<div class="form-field">' +
      '<label class="form-label" for="pledge-quote-input">나의 다짐 문구</label>' +
      '<textarea id="pledge-quote-input" class="nb-input nb-textarea" rows="2" maxlength="95">' +
      escapeHtml(state.pledgeQuote) +
      '</textarea>' +
      '</div>' +
      '<div class="form-field">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;">' +
      '<span class="form-label">자필 서명 (터치 · 마우스)</span>' +
      '<button type="button" class="nb-btn" style="padding:2px 8px;font-size:0.75rem;font-weight:700;" data-action="clear-signature">지우기</button>' +
      '</div>' +
      '<div class="sig-box">' +
      '<span id="sig-placeholder" class="sig-placeholder" style="display:' +
      (state.signatureDataUrl ? 'none' : 'flex') +
      ';">이곳에 직접 서명해 주세요</span>' +
      '<canvas id="signature-canvas" class="sig-canvas" width="640" height="220"></canvas>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px;">' +
      '<div id="cert-hint" style="font-size:0.76rem;font-weight:800;border:2px solid #0D0D0D;background:' +
      (state.exportMessage ? '#DCFCE7' : '#FFFFFF') +
      ';padding:5px 8px;display:' +
      (!canDownload || state.exportMessage ? 'block' : 'none') +
      ';">' +
      escapeHtml(
        state.exportMessage || '이름 입력과 자필 서명을 완료하면 PNG 내려받기가 열립니다.',
      ) +
      '</div>' +
      '<div style="display:flex;gap:8px;">' +
      '<button id="btn-download-png" type="button" class="nb-btn nb-btn-primary" style="flex:1;padding:10px 14px;font-size:1.3rem;" data-action="download-png" ' +
      (canDownload ? '' : 'disabled') +
      '>티켓 PNG 내려받기 ↓</button>' +
      '<button type="button" class="nb-btn nb-btn-secondary" style="padding:10px 12px;" data-action="ask-reset">초기화</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      /* Right Ticket Preview */
      '<div class="nb-box-lg ticket-preview">' +
      '<div class="ticket-banner">' +
      '<span class="font-display" style="font-size:1.15rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' +
      escapeHtml(CONFIG.schoolName) +
      ' · ' +
      escapeHtml(CONFIG.promiseTitle) +
      '</span>' +
      '<span class="font-mono" style="color:#95EE63;font-size:0.8rem;font-weight:700;white-space:nowrap;">' +
      serialCode +
      ' · ' +
      dateLabel +
      '</span>' +
      '</div>' +
      '<div class="ticket-body">' +
      '<div class="ticket-stub-left">' +
      '<div style="display:flex;align-items:center;gap:10px;background:#22C58B;border:2.5px solid #0D0D0D;padding:6px 10px;">' +
      renderCrest('') +
      '<div style="min-width:0;">' +
      '<div style="font-size:0.75rem;font-weight:800;">' +
      escapeHtml(CONFIG.schoolName) +
      '</div>' +
      '<div class="font-display" style="font-size:1.25rem;line-height:1.1;">' +
      escapeHtml(CONFIG.promiseTitle) +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div style="background:#FFFFFF;border:2px solid #0D0D0D;padding:6px 10px;">' +
      '<p id="preview-quote" style="margin:0;font-size:0.82rem;font-weight:700;line-height:1.3;">“' +
      escapeHtml(state.pledgeQuote || CONFIG.defaultPledgeQuote) +
      '”</p>' +
      '</div>' +
      '<div style="background:#FFFFFF;border:2px solid #0D0D0D;padding:6px 8px;">' +
      '<div style="display:flex;justify-content:space-between;margin-bottom:4px;">' +
      '<span class="font-display" style="font-size:0.85rem;">모은 배지 5종</span>' +
      '<span class="font-mono" style="font-size:0.7rem;font-weight:700;">5/5 PASS</span>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:4px;justify-items:center;">' +
      ticketBadgesHtml +
      '</div>' +
      renderBadgeCredit(true) +
      '</div>' +
      '<div style="background:#FFD426;border:2px solid #0D0D0D;padding:8px;display:flex;gap:8px;align-items:center;">' +
      '<div style="flex:1;min-width:0;">' +
      '<div class="font-display" style="font-size:0.75rem;">다짐자 · 날짜</div>' +
      '<div id="preview-name" style="background:#FFFFFF;border:2px solid #0D0D0D;padding:3px 6px;font-weight:900;font-size:0.9rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' +
      escapeHtml(state.studentName || '이름 입력 대기') +
      '</div>' +
      '<div class="font-mono" style="font-size:0.7rem;font-weight:700;margin-top:3px;">' +
      dateLabel +
      '</div>' +
      '</div>' +
      '<div style="width:116px;flex-shrink:0;">' +
      '<div class="font-display" style="font-size:0.75rem;">자필 서명</div>' +
      '<div style="background:#FFFFFF;border:2px solid #0D0D0D;height:50px;display:flex;align-items:center;justify-content:center;overflow:hidden;">' +
      '<img id="preview-signature-img" alt="서명 미리보기" style="width:100%;height:100%;object-fit:contain;display:' +
      (state.signatureDataUrl ? 'block' : 'none') +
      ';" src="' +
      escapeHtml(state.signatureDataUrl) +
      '" />' +
      '<span id="preview-signature-empty" style="font-size:0.7rem;font-weight:700;color:#9CA3AF;display:' +
      (state.signatureDataUrl ? 'none' : 'inline') +
      ';">서명 대기</span>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div style="text-align:center;">' +
      '<div class="barcode-strip"></div>' +
      '<span class="font-mono" style="font-size:10px;font-weight:700;">' +
      serialCode +
      ' · 15 PLEDGES CHECKED</span>' +
      '</div>' +
      '</div>' +
      '<div class="ticket-stub-right">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;">' +
      '<span class="font-display" style="font-size:1.05rem;">가치별 15개 약속 전체</span>' +
      '<span class="font-mono" style="font-size:0.72rem;font-weight:700;">15 / 15 CHECKED</span>' +
      '</div>' +
      '<div class="ticket-checklist-grid">' +
      checklistRowsHtml +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------ */
  /* Canvas 2D PNG 영수증 티켓 생성 및 다운로드                                   */
  /* ------------------------------------------------------------------------ */
  function wrapCanvasText(ctx, text, maxWidth) {
    var words = String(text || '').split(' ');
    var lines = [];
    var current = '';
    for (var i = 0; i < words.length; i++) {
      var word = words[i];
      var test = current ? current + ' ' + word : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function loadImageSafe(src) {
    return new Promise(function (resolve) {
      if (!src) {
        resolve(null);
        return;
      }
      var img = new Image();
      img.onload = function () {
        resolve(img);
      };
      img.onerror = function () {
        resolve(null);
      };
      img.src = src;
    });
  }

  async function exportTicketPng() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    var crestImg = await loadImageSafe(CONFIG.crestImageUrl);
    var sigImg = await loadImageSafe(state.signatureDataUrl);
    var badgeImgs = await Promise.all(
      CONFIG.values.map(function (v) {
        return loadImageSafe(v.badgeImageUrl);
      }),
    );

    var width = 1800;
    var height = 1140;
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var dateLabel = getTodayLabel();
    var serialCode = getSerialCode();

    ctx.fillStyle = '#FAF6EA';
    ctx.fillRect(0, 0, width, height);

    var tx = 44;
    var ty = 44;
    var tw = width - 98;
    var th = height - 98;
    var splitX = tx + 660;

    ctx.fillStyle = '#0D0D0D';
    ctx.fillRect(tx + 12, ty + 12, tw, th);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tx, ty, tw, th);
    ctx.strokeStyle = '#0D0D0D';
    ctx.lineWidth = 5;
    ctx.strokeRect(tx, ty, tw, th);

    var bannerH = 82;
    ctx.fillStyle = '#0D0D0D';
    ctx.fillRect(tx, ty, tw, bannerH);

    ctx.fillStyle = '#FFD426';
    ctx.font = '700 31px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      CONFIG.schoolName + ' · ' + CONFIG.promiseTitle + ' // 공식 다짐 영수증 티켓',
      tx + 28,
      ty + bannerH / 2 + 2,
    );

    ctx.fillStyle = '#95EE63';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('NO. ' + serialCode + ' · ' + dateLabel, tx + tw - 28, ty + bannerH / 2 + 2);

    ctx.save();
    ctx.strokeStyle = '#0D0D0D';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(splitX, ty + bannerH + 14);
    ctx.lineTo(splitX, ty + th - 14);
    ctx.stroke();
    ctx.restore();

    var lx = tx + 32;
    var lw = splitX - tx - 64;
    var curY = ty + bannerH + 28;

    ctx.fillStyle = '#22C58B';
    ctx.fillRect(lx, curY, lw, 108);
    ctx.strokeStyle = '#0D0D0D';
    ctx.lineWidth = 4;
    ctx.strokeRect(lx, curY, lw, 108);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(lx + 14, curY + 14, 80, 80);
    ctx.lineWidth = 3;
    ctx.strokeRect(lx + 14, curY + 14, 80, 80);
    if (crestImg) {
      ctx.drawImage(crestImg, lx + 16, curY + 16, 76, 76);
    } else {
      ctx.fillStyle = '#374151';
      ctx.font = '700 13px "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('교표 자리', lx + 54, curY + 54);
    }

    ctx.fillStyle = '#0D0D0D';
    ctx.textAlign = 'left';
    ctx.font = '700 22px "Noto Sans KR", sans-serif';
    ctx.fillText(CONFIG.schoolName, lx + 112, curY + 34);
    ctx.font = '700 34px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText(CONFIG.promiseTitle, lx + 112, curY + 72);
    curY += 126;

    ctx.fillStyle = '#FAF6EA';
    ctx.fillRect(lx, curY, lw, 118);
    ctx.lineWidth = 3.5;
    ctx.strokeRect(lx, curY, lw, 118);
    ctx.fillStyle = '#0D0D0D';
    ctx.font = '700 21px "Noto Sans KR", sans-serif';
    ctx.textBaseline = 'top';
    var qLines = wrapCanvasText(
      ctx,
      '“' + (state.pledgeQuote || CONFIG.defaultPledgeQuote) + '”',
      lw - 32,
    ).slice(0, 3);
    qLines.forEach(function (line, i) {
      ctx.fillText(line, lx + 16, curY + 16 + i * 32);
    });
    curY += 138;

    ctx.fillStyle = '#0D0D0D';
    ctx.font = '700 22px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText('수집한 5대 핵심 가치 배지 (5/5)', lx, curY);
    curY += 32;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(lx, curY, lw, 146);
    ctx.strokeRect(lx, curY, lw, 146);

    var bStep = lw / 5;
    CONFIG.values.forEach(function (val, idx) {
      var bx = lx + bStep * idx + bStep / 2;
      var by = curY + 48;

      if (badgeImgs[idx]) {
        var bHeight = 84;
        var bWidth = Math.round((badgeImgs[idx].width / badgeImgs[idx].height) * bHeight) || 72;
        ctx.drawImage(badgeImgs[idx], bx - bWidth / 2, by - bHeight / 2, bWidth, bHeight);
      } else {
        ctx.save();
        ctx.translate(bx, by);
        ctx.fillStyle = val.color;
        ctx.fillRect(-36, -36, 72, 72);
        ctx.lineWidth = 3;
        ctx.strokeRect(-36, -36, 72, 72);
        ctx.fillStyle = '#1F2937';
        ctx.font = '700 16px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(val.badgeName, 0, 0);
        ctx.restore();
      }

      ctx.fillStyle = '#0D0D0D';
      ctx.font = '700 16px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(val.name, bx, curY + 95);
    });

    ctx.fillStyle = '#6B7280';
    ctx.font = '600 13px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(CONFIG.badgeCreditLabel || CONFIG.aiGeneratedLabel, lx + lw / 2, curY + 140);

    curY += 162;

    ctx.fillStyle = '#FFD426';
    ctx.fillRect(lx, curY, lw, 226);
    ctx.lineWidth = 4;
    ctx.strokeRect(lx, curY, lw, 226);

    ctx.fillStyle = '#0D0D0D';
    ctx.font = '700 20px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('다짐자 이름', lx + 18, curY + 14);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(lx + 18, curY + 42, lw - 36, 48);
    ctx.lineWidth = 3;
    ctx.strokeRect(lx + 18, curY + 42, lw - 36, 48);

    ctx.fillStyle = '#0D0D0D';
    ctx.font = '900 24px "Noto Sans KR", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.studentName.trim(), lx + 32, curY + 66);

    ctx.fillStyle = '#0D0D0D';
    ctx.font = '700 20px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('자필 서명', lx + 18, curY + 104);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(lx + 18, curY + 132, lw - 36, 78);
    ctx.strokeRect(lx + 18, curY + 132, lw - 36, 78);

    if (sigImg) {
      ctx.drawImage(sigImg, lx + 26, curY + 135, lw - 52, 72);
    }
    curY += 246;

    var cursor = lx;
    var bSeed = serialCode + dateLabel;
    var bi = 0;
    ctx.fillStyle = '#0D0D0D';
    while (cursor < lx + lw - 4) {
      var code = bSeed.charCodeAt(bi % bSeed.length) + bi * 7;
      var bw = (code % 3) * 2 + 2;
      var gw = ((code >> 2) % 3) * 2 + 2;
      if (cursor + bw <= lx + lw) {
        ctx.fillRect(cursor, curY, bw, 44);
      }
      cursor += bw + gw;
      bi++;
    }

    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(
      CONFIG.schoolName + ' · ' + dateLabel + ' · 15 PLEDGES CHECKED',
      lx + lw / 2,
      ty + th - 16,
    );

    var rx = splitX + 34;
    var rw = tx + tw - splitX - 66;
    var ry = ty + bannerH + 26;

    ctx.fillStyle = '#0D0D0D';
    ctx.font = '700 28px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('가치별 15개 약속 전체 체크리스트', rx, ry);

    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('15 / 15 CHECKED', rx + rw, ry + 6);
    ry += 44;

    var boxH = Math.floor((ty + th - 26 - ry - 48) / 5);
    CONFIG.values.forEach(function (val, vIdx) {
      var by = ry + vIdx * (boxH + 12);
      ctx.fillStyle = val.lightTint;
      ctx.fillRect(rx, by, rw, boxH);
      ctx.lineWidth = 3.5;
      ctx.strokeRect(rx, by, rw, boxH);

      var tagW = 148;
      ctx.fillStyle = val.color;
      ctx.fillRect(rx, by, tagW, boxH);
      ctx.strokeRect(rx, by, tagW, boxH);

      ctx.fillStyle = '#0D0D0D';
      ctx.font = '700 28px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('0' + val.order + '. ' + val.name, rx + tagW / 2, by + boxH / 2 - 12);

      ctx.font = '700 14px "JetBrains Mono", monospace';
      ctx.fillText(val.badgeCode, rx + tagW / 2, by + boxH / 2 + 18);

      var txStart = rx + tagW + 16;
      var maxLineW = rw - tagW - 60;
      var rowStep = boxH / 3;
      val.pledges.forEach(function (pledgeItem, pIdx) {
        var py = by + pIdx * rowStep + rowStep / 2;
        ctx.fillStyle = '#95EE63';
        ctx.fillRect(txStart, py - 10, 20, 20);
        ctx.lineWidth = 2.5;
        ctx.strokeRect(txStart, py - 10, 20, 20);

        ctx.beginPath();
        ctx.moveTo(txStart + 4, py);
        ctx.lineTo(txStart + 9, py + 5);
        ctx.lineTo(txStart + 16, py - 5);
        ctx.stroke();

        var fullLine = pIdx + 1 + '. ' + getPledgeText(pledgeItem);
        ctx.fillStyle = '#0D0D0D';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '700 18px "Pretendard", "Noto Sans KR", sans-serif';
        if (ctx.measureText(fullLine).width <= maxLineW) {
          ctx.fillText(fullLine, txStart + 28, py);
        } else {
          ctx.font = '700 16px "Pretendard", "Noto Sans KR", sans-serif';
          var wrapped = wrapCanvasText(ctx, fullLine, maxLineW);
          if (wrapped.length === 1) {
            ctx.fillText(wrapped[0], txStart + 28, py);
          } else {
            ctx.fillText(wrapped[0], txStart + 28, py - 8);
            ctx.fillText(wrapped.slice(1).join(' '), txStart + 28, py + 9);
          }
        }
      });
    });

    var safeName = state.studentName.trim().replace(/[^a-zA-Z0-9가-힣_-]/g, '_');
    var link = document.createElement('a');
    link.download = '영파여고_AI약속_다짐서_' + (safeName || '학생') + '.png';
    link.href = canvas.toDataURL('image/png');
    link.click();

    state.exportMessage = 'PNG 티켓 다짐서가 저장되었습니다!';
    var hintEl = document.getElementById('cert-hint');
    if (hintEl) {
      hintEl.style.display = 'block';
      hintEl.style.background = '#DCFCE7';
      hintEl.textContent = state.exportMessage;
    }
  }

  /* ------------------------------------------------------------------------ */
  /* 인쇄용 스티커 2종 화면 & 1:1 고해상도 PNG 내보내기                          */
  /* ------------------------------------------------------------------------ */
  function renderStickerPrintScreen() {
    var nameTagCellsHtml = CONFIG.values
      .map(function (val) {
        return (
          '<div class="sticker-nt-cell" style="background:' +
          escapeHtml(val.lightTint) +
          ';">' +
          '<div class="sticker-nt-badge-wrap">' +
          (val.badgeImageUrl
            ? '<img class="sticker-badge-img" src="' +
              escapeHtml(val.badgeImageUrl) +
              '" alt="' +
              escapeHtml(val.name) +
              ' 배지" />'
            : '<div class="badge-slot-box station">' + escapeHtml(val.badgeName) + '</div>') +
          '</div>' +
          '<div class="sticker-nt-label">' +
          escapeHtml(val.name) +
          '</div>' +
          '</div>'
        );
      })
      .join('');

    var sheetRows = [0, 1, 2, 3, 4, 5];
    var sheetCellsHtml = sheetRows
      .map(function () {
        return CONFIG.values
          .map(function (val) {
            return (
              '<div class="sticker-sheet-cell">' +
              (val.badgeImageUrl
                ? '<img class="sticker-badge-img" src="' +
                  escapeHtml(val.badgeImageUrl) +
                  '" alt="' +
                  escapeHtml(val.name) +
                  ' 배지" />'
                : '<div class="badge-slot-box station">' + escapeHtml(val.badgeName) + '</div>') +
              '</div>'
            );
          })
          .join('');
      })
      .join('');

    var statusHtml = state.stickerExportMessage
      ? '<span id="sticker-export-status" class="sticker-export-status">' +
        escapeHtml(state.stickerExportMessage) +
        '</span>'
      : '<span id="sticker-export-status" class="sticker-export-status" style="display:none;"></span>';

    return (
      '<div class="stage-container sticker-print-stage" style="max-width:1320px;">' +
      '<div class="stage-head sticker-screen-only" style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
      '<div class="stage-head-plate">' +
      '<p class="stage-kicker">' +
      escapeHtml(CONFIG.schoolName) +
      ' · A4 인쇄 및 개별 PNG 파일 저장</p>' +
      '<h2 class="stage-title">인쇄용 배지 스티커 2종</h2>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
      statusHtml +
      '<button type="button" class="nb-btn nb-btn-yellow" style="padding:10px 20px;font-size:1.12rem;" data-action="print-stickers">🖨️ 인쇄</button>' +
      '<button type="button" class="nb-btn nb-btn-primary" style="padding:10px 20px;font-size:1.12rem;" data-action="download-sticker-pngs">💾 PNG로 저장</button>' +
      '</div>' +
      '</div>' +
      '<div class="sticker-print-grid">' +
      /* 1. 디벗 부착용 이름표 */
      '<section class="sticker-card-wrap is-nametag-wrap">' +
      '<div class="sticker-section-label sticker-screen-only">1. 디벗 부착용 이름표 (가로형)</div>' +
      '<div class="sticker-nametag">' +
      '<div class="sticker-nt-top">' +
      '<div class="sticker-nt-brand">' +
      '<div class="sticker-nt-crest">' +
      (CONFIG.crestImageUrl
        ? '<img src="' +
          escapeHtml(CONFIG.crestImageUrl) +
          '" alt="' +
          escapeHtml(CONFIG.crestLabel) +
          '" />'
        : '<span>교표</span>') +
      '</div>' +
      '<div class="sticker-nt-titles">' +
      '<div class="sticker-nt-school">' +
      escapeHtml(CONFIG.schoolName) +
      '</div>' +
      '<div class="sticker-nt-promise">' +
      escapeHtml(CONFIG.promiseTitle) +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="sticker-nt-blank-box">' +
      '___학년 ___반 ___번 &nbsp;이름 ________' +
      '</div>' +
      '</div>' +
      '<div class="sticker-nt-badges">' +
      nameTagCellsHtml +
      '</div>' +
      '</div>' +
      '</section>' +
      /* 2. 실천 점검용 스티커 (A4 시트) */
      '<section class="sticker-card-wrap is-sheet-wrap">' +
      '<div class="sticker-section-label sticker-screen-only">2. 실천 점검용 스티커 (A4 한 장 · 흰 칼선)</div>' +
      '<div class="sticker-sheet-a4">' +
      '<div class="sticker-sheet-header">' +
      '<span class="sticker-sheet-title">' +
      escapeHtml(CONFIG.schoolName) +
      ' · ' +
      escapeHtml(CONFIG.promiseTitle) +
      '</span>' +
      '<span class="sticker-sheet-sub">실천 점검용 스티커 (5종 × 6줄)</span>' +
      '</div>' +
      '<div class="sticker-sheet-mat">' +
      '<div class="sticker-sheet-grid">' +
      sheetCellsHtml +
      '</div>' +
      '</div>' +
      '<div class="sticker-sheet-footer">' +
      '<p class="ai-credit" style="margin:0;">' +
      escapeHtml(CONFIG.badgeCreditLabel || CONFIG.aiGeneratedLabel) +
      '</p>' +
      '</div>' +
      '</div>' +
      '</section>' +
      '</div>' +
      '<div class="stage-footer sticker-screen-only">' +
      '<button type="button" class="nb-btn nb-btn-secondary" data-action="go-start">← 첫 화면으로</button>' +
      '<div></div>' +
      '</div>' +
      '</div>'
    );
  }

  function triggerPngDownload(dataUrl, filename) {
    var link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
  }

  async function exportStickerNametagPng(crestImg, badgeImgs) {
    var width = 1800;
    var height = 680;
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#0D0D0D';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, width - 10, height - 10);

    var topH = 216;
    ctx.fillStyle = '#FAF6EA';
    ctx.fillRect(10, 10, width - 20, topH);
    ctx.strokeStyle = '#0D0D0D';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(10, 10 + topH);
    ctx.lineTo(width - 10, 10 + topH);
    ctx.stroke();

    var crestSize = 148;
    var crestX = 44;
    var crestY = 10 + Math.round((topH - crestSize) / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(crestX, crestY, crestSize, crestSize);
    ctx.lineWidth = 5;
    ctx.strokeRect(crestX, crestY, crestSize, crestSize);
    if (crestImg) {
      var pad = 10;
      var ratio = Math.min((crestSize - pad * 2) / crestImg.width, (crestSize - pad * 2) / crestImg.height);
      var dw = Math.round(crestImg.width * ratio);
      var dh = Math.round(crestImg.height * ratio);
      ctx.drawImage(
        crestImg,
        crestX + Math.round((crestSize - dw) / 2),
        crestY + Math.round((crestSize - dh) / 2),
        dw,
        dh,
      );
    }

    var textX = crestX + crestSize + 30;
    ctx.fillStyle = '#374151';
    ctx.font = '800 32px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(CONFIG.schoolName, textX, 10 + Math.round(topH * 0.34));

    ctx.fillStyle = '#0D0D0D';
    ctx.font = '800 50px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
    ctx.fillText(CONFIG.promiseTitle, textX, 10 + Math.round(topH * 0.68));

    var boxW = 730;
    var boxH = 128;
    var boxX = width - 44 - boxW;
    var boxY = 10 + Math.round((topH - boxH) / 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.lineWidth = 5;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    ctx.fillStyle = '#0D0D0D';
    ctx.font = '800 34px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('___학년 ___반 ___번   이름 ________', boxX + boxW / 2, boxY + boxH / 2 + 2);

    var botY = 10 + topH + 3;
    var botH = height - 10 - botY;
    var cellW = (width - 20) / CONFIG.values.length;

    CONFIG.values.forEach(function (val, idx) {
      var cx = Math.round(10 + idx * cellW);
      var cw = idx === CONFIG.values.length - 1 ? width - 10 - cx : Math.round(cellW);

      ctx.fillStyle = val.lightTint;
      ctx.fillRect(cx, botY, cw, botH);

      if (idx > 0) {
        ctx.strokeStyle = '#0D0D0D';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx, botY);
        ctx.lineTo(cx, botY + botH);
        ctx.stroke();
      }

      var bImg = badgeImgs[idx];
      var centerX = cx + cw / 2;
      var badgeMaxH = botH - 134;
      var badgeMaxW = cw - 52;
      if (bImg) {
        var bScale = Math.min(badgeMaxW / bImg.width, badgeMaxH / bImg.height);
        var bw = Math.round(bImg.width * bScale);
        var bh = Math.round(bImg.height * bScale);
        ctx.save();
        ctx.shadowColor = 'rgba(13, 13, 13, 0.34)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        ctx.drawImage(bImg, Math.round(centerX - bw / 2), botY + 24 + Math.round((badgeMaxH - bh) / 2), bw, bh);
        ctx.restore();
      }

      var labelW = 196;
      var labelH = 58;
      var labelX = Math.round(centerX - labelW / 2);
      var labelY = botY + botH - 84;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(labelX, labelY, labelW, labelH);
      ctx.strokeStyle = '#0D0D0D';
      ctx.lineWidth = 4;
      ctx.strokeRect(labelX, labelY, labelW, labelH);

      ctx.fillStyle = '#0D0D0D';
      ctx.font = '800 34px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(val.name, centerX, labelY + labelH / 2 + 2);
    });

    return canvas.toDataURL('image/png');
  }

  async function exportStickerSheetPng(badgeImgs) {
    var width = 1654;
    var height = 2339;
    var canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = '#0D0D0D';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, width - 10, height - 10);

    var headerH = 106;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(10, 10, width - 20, headerH);
    ctx.strokeStyle = '#0D0D0D';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(10, 10 + headerH);
    ctx.lineTo(width - 10, 10 + headerH);
    ctx.stroke();

    ctx.fillStyle = '#0D0D0D';
    ctx.font = '800 34px "Paperlogy", "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(CONFIG.schoolName + ' · ' + CONFIG.promiseTitle, 44, 10 + headerH / 2 + 2);

    ctx.fillStyle = '#374151';
    ctx.font = '800 28px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('실천 점검용 스티커 (5종 × 6줄)', width - 44, 10 + headerH / 2 + 2);

    var footerH = 74;
    var matX = 10;
    var matY = 10 + headerH + 3;
    var matW = width - 20;
    var matH = height - 10 - footerH - matY;

    ctx.fillStyle = '#E5E7EB';
    ctx.fillRect(matX, matY, matW, matH);

    var cols = 5;
    var rows = 6;
    var padX = 28;
    var padY = 24;
    var gridX = matX + padX;
    var gridY = matY + padY;
    var gridW = matW - padX * 2;
    var gridH = matH - padY * 2;
    var cellW = gridW / cols;
    var cellH = gridH / rows;

    ctx.save();
    ctx.strokeStyle = '#D1D5DB';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    for (var c = 1; c < cols; c++) {
      var lx = Math.round(gridX + c * cellW);
      ctx.beginPath();
      ctx.moveTo(lx, gridY);
      ctx.lineTo(lx, gridY + gridH);
      ctx.stroke();
    }
    for (var r = 1; r < rows; r++) {
      var ly = Math.round(gridY + r * cellH);
      ctx.beginPath();
      ctx.moveTo(gridX, ly);
      ctx.lineTo(gridX + gridW, ly);
      ctx.stroke();
    }
    ctx.restore();

    for (var row = 0; row < rows; row++) {
      for (var col = 0; col < cols; col++) {
        var bImg = badgeImgs[col];
        if (!bImg) continue;
        var cx = gridX + col * cellW;
        var cy = gridY + row * cellH;
        var maxW = cellW - 34;
        var maxH = cellH - 26;
        var scale = Math.min(maxW / bImg.width, maxH / bImg.height);
        var dw = Math.round(bImg.width * scale);
        var dh = Math.round(bImg.height * scale);

        ctx.save();
        ctx.shadowColor = 'rgba(13, 13, 13, 0.36)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        ctx.drawImage(bImg, Math.round(cx + (cellW - dw) / 2), Math.round(cy + (cellH - dh) / 2), dw, dh);
        ctx.restore();
      }
    }

    var footerY = height - 10 - footerH;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(10, footerY, width - 20, footerH);
    ctx.strokeStyle = '#0D0D0D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(10, footerY);
    ctx.lineTo(width - 10, footerY);
    ctx.stroke();

    ctx.fillStyle = '#6B7280';
    ctx.font = '600 24px "Pretendard", "Noto Sans KR", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(CONFIG.badgeCreditLabel || CONFIG.aiGeneratedLabel, width / 2, footerY + footerH / 2 + 1);

    return canvas.toDataURL('image/png');
  }

  async function downloadStickerPngs() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    var crestImg = await loadImageSafe(CONFIG.crestImageUrl);
    var badgeImgs = await Promise.all(
      CONFIG.values.map(function (v) {
        return loadImageSafe(v.badgeImageUrl);
      }),
    );

    var nametagUrl = await exportStickerNametagPng(crestImg, badgeImgs);
    var sheetUrl = await exportStickerSheetPng(badgeImgs);

    if (nametagUrl) {
      triggerPngDownload(nametagUrl, '영파여고_디벗_이름표_스티커.png');
    }
    if (sheetUrl) {
      setTimeout(function () {
        triggerPngDownload(sheetUrl, '영파여고_실천점검용_스티커_A4.png');
      }, 300);
    }

    state.stickerExportMessage = '스티커 2종 PNG 파일이 저장되었습니다!';
    var statusEl = document.getElementById('sticker-export-status');
    if (statusEl) {
      statusEl.style.display = 'inline-block';
      statusEl.textContent = state.stickerExportMessage;
    }
  }

  /* ------------------------------------------------------------------------ */
  /* 서명 패드 및 입력 이벤트 바인딩                                            */
  /* ------------------------------------------------------------------------ */
  function bindCertificateEvents() {
    var nameInput = document.getElementById('student-name-input');
    var quoteInput = document.getElementById('pledge-quote-input');
    var sigCanvas = document.getElementById('signature-canvas');

    function syncCertControls() {
      var canDownload = state.studentName.trim().length > 0 && state.signatureDataUrl.length > 0;
      var dlBtn = document.getElementById('btn-download-png');
      var hintEl = document.getElementById('cert-hint');
      if (dlBtn) {
        dlBtn.disabled = !canDownload;
      }
      if (hintEl) {
        if (state.exportMessage) {
          hintEl.style.display = 'block';
          hintEl.style.background = '#DCFCE7';
          hintEl.textContent = state.exportMessage;
        } else if (!canDownload) {
          hintEl.style.display = 'block';
          hintEl.style.background = '#FFFFFF';
          hintEl.textContent = '이름 입력과 자필 서명을 완료하면 PNG 내려받기가 열립니다.';
        } else {
          hintEl.style.display = 'none';
        }
      }
    }

    if (nameInput) {
      nameInput.addEventListener('input', function (e) {
        state.studentName = e.target.value;
        state.exportMessage = '';
        var previewName = document.getElementById('preview-name');
        if (previewName) {
          previewName.textContent = state.studentName || '이름 입력 대기';
        }
        syncCertControls();
      });
    }

    if (quoteInput) {
      quoteInput.addEventListener('input', function (e) {
        state.pledgeQuote = e.target.value;
        state.exportMessage = '';
        var previewQuote = document.getElementById('preview-quote');
        if (previewQuote) {
          previewQuote.textContent = '“' + (state.pledgeQuote || CONFIG.defaultPledgeQuote) + '”';
        }
        syncCertControls();
      });
    }

    if (sigCanvas) {
      var ctx = sigCanvas.getContext('2d');
      var drawing = false;
      var lastPt = null;

      if (state.signatureDataUrl && ctx) {
        var existingImg = new Image();
        existingImg.onload = function () {
          ctx.drawImage(existingImg, 0, 0, sigCanvas.width, sigCanvas.height);
        };
        existingImg.src = state.signatureDataUrl;
      }

      function getPoint(e) {
        var rect = sigCanvas.getBoundingClientRect();
        return {
          x: ((e.clientX - rect.left) / rect.width) * sigCanvas.width,
          y: ((e.clientY - rect.top) / rect.height) * sigCanvas.height,
        };
      }

      sigCanvas.addEventListener('pointerdown', function (e) {
        sigCanvas.setPointerCapture(e.pointerId);
        drawing = true;
        lastPt = getPoint(e);
        if (ctx) {
          ctx.fillStyle = '#0D0D0D';
          ctx.beginPath();
          ctx.arc(lastPt.x, lastPt.y, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      sigCanvas.addEventListener('pointermove', function (e) {
        if (!drawing || !lastPt || !ctx) return;
        var pt = getPoint(e);
        ctx.strokeStyle = '#0D0D0D';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(lastPt.x, lastPt.y);
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
        lastPt = pt;
      });

      function endStroke() {
        if (!drawing) return;
        drawing = false;
        lastPt = null;
        state.signatureDataUrl = sigCanvas.toDataURL('image/png');
        state.exportMessage = '';

        var placeholder = document.getElementById('sig-placeholder');
        if (placeholder) placeholder.style.display = 'none';

        var previewImg = document.getElementById('preview-signature-img');
        var previewEmpty = document.getElementById('preview-signature-empty');
        if (previewImg && previewEmpty) {
          previewImg.src = state.signatureDataUrl;
          previewImg.style.display = 'block';
          previewEmpty.style.display = 'none';
        }
        syncCertControls();
      }

      sigCanvas.addEventListener('pointerup', endStroke);
      sigCanvas.addEventListener('pointercancel', endStroke);
    }
  }

  /* ------------------------------------------------------------------------ */
  /* 전체 렌더링 & 클릭 위임                                                    */
  /* ------------------------------------------------------------------------ */
  function advanceComicCut() {
    if (state.screen !== 'comic') return;
    var val = CONFIG.values[state.valueIndex] || CONFIG.values[0];
    var cuts = val.comic && Array.isArray(val.comic.cuts) ? val.comic.cuts : [];
    if (state.comicCutIndex + 1 < cuts.length) {
      state.comicCutIndex += 1;
    } else {
      state.comicCutIndex = 0;
      state.comicStarted = false;
      if (state.comicPreviewMode) {
        state.comicPreviewMode = false;
        state.screen = 'comic-hub';
      } else {
        state.screen = getNextStepInValue(val, 'comic');
      }
    }
    render();
  }

  function startMutedComicCut(durationMs) {
    var ms = durationMs || 4000;
    var startTs = performance.now();
    function tick(now) {
      if (state.screen !== 'comic' || !state.comicStarted) return;
      var fillEl = document.getElementById('comic-active-progress-fill');
      if (fillEl) {
        var pct = Math.min(100, Math.max(0, ((now - startTs) / ms) * 100));
        fillEl.style.width = pct + '%';
      }
      if (now - startTs < ms) {
        comicRafId = requestAnimationFrame(tick);
      }
    }
    comicRafId = requestAnimationFrame(tick);
    comicTimerId = setTimeout(advanceComicCut, ms);
  }

  function startComicCutPlayback(cut) {
    if (state.soundEnabled && cut && cut.audioUrl && comicAudio) {
      comicAudio.src = cut.audioUrl;
      comicAudio.currentTime = 0;
      comicAudio.onended = function () {
        var fillEl = document.getElementById('comic-active-progress-fill');
        if (fillEl) fillEl.style.width = '100%';
        advanceComicCut();
      };
      comicAudio.onerror = function () {
        startMutedComicCut(4000);
      };
      comicAudio.onloadedmetadata = function () {
        if (
          state.screen === 'comic' &&
          state.comicStarted &&
          state.soundEnabled &&
          comicAudio.duration &&
          isFinite(comicAudio.duration)
        ) {
          if (comicTimerId !== null) clearTimeout(comicTimerId);
          comicTimerId = setTimeout(advanceComicCut, Math.ceil(comicAudio.duration * 1000) + 1500);
        }
      };

      function tickAudio() {
        if (state.screen !== 'comic' || !state.comicStarted || !state.soundEnabled) return;
        var fillEl = document.getElementById('comic-active-progress-fill');
        if (fillEl && comicAudio.duration && !isNaN(comicAudio.duration)) {
          var pct = Math.min(100, Math.max(0, (comicAudio.currentTime / comicAudio.duration) * 100));
          fillEl.style.width = pct + '%';
        }
        if (!comicAudio.ended) {
          comicRafId = requestAnimationFrame(tickAudio);
        }
      }

      var playPromise = comicAudio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(function () {
            comicRafId = requestAnimationFrame(tickAudio);
          })
          .catch(function () {
            startMutedComicCut(4000);
          });
      } else {
        comicRafId = requestAnimationFrame(tickAudio);
      }
    } else {
      startMutedComicCut(4000);
    }
  }

  function render() {
    stopComicPlayback();

    var val = CONFIG.values[state.valueIndex] || CONFIG.values[0];
    var mainHtml = '';

    if (state.screen === 'start') mainHtml = renderStartScreen();
    else if (state.screen === 'comic-hub') mainHtml = renderComicHubScreen();
    else if (state.screen === 'mission-hub') mainHtml = renderMissionHubScreen();
    else if (state.screen === 'sticker-print') mainHtml = renderStickerPrintScreen();
    else if (state.screen === 'comic') mainHtml = renderComicScreen(val);
    else if (state.screen === 'explain') mainHtml = renderExplainScreen(val);
    else if (state.screen === 'mission') mainHtml = renderMissionScreen(val);
    else if (state.screen === 'pledge') mainHtml = renderPledgeScreen(val);
    else if (state.screen === 'badge-reveal') mainHtml = renderBadgeRevealScreen(val);
    else if (state.screen === 'showcase') mainHtml = renderShowcaseScreen();
    else if (state.screen === 'certificate') mainHtml = renderCertificateScreen();

    root.innerHTML =
      renderTopBar() +
      renderBackdropLayer() +
      '<main class="stage-main">' +
      mainHtml +
      '</main>';

    if (state.screen === 'comic') {
      var cuts = val.comic && Array.isArray(val.comic.cuts) ? val.comic.cuts : [];
      if (cuts.length === 0) {
        state.comicStarted = false;
        state.screen = state.comicPreviewMode ? 'comic-hub' : getNextStepInValue(val, 'comic');
        state.comicPreviewMode = false;
        render();
        return;
      }
      if (state.comicStarted) {
        var currentCut = cuts[Math.max(0, Math.min(state.comicCutIndex, cuts.length - 1))];
        startComicCutPlayback(currentCut);
      }
    }

    if (state.screen === 'mission') {
      var shakeEl = root.querySelector('[data-shake-nonce]');
      if (shakeEl) {
        shakeEl.classList.add('is-shaking');
      }
    }

    if (state.screen === 'certificate') {
      bindCertificateEvents();
    }
  }

  root.addEventListener('click', function (e) {
    var target = e.target.closest('[data-action]');
    if (!target) return;

    var action = target.getAttribute('data-action');
    var val = CONFIG.values[state.valueIndex] || CONFIG.values[0];

    if (action === 'toggle-sound') {
      state.soundEnabled = !state.soundEnabled;
      render();
    } else if (action === 'open-comic-hub') {
      state.confirmReset = false;
      state.comicStarted = false;
      state.comicPreviewMode = false;
      state.missionPreviewMode = false;
      state.screen = 'comic-hub';
      render();
    } else if (action === 'open-mission-hub') {
      state.confirmReset = false;
      state.comicStarted = false;
      state.comicPreviewMode = false;
      state.missionPreviewMode = false;
      state.screen = 'mission-hub';
      render();
    } else if (action === 'open-sticker-print') {
      state.confirmReset = false;
      state.comicStarted = false;
      state.comicPreviewMode = false;
      state.missionPreviewMode = false;
      state.stickerExportMessage = '';
      state.screen = 'sticker-print';
      render();
    } else if (action === 'print-stickers') {
      if (typeof window !== 'undefined' && typeof window.print === 'function') {
        window.print();
      }
    } else if (action === 'download-sticker-pngs') {
      downloadStickerPngs();
    } else if (action === 'watch-comic-hub') {
      var hubIdx = Number(target.getAttribute('data-value-idx'));
      if (!isNaN(hubIdx) && CONFIG.values[hubIdx]) {
        state.valueIndex = hubIdx;
        state.comicCutIndex = 0;
        state.comicStarted = false;
        state.comicPreviewMode = true;
        state.missionPreviewMode = false;
        state.screen = 'comic';
        render();
      }
    } else if (action === 'watch-mission-hub') {
      var mHubIdx = Number(target.getAttribute('data-value-idx'));
      if (!isNaN(mHubIdx) && CONFIG.values[mHubIdx]) {
        state.valueIndex = mHubIdx;
        state.comicCutIndex = 0;
        state.comicStarted = false;
        state.comicPreviewMode = false;
        state.missionPreviewMode = true;
        state.screen = 'mission';
        render();
      }
    } else if (action === 'start-comic-sound') {
      state.soundEnabled = true;
      state.comicStarted = true;
      state.comicCutIndex = 0;
      render();
    } else if (action === 'start-comic-muted') {
      state.soundEnabled = false;
      state.comicStarted = true;
      state.comicCutIndex = 0;
      render();
    } else if (action === 'go-start') {
      state.confirmReset = false;
      state.comicStarted = false;
      state.comicPreviewMode = false;
      state.missionPreviewMode = false;
      state.screen = 'start';
      render();
    } else if (action === 'ask-reset') {
      state.confirmReset = true;
      render();
    } else if (action === 'cancel-reset') {
      state.confirmReset = false;
      render();
    } else if (action === 'confirm-reset') {
      state.screen = 'start';
      state.valueIndex = 0;
      state.comicCutIndex = 0;
      state.comicStarted = false;
      state.comicPreviewMode = false;
      state.missionPreviewMode = false;
      state.earnedBadges = [];
      state.checkedPledges = {};
      state.missionAnswers = {};
      state.previewMissionAnswers = {};
      state.focusedShowcaseId = CONFIG.values[0].id;
      state.confirmReset = false;
      state.studentName = '';
      state.pledgeQuote = CONFIG.defaultPledgeQuote;
      state.signatureDataUrl = '';
      state.exportMessage = '';
      render();
    } else if (action === 'start-fresh') {
      state.valueIndex = 0;
      state.comicCutIndex = 0;
      state.comicStarted = false;
      state.comicPreviewMode = false;
      state.missionPreviewMode = false;
      state.earnedBadges = [];
      state.checkedPledges = {};
      state.missionAnswers = {};
      state.focusedShowcaseId = CONFIG.values[0].id;
      state.studentName = '';
      state.pledgeQuote = CONFIG.defaultPledgeQuote;
      state.signatureDataUrl = '';
      state.exportMessage = '';
      state.screen = getFirstStepForValue(CONFIG.values[0]);
      render();
    } else if (action === 'continue-flow') {
      state.comicPreviewMode = false;
      state.missionPreviewMode = false;
      if (state.earnedBadges.length >= CONFIG.values.length) {
        state.screen = 'certificate';
      } else {
        var nextIdx = Math.min(state.earnedBadges.length, CONFIG.values.length - 1);
        state.valueIndex = nextIdx;
        state.comicCutIndex = 0;
        state.comicStarted = false;
        state.screen = getFirstStepForValue(CONFIG.values[nextIdx]);
      }
      render();
    } else if (action === 'prev-step') {
      if (state.screen === 'comic' && state.comicPreviewMode) {
        state.comicPreviewMode = false;
        state.comicCutIndex = 0;
        state.comicStarted = false;
        state.screen = 'comic-hub';
      } else if (state.screen === 'mission' && state.missionPreviewMode) {
        state.missionPreviewMode = false;
        state.screen = 'mission-hub';
      } else {
        var prev = getPrevStepInValue(val, state.screen);
        state.valueIndex = prev.valueIndex;
        state.comicCutIndex = 0;
        state.comicStarted = false;
        state.screen = prev.screen;
      }
      render();
    } else if (action === 'next-step') {
      state.screen = getNextStepInValue(val, state.screen);
      render();
    } else if (action === 'mission-order-pick') {
      var pickId = target.getAttribute('data-item-id');
      var mStateOrder = getMissionState(val);
      var orderItems = val.mission && Array.isArray(val.mission.items) ? val.mission.items : [];
      var pickedItem = orderItems.find(function (it) {
        return it.id === pickId;
      });
      if (pickedItem && mStateOrder.orderPicked.indexOf(pickId) === -1) {
        var expectedOrder = mStateOrder.orderPicked.length + 1;
        if (pickedItem.order === expectedOrder) {
          mStateOrder.orderPicked.push(pickId);
          mStateOrder.feedbackType = '';
          mStateOrder.lastWrongId = '';
        } else {
          mStateOrder.feedbackType = 'hint';
          mStateOrder.lastWrongId = pickId;
          mStateOrder.shakeNonce = (mStateOrder.shakeNonce || 0) + 1;
        }
        render();
      }
    } else if (action === 'mission-toggle-item') {
      var itemId = target.getAttribute('data-item-id');
      var mStateToggle = getMissionState(val);
      var toggleItems = val.mission && Array.isArray(val.mission.items) ? val.mission.items : [];
      var chosenItem = toggleItems.find(function (it) {
        return it.id === itemId;
      });
      if (chosenItem && !mStateToggle.actedIds[itemId]) {
        if (chosenItem.shouldAct) {
          mStateToggle.actedIds[itemId] = true;
          mStateToggle.feedbackType = '';
          mStateToggle.lastWrongId = '';
        } else {
          mStateToggle.feedbackType = 'hint';
          mStateToggle.lastWrongId = itemId;
          mStateToggle.shakeNonce = (mStateToggle.shakeNonce || 0) + 1;
        }
        render();
      }
    } else if (action === 'mission-reset') {
      delete getMissionStore()[val.id];
      render();
    } else if (action === 'toggle-pledge') {
      var pIdx = Number(target.getAttribute('data-pledge-idx'));
      if (!state.checkedPledges[val.id]) {
        state.checkedPledges[val.id] = {};
      }
      state.checkedPledges[val.id][pIdx] = !state.checkedPledges[val.id][pIdx];
      render();
    } else if (action === 'check-all-pledges') {
      state.checkedPledges[val.id] = { 0: true, 1: true, 2: true };
      render();
    } else if (action === 'complete-pledge') {
      if (state.earnedBadges.indexOf(val.id) === -1) {
        state.earnedBadges.push(val.id);
      }
      state.focusedShowcaseId = val.id;
      state.screen = 'badge-reveal';
      render();
    } else if (action === 'open-showcase') {
      state.comicStarted = false;
      state.comicPreviewMode = false;
      state.missionPreviewMode = false;
      state.focusedShowcaseId = val.id;
      state.screen = 'showcase';
      render();
    } else if (action === 'open-value-station') {
      var chosenIdx = Number(target.getAttribute('data-value-idx'));
      if (!isNaN(chosenIdx) && CONFIG.values[chosenIdx]) {
        state.valueIndex = chosenIdx;
        state.comicCutIndex = 0;
        state.comicStarted = false;
        state.comicPreviewMode = false;
        state.missionPreviewMode = false;
        state.focusedShowcaseId = CONFIG.values[chosenIdx].id;
        state.screen = getFirstStepForValue(CONFIG.values[chosenIdx]);
        render();
      }
    } else if (action === 'go-certificate') {
      state.screen = 'certificate';
      render();
    } else if (action === 'clear-signature') {
      state.signatureDataUrl = '';
      state.exportMessage = '';
      render();
    } else if (action === 'download-png') {
      exportTicketPng();
    }
  });

  render();
})();
