/* 강의 자료를 고치는 곳은 이 파일 하나입니다. 화면은 js/lectures.js가 그립니다.

   맨 위에는 오늘 날짜에 맞는 학기의 과목과 자료가 나옵니다. 학기가 끝나면
   다음 학기 과목으로 저절로 바뀌고, 지난 학기 자료 링크는 화면에서 빠집니다.
   미리 보기: lectures.html?date=2027-09-10

   ── 자료 올리기 ──
   textbook(교과서), slides(강의자료), games(게임)에 한 줄씩 적습니다.
   비워 두면 "준비 중"으로 나옵니다.

     textbook: [
       { label: "전체 교재", file: "files/lectures/design-decision/textbook.pdf", size: "10MB" },
     ],
     slides: [   // 새 자료를 맨 위에. 5개가 넘으면 나머지는 접힙니다
       { label: "2주차 문제 정의", file: "files/lectures/design-decision/w02.pptx", size: "4MB" },
       { label: "1주차 오리엔테이션", file: "https://drive.google.com/..." },
     ],
     games: [
       { label: "게임 이름", file: "games/게임-폴더/", note: "팀 활동, 50분" },
     ],

   file에는 이 저장소 안의 경로나 https:// 주소를 적습니다. size와 note는 없어도 됩니다.
   여기 올린 파일은 수강생이 아니어도 받을 수 있습니다. 화면에서 링크가 빠져도
   파일 주소를 아는 사람은 계속 받을 수 있으니, 막으려면 파일도 지웁니다. */

/* 개강일과 종강일 (월-일). 종강 다음 날부터 다음 학기가 맨 위에 나옵니다 */
const LECTURE_TERMS = {
  spring: { name: "봄학기", start: "03-02", end: "06-21" },
  fall:   { name: "가을학기", start: "09-01", end: "12-21" },
};

/* 지금 맡고 있는 과목. season은 열리는 학기, since는 처음 연 학기 */
const COURSES = [
  {
    id: "innovation-bm",
    season: "spring",
    name: "기술 혁신과 비즈니스 모델",
    en: "Technological Innovation and Business Models",
    level: "Undergraduate",
    since: "2025 SPRING",
    desc: "기술혁신의 개념과 모형을 배우고, 기술을 수익 구조로 바꾸는 비즈니스 모델을 가치사슬형과 플랫폼형으로 나누어 분석하고 설계합니다.",
    textbook: [],
    slides: [],
    games: [],
  },
  {
    id: "design-decision",
    season: "spring",
    name: "AI 기반 디자인 의사결정",
    en: "AI-Augmented Design Decision-Making",
    level: "Undergraduate",
    since: "2027 SPRING",
    desc: "AI가 만든 여러 안을 비교하고, 어떤 근거로 하나를 골랐는지 설명하는 방법을 배웁니다. 문제 정의부터 선택과 검증까지 개인 실습으로 진행합니다.",
    textbook: [],
    slides: [],
    games: [],
  },
  {
    id: "ie-intro",
    season: "fall",
    name: "산업경영공학개론",
    en: "Introduction to Industrial & Management Engineering",
    level: "Undergraduate",
    since: "2021 SPRING",
    desc: "산업경영공학이 다루는 분야를 처음 배우는 과목입니다. 경영, 제조, 서비스 시스템의 설계와 경제성, 수리, 통계 분석, 자원과 품질 관리의 기초를 다룹니다.",
    textbook: [],
    slides: [],
    games: [],
  },
  {
    id: "mot",
    season: "fall",
    name: "기술경영",
    en: "Management of Technology",
    level: "Undergraduate",
    since: "2021 FALL",
    desc: "기술을 기업의 전략 자산으로 다루는 방법을 배웁니다. 전략 분석과 기획, 프로젝트 평가, 기술지식의 창출과 확산을 다룹니다.",
    textbook: [],
    slides: [],
    games: [],
  },
  {
    id: "smart-service",
    season: "fall",
    name: "스마트 서비스 공학",
    en: "Smart Service Engineering",
    level: "Undergraduate",
    since: "2022 FALL",
    desc: "서비스 전략 수립부터 설계, 개발, 운영, 평가까지의 과정과 여기에 쓰는 분석 기법을 배웁니다.",
    textbook: [],
    slides: [],
    games: [],
  },
];

/* 더 이상 맡지 않는 과목. 최근에 끝난 순서 */
const PAST_COURSES = [
  { name: "인간공학 및 작업관리", en: "Ergonomics & Work Design", level: "Undergraduate", period: "2021 SPRING - 2026 SPRING" },
  { name: "컴퓨터정보통신 및 산업경영공학 전공탐색세미나", level: "Undergraduate", period: "2025 SPRING - 2026 SPRING" },
  { name: "테크놀로지 인텔리전스", en: "Technology Intelligence", level: "Graduate", period: "2024 SPRING 개설" },
  { name: "텍스트 애널리틱스", en: "Text Analytics", level: "Graduate", period: "2022 FALL 개설" },
  { name: "산업공학개론", en: "Introduction to Industrial Engineering", level: "Undergraduate", period: "2017 FALL - 2019 FALL", at: "Seoul National University" },
];
