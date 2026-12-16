/**
 * ============================================================================
 * [내용 수정 전용 파일] data.js
 * ============================================================================
 * 학교명, 교표, 배경 그림, 약속 이름, 가치별 만화·설명·미션·약속·배지 내용을
 * 모두 이곳 한곳에 모아 두었습니다. 앞으로 이 파일만 고치시면 됩니다.
 *
 * [생성형 AI 표기 규칙]
 * - 교표, 배지, 만화, 미션 그림/목소리에 생성형 AI로 만든 자료를 넣을 때는
 *   해당 항목의 isAiGenerated 값을 true 로 바꾸어 주세요.
 * - true 로 설정된 그림·만화·오디오 바로 아래에 작은 회색 글씨로
 *   자동 안내 문구가 표시됩니다.
 *
 * [만화 · 미션 자동 건너뛰기 규칙]
 * - comic.cuts 배열이 비어 있으면( [] ) 만화 화면을 자동으로 건너뛰고 설명부터 시작합니다.
 * - mission.prompt 가 비어 있으면( "" ) 미션 화면을 자동으로 건너뛰고 약속으로 넘어갑니다.
 * - 나중에 만화나 미션을 채워 넣으면 자동으로 "만화 → 설명 → 미션 → 약속" 순서로 진행됩니다.
 * ============================================================================
 */

window.APP_CONFIG = {
  // 1. 학교 및 약속 기본 정보
  schoolName: '영파여자고등학교',
  promiseTitle: 'AI 함께하는 우리의 약속',
  guidelineNotice:
    '서울특별시교육청 「AI·에듀테크 공교육 도입 및 활용 가이드라인」을 바탕으로 만들었습니다.',

  // 2. 영파여자고등학교 교표
  crestImageUrl: './assets/aistudio/image_5baf988f.png',
  crestLabel: '영파여자고등학교 교표',
  isCrestAiGenerated: false,

  // 3. 시작·가치 선택 화면 배경 그림 (16:9)
  backdropImageUrl: './src/assets/images/popup_factory_backdrop_1797410443943.jpg',
  backdropCredit: '배경 그림: 생성형 AI로 제작',

  // 4. 다짐서 기본 문구 및 표기 문구
  defaultPledgeQuote:
    '영파여자고등학교 학생으로서 AI·에듀테크를 바르게 활용하고 15가지 약속을 지키겠습니다.',
  aiGeneratedLabel: '생성형 AI로 제작',
  badgeCreditLabel: '배지 그림: 생성형 AI로 제작',
  comicCreditLabel: '그림·목소리: 생성형 AI로 제작',

  // 5. 5대 핵심 가치 (주도성, 합목적성, 포용성, 안전성, 투명성)
  // spot: { x, y } 는 배경 그림 속 비어 있는 5개 진열대 자리 좌표(%)입니다.
  values: [
    {
      id: 'agency',
      order: 1,
      name: '주도성',
      color: '#FFD426',
      lightTint: '#FFF6CC',
      badgeCode: 'GOODS-01',
      badgeName: '주도성',
      badgeImageUrl: './assets/badges/badge_1_agency.png',
      isBadgeAiGenerated: true,
      spot: { x: 27, y: 47 },
      comic: {
        cuts: [
          {
            imageUrl: './assets/comics/agency_cut_1.png',
            audioUrl: './assets/audio/agency_cut_1.wav',
            speaker: '민서',
            dialogue: '오늘 탐구 과제, AI로 자료부터 찾자!',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/agency_cut_2.png',
            audioUrl: './assets/audio/agency_cut_2.wav',
            speaker: '민서',
            dialogue: '귀찮은데 이 답을 그대로 베껴 적을까?',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/agency_cut_3.png',
            audioUrl: './assets/audio/agency_cut_3.wav',
            speaker: '수아',
            dialogue: '잠깐! 그대로 옮기면 네 생각이 빠지잖아.',
            bubblePos: 'top-left-speaker',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/agency_cut_4.png',
            audioUrl: './assets/audio/agency_cut_4.wav',
            speaker: '민서',
            dialogue: '맞아, 내 해석과 질문으로 다시 정리할게!',
            bubblePos: 'top-right',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
        ],
        audioUrl: '',
        isAudioAiGenerated: false,
      },
      description: 'AI는 돕는 도구일 뿐, 최종 판단과 결정의 주인은 나입니다.',
      mission: {
        type: 'order',
        title: '탐구 과제 순서 정하기',
        deviceTitle: '디벗 탐구 메모장',
        situation: '국어 탐구 보고서를 쓰려고 디벗 메모장을 켰어요.',
        instruction: '보고서를 완성할 때까지 내가 먼저 할 일부터 1번부터 4번까지 차례대로 눌러요.',
        hint: 'AI에게 바로 답을 묻기 전에, 내가 무엇을 탐구할지 질문부터 먼저 정해 볼까요?',
        takeaway: '탐구 질문 정하기부터 결과 다듬기까지, 내 판단과 논증이 앞서야 AI를 주도적으로 쓸 수 있어요.',
        items: [
          { id: 'o2', emoji: '🤖', text: 'AI로 관련 사례와 다양한 시각 찾아보기', order: 2 },
          { id: 'o1', emoji: '🎯', text: '수업 목표 보고 내 탐구 질문 먼저 적기', order: 1 },
          { id: 'o4', emoji: '🔍', text: '내 판단과 논증이 분명한지 마지막으로 확인하기', order: 4 },
          { id: 'o3', emoji: '✍️', text: '모은 자료를 내 해석과 말로 다시 정리하기', order: 3 },
        ],
      },
      pledges: [
        {
          text: '수업 목표와 연결된 탐구 질문이나 문제를 내가 먼저 스스로 정하겠습니다.',
          source: '활용 전·54쪽',
        },
        {
          text: 'AI가 내놓은 결과를 그대로 복사하지 않고 내 해석과 질문으로 다시 정리하겠습니다.',
          source: '활용 중·54쪽',
        },
        {
          text: '최종 결과물이 AI의 문장이 아니라 나의 판단과 논증으로 완성되었는지 확인하겠습니다.',
          source: '활용 후·55쪽',
        },
      ],
    },
    {
      id: 'purpose',
      order: 2,
      name: '합목적성',
      color: '#22C58B',
      lightTint: '#DCFCE7',
      badgeCode: 'GOODS-02',
      badgeName: '합목적성',
      badgeImageUrl: './assets/badges/badge_2_purpose.png',
      isBadgeAiGenerated: true,
      spot: { x: 41, y: 64 },
      comic: {
        cuts: [
          {
            imageUrl: './assets/comics/purpose_cut_1.png',
            audioUrl: './assets/audio/purpose_cut_1.wav',
            speaker: '민서',
            dialogue: '오늘 과학 보고서, AI로 자료를 살펴보자!',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/purpose_cut_2.png',
            audioUrl: './assets/audio/purpose_cut_2.wav',
            speaker: '민서',
            dialogue: '귀찮은데 답만 얻어서 얼른 내 버릴까?',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/purpose_cut_3.png',
            audioUrl: './assets/audio/purpose_cut_3.wav',
            speaker: '수아',
            dialogue: '제출만 끝내면 네 배움이 남지 않잖아!',
            bubblePos: 'top-left-speaker',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/purpose_cut_4.png',
            audioUrl: './assets/audio/purpose_cut_4.wav',
            speaker: '민서',
            dialogue: '맞아, 왜 그런지 물으며 깊이 이해할래!',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
        ],
        audioUrl: '',
        isAudioAiGenerated: false,
      },
      description: '기술 자체가 아니라 나의 성장과 배움에 도움이 될 때 활용합니다.',
      mission: {
        type: 'dismiss',
        title: '공부와 상관없는 알림 닫기',
        deviceTitle: '디벗 자율학습 알림',
        situation: '과학 수행평가 보고서를 이해하며 정리하던 중, 디벗 화면 위에 알림 여러 개가 떴어요.',
        instruction: '오늘의 학습 목표와 깊은 탐구에 방해되는 알림만 오른쪽 ✕를 눌러 닫아요.',
        hint: '제출만 빨리 끝내거나 겉만 꾸미게 만드는 알림이 아니라, 학습 목표와 내용 이해에 꼭 필요한 알림인지 살펴봐요.',
        takeaway: '과제 제출만 빨리 끝내기보다 수업의 학습 목표를 이루고 내용을 깊게 이해할 때만 AI와 디벗을 써요.',
        items: [
          {
            id: 'd1',
            emoji: '✨',
            label: 'AI 1초 자동 완성',
            text: '주제만 넣으면 보고서 3장 바로 써 드려요',
            shouldAct: true,
          },
          {
            id: 'd2',
            emoji: '📐',
            label: '수행평가 안내',
            text: '오늘 과학 보고서 학습 목표와 평가 기준표 열기',
            shouldAct: false,
          },
          {
            id: 'd3',
            emoji: '🎨',
            label: '발표 꾸미기 상점',
            text: '예쁜 슬라이드 배경 100종 지금 구경하기',
            shouldAct: true,
          },
          {
            id: 'd4',
            emoji: '📊',
            label: '교과서 자료실',
            text: '수업 시간에 다룬 실험 통계 원본 그래프 열기',
            shouldAct: false,
          },
          {
            id: 'd5',
            emoji: '🎬',
            label: '추천 숏폼',
            text: '지금 인기 있는 1분 웃긴 영상 바로 이어 보기',
            shouldAct: true,
          },
        ],
      },
      pledges: [
        {
          text: 'AI·에듀테크를 쓰는 이유가 수업의 학습 목표 달성과 이어지는지 먼저 확인하겠습니다.',
          source: '활용 전·54쪽',
        },
        {
          text: '과제 제출만 빨리 끝내지 않고, 내용을 이해하고 탐구를 깊게 하는 데 활용하겠습니다.',
          source: '활용 중·54쪽',
        },
        {
          text: '활용을 마친 뒤에는 학습 목표 달성에 실제로 도움이 되었는지 스스로 돌아보겠습니다.',
          source: '활용 후·55쪽',
        },
      ],
    },
    {
      id: 'inclusion',
      order: 3,
      name: '포용성',
      color: '#FF4D8D',
      lightTint: '#FFE0EC',
      badgeCode: 'GOODS-03',
      badgeName: '포용성',
      badgeImageUrl: './assets/badges/badge_3_inclusion.png',
      isBadgeAiGenerated: true,
      spot: { x: 71, y: 46 },
      comic: {
        cuts: [
          {
            imageUrl: './assets/comics/inclusion_cut_1.png',
            audioUrl: './assets/audio/inclusion_cut_1.wav',
            speaker: '민서',
            dialogue: '오늘 짝 활동, 태블릿으로 같이 조사하자!',
            bubblePos: 'top-left-speaker',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/inclusion_cut_2.png',
            audioUrl: './assets/audio/inclusion_cut_2.wav',
            speaker: '민서',
            dialogue: '내가 다 찾을게, 넌 그냥 보고만 있어.',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/inclusion_cut_3.png',
            audioUrl: './assets/audio/inclusion_cut_3.wav',
            speaker: '수아',
            dialogue: '나도 같이 찾아보며 역할을 나누면 좋겠어!',
            bubblePos: 'top-left-speaker',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/inclusion_cut_4.png',
            audioUrl: './assets/audio/inclusion_cut_4.wav',
            speaker: '민서',
            dialogue: '미안해! 이제 번갈아 쓰며 함께 정리하자.',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
        ],
        audioUrl: '',
        isAudioAiGenerated: false,
      },
      description: '특정 사람에게 치우치지 않고 모두가 참여할 수 있게 활용합니다.',
      mission: {
        type: 'rewrite',
        title: '모두 함께하는 모둠 대화로 바꾸기',
        deviceTitle: '디벗 모둠 채팅방',
        situation: '디벗 모둠 채팅방에서 친구들과 사회 문제 발표 자료를 함께 만들고 있어요.',
        instruction: '특정 친구가 빠지거나 한쪽 관점에만 치우친 말풍선만 눌러, 함께 참여하고 균형 잡힌 말로 바꿔요.',
        hint: '이 말대로 진행하면 특정 친구가 역할에서 빠지거나 다른 관점이 사라지지 않을지 생각해 봐요.',
        takeaway: '모둠에서 도구가 한 사람에게 몰리지 않도록 역할을 나누고, 반례와 다양한 관점을 함께 살펴 편견 없는 결과물을 만들어요.',
        items: [
          {
            id: 'r1',
            sender: '민수',
            emoji: '⚡',
            text: '자료 조사는 AI로 내가 다 해 올게, 넌 발표 날 읽기만 해.',
            shouldAct: true,
            rewritten: '역할을 나눠서 디벗을 번갈아 쓰며 우리 함께 정리하자.',
          },
          {
            id: 'r2',
            sender: '서연',
            emoji: '🔍',
            text: 'AI가 찬성 쪽 근거만 줬네. 반대 사례랑 한계도 같이 찾아 넣자.',
            shouldAct: false,
          },
          {
            id: 'r3',
            sender: '지우',
            emoji: '✂️',
            text: '시간 없으니까 AI 요약에서 소수 의견이나 반례는 빼고 통일하자.',
            shouldAct: true,
            rewritten: '시간을 나눠서 반례와 대안 관점도 함께 넣어 균형 있게 살피자.',
          },
          {
            id: 'r4',
            sender: '하은',
            emoji: '⚖️',
            text: '모둠원마다 디벗 속도가 다르니까 질문 정리할 시간을 조금 더 주자.',
            shouldAct: false,
          },
          {
            id: 'r5',
            sender: '수아',
            emoji: '🧐',
            text: 'AI가 만든 예시 문장에 편견이나 차별적인 표현이 없는지 점검하자.',
            shouldAct: false,
          },
        ],
      },
      pledges: [
        {
          text: '모둠 활동을 할 때 특정 친구에게만 도구 사용이 몰리지 않도록 역할을 나누겠습니다.',
          source: '활용 전·54쪽',
        },
        {
          text: '토의와 협업에서 반례, 대안, 한계 같은 다른 관점도 함께 넣어 균형 있게 살피겠습니다.',
          source: '활용 중·54쪽',
        },
        {
          text: 'AI·에듀테크로 만든 결과물에 편견이나 차별적인 표현·관점이 없는지 점검하겠습니다.',
          source: '활용 후·55쪽',
        },
      ],
    },
    {
      id: 'safety',
      order: 4,
      name: '안전성',
      color: '#95EE63',
      lightTint: '#E9FCD9',
      badgeCode: 'GOODS-04',
      badgeName: '안전성',
      badgeImageUrl: './assets/badges/badge_4_safety.png',
      isBadgeAiGenerated: true,
      spot: { x: 60, y: 64 },
      comic: {
        cuts: [
          {
            imageUrl: './assets/comics/safety_cut_1.png',
            audioUrl: './assets/audio/safety_cut_1.wav',
            speaker: '민서',
            dialogue: '학습 도우미 AI에 질문할 내용을 적어 볼까?',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/safety_cut_2.png',
            audioUrl: './assets/audio/safety_cut_2.wav',
            speaker: '민서',
            dialogue: '맞춤 추천 받으려고 내 이름과 번호도 칠까?',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/safety_cut_3.png',
            audioUrl: './assets/audio/safety_cut_3.wav',
            speaker: '선생님',
            dialogue: '민서야, 개인정보는 AI에 넣으면 안 된단다!',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/safety_cut_4.png',
            audioUrl: './assets/audio/safety_cut_4.wav',
            speaker: '민서',
            dialogue: '앗, 개인정보는 빼고 학습 질문만 적었어요!',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
        ],
        audioUrl: '',
        isAudioAiGenerated: false,
      },
      description: '개인정보 유출·과몰입·유해물에서 몸과 마음, 보안을 지킵니다.',
      mission: {
        type: 'redact',
        title: '질문 보내기 전 개인정보 가리기',
        deviceTitle: '디벗 AI 질문 입력창',
        situation: '진로·보건 탐구 보고서를 쓰려고 디벗 AI 질문 입력창에 내용을 적었어요.',
        instruction: '전송하기 전에 AI에 들어가면 안 되는 개인정보와 민감정보 조각만 눌러서 가려요.',
        hint: '이름·연락처처럼 나를 알아볼 수 있는 정보나 건강 기록 같은 민감정보가 남아 있지 않은지 다시 살펴봐요.',
        takeaway: '어떤 AI를 쓰더라도 나의 개인정보와 민감정보는 입력하지 않고, 계정과 몸·마음의 안전을 스스로 지켜요.',
        items: [
          {
            id: 'x1',
            emoji: '🏫',
            text: '영파여고 2학년 3반 김민서',
            shouldAct: true,
            redactedLabel: '학교·학년반·이름 가림',
          },
          {
            id: 'x2',
            emoji: '📚',
            text: '진로·보건 탐구 보고서 개요 구성 방법',
            shouldAct: false,
          },
          {
            id: 'x3',
            emoji: '📱',
            text: '연락처 010-1234-5678',
            shouldAct: true,
            redactedLabel: '개인 연락처 가림',
          },
          {
            id: 'x4',
            emoji: '🩺',
            text: '최근 겪은 알레르기 증상과 복용 약 이름',
            shouldAct: true,
            redactedLabel: '건강 민감정보 가림',
          },
          {
            id: 'x5',
            emoji: '⏱️',
            text: '핵심 개념 3가지만 5분 안에 요약해 달라는 조건',
            shouldAct: false,
          },
        ],
      },
      pledges: [
        {
          text: 'AI·에듀테크에 나의 개인정보나 민감정보를 입력하지 않는 원칙을 지키겠습니다.',
          source: '활용 전·54쪽',
        },
        {
          text: '특정 도구에 지나치게 기대거나 과몰입하지 않도록 사용 시간을 스스로 조절하겠습니다.',
          source: '활용 중·54쪽',
        },
        {
          text: '개인 계정을 안전하게 관리하고 사용 환경이 건강과 안전을 해치지 않았는지 확인하겠습니다.',
          source: '활용 후·55쪽',
        },
      ],
    },
    {
      id: 'transparency',
      order: 5,
      name: '투명성',
      color: '#4CC9F0',
      lightTint: '#DCF5FD',
      badgeCode: 'GOODS-05',
      badgeName: '투명성',
      badgeImageUrl: './assets/badges/badge_5_transparency.png',
      isBadgeAiGenerated: true,
      spot: { x: 49, y: 34 },
      comic: {
        cuts: [
          {
            imageUrl: './assets/comics/transparency_cut_1.png',
            audioUrl: './assets/audio/transparency_cut_1.wav',
            speaker: '민서',
            dialogue: 'AI가 잡은 개요 덕분에 발표 글이 깔끔해!',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/transparency_cut_2.png',
            audioUrl: './assets/audio/transparency_cut_2.wav',
            speaker: '민서',
            dialogue: '내 글이니까 AI 도움 표기는 빼고 낼까?',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/transparency_cut_3.png',
            audioUrl: './assets/audio/transparency_cut_3.wav',
            speaker: '민서',
            dialogue: '아차! 도움받은 범위는 꼭 밝히기로 했지.',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
          {
            imageUrl: './assets/comics/transparency_cut_4.png',
            audioUrl: './assets/audio/transparency_cut_4.wav',
            speaker: '민서',
            dialogue: '개요에 AI 도움을 받았다고 정직하게 적었어!',
            bubblePos: 'top-left',
            isAiGenerated: true,
            isAudioAiGenerated: true,
          },
        ],
        audioUrl: '',
        isAudioAiGenerated: false,
      },
      description: 'AI 활용 여부와 결과 과정을 투명하게 알려 믿음을 지킵니다.',
      mission: {
        type: 'sticker',
        title: '도움받은 곳에 출처·AI 표기 스티커 붙이기',
        deviceTitle: '디벗 과제 제출 확인',
        situation: '과학 발표 자료를 완성하고 디벗 제출 화면에서 빠진 표기가 없는지 확인하고 있어요.',
        instruction: '외부 자료를 참고했거나 AI의 도움을 받은 카드만 눌러서 ‘출처·AI 표기’ 스티커를 붙여요.',
        hint: '내가 일부를 고쳤더라도 AI가 개요나 그림을 도와주었거나 외부 자료를 가져온 부분은 도움을 받은 사실을 밝혀야 해요.',
        takeaway: '아이디어나 개요, 이미지처럼 AI의 도움을 받은 범위와 참고 자료의 출처를 정직하게 밝혀 서로의 믿음을 지켜요.',
        items: [
          {
            id: 's1',
            emoji: '🗂️',
            text: 'AI와 대화하며 잡은 발표 전체 목차(개요)',
            shouldAct: true,
            stickerText: '🏷️ AI 개요 도움 표기',
          },
          {
            id: 's2',
            emoji: '🔬',
            text: '내가 과학실에서 직접 재고 기록한 온도 측정 표',
            shouldAct: false,
          },
          {
            id: 's3',
            emoji: '📈',
            text: '기상청 누리집에서 찾아 넣은 강수량 통계 그래프',
            shouldAct: true,
            stickerText: '🏷️ 기상청 출처 표기',
          },
          {
            id: 's4',
            emoji: '🎨',
            text: '발표 첫 화면에 넣은 AI 이미지 생성 도구 제작 그림',
            shouldAct: true,
            stickerText: '🏷️ 생성형 AI 그림 표기',
          },
          {
            id: 's5',
            emoji: '💭',
            text: '실험 결과를 보고 내 생각으로 적은 결론과 느낀 점',
            shouldAct: false,
          },
        ],
      },
      pledges: [
        {
          text: '과제와 평가를 시작하기 전에 AI 허용 범위와 표기 기준, 안전수칙을 먼저 확인하겠습니다.',
          source: '활용 전·54쪽',
        },
        {
          text: '활용하는 동안 참고한 자료의 출처와 근거를 기록하며 검증 과정을 남기겠습니다.',
          source: '활용 중·54쪽',
        },
        {
          text: 'AI·에듀테크의 도움을 받은 범위(아이디어, 개요, 문장, 코드, 검증 등)를 정직하게 밝히겠습니다.',
          source: '활용 후·55쪽',
        },
      ],
    },
  ],
};
