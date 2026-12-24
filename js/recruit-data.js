/* 학부연구생 모집 상태. 모집을 켜고 끄는 곳은 이 파일 하나입니다.

   open 을 true 로 바꾸면 첫 화면, 구성원 페이지(members.html),
   학부연구생 활동 페이지(join.html)의 문구가 함께 모집 중으로 바뀌고,
   false 로 되돌리면 모두 모집하지 않는 상태의 문구로 돌아갑니다.

   아래 조건은 켜져 있을 때 join.html 의 "모집 안내"에 나옵니다.
   비워 둔 항목("" 또는 [])은 그 줄을 보여 주지 않습니다. */
const RECRUIT = {
  open: false,

  period: "",   // 모집 기간   예: "2027.03.02 - 03.13"
  who: "",      // 지원 자격
  number: "",   // 모집 인원
  time: "",     // 활동 시간
  benefit: "",  // 활동 혜택
  submit: "",   // 제출 서류
  steps: [],    // 지원 절차   예: ["이메일로 신청", "면담", "결과 안내"]
};

/* 여기부터는 고치지 않아도 됩니다. 페이지에 적힌 기본 문구가 모집하지 않는
   상태이므로, 켜져 있을 때만 바꿔 씁니다. */
(function () {
  if (RECRUIT.open !== true) return;

  const setText = (name, text) =>
    document.querySelectorAll(`[data-recruit="${name}"]`).forEach((el) => { el.textContent = text; });
  const clean = (v) => String(v == null ? "" : v).trim();

  setText("home", "지금 학부연구생을 모집하고 있습니다. ");
  setText("home-link", "모집 안내 보기");
  setText("people", "지금 학부연구생을 모집하고 있습니다. 지원과 연구, 협업에 대한 문의를 받고 있습니다");
  setText("join", "지금 학부연구생을 모집하고 있습니다. 아래 모집 안내를 확인해 주세요.");
  document.querySelectorAll('[data-recruit="home-link"]').forEach((a) => { a.href = "join.html#recruit"; });

  const section = document.getElementById("recruit");
  if (!section) return;

  const dl = section.querySelector("dl");
  const addRow = (name, value) => {
    const row = document.createElement("div");
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = name;
    dd.append(value);
    row.append(dt, dd);
    dl.append(row);
  };
  [
    ["모집 기간", RECRUIT.period],
    ["지원 자격", RECRUIT.who],
    ["모집 인원", RECRUIT.number],
    ["활동 시간", RECRUIT.time],
    ["활동 혜택", RECRUIT.benefit],
    ["제출 서류", RECRUIT.submit],
  ].forEach(([name, value]) => { if (clean(value)) addRow(name, clean(value)); });

  const steps = [].concat(RECRUIT.steps || []).map(clean).filter(Boolean);
  if (steps.length) {
    const ol = document.createElement("ol");
    steps.forEach((s) => {
      const li = document.createElement("li");
      li.textContent = s;
      ol.append(li);
    });
    addRow("지원 절차", ol);
  }
  if (!dl.children.length) dl.remove();

  section.hidden = false;
  document.querySelectorAll('a[href="#recruit"]').forEach((a) => { a.hidden = false; });
})();
