
(() => {
  const c = window.WEDDING_CONFIG || {};
  const ok = c.SUPABASE_URL && c.SUPABASE_ANON_KEY;

  const db = ok
    ? supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY)
    : null;

  const login = document.querySelector("#login");
  const dash = document.querySelector("#dashboard");
  const status = login.querySelector(".form-status");

  let rows = [];

  // 회신 목록 정렬 디자인
  const style = document.createElement("style");
  style.textContent = `
  #rows {
  margin-top: 30px;
}
.guest-entry {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  text-align: left;
  padding: 8px 0;
  border-bottom: 1px solid #d8d3c8;
}

.guest-entry:last-child {
  border-bottom: none;
}

    .rsvp-entry-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      text-align: left;
    }

    .rsvp-entry-left strong {
      font-size: 16px;
      font-weight: 400;
      white-space: nowrap;
    }

    .rsvp-entry-left span {
      font-size: 14px;
      white-space: nowrap;
    }

    .guest-entry time {
      float: none;
      margin-left: auto;
      text-align: right;
      white-space: nowrap;
      flex-shrink: 0;
      font-size: 13px;
    }

    @media (max-width: 480px) {
      .rsvp-entry-left {
        gap: 5px;
      }

      .rsvp-entry-left strong,
      .rsvp-entry-left span {
        font-size: 12px;
      }

      .guest-entry time {
        font-size: 10px;
      }
    }
  `;
  document.head.append(style);

  // 관리자 로그인
  login.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!db) {
      status.textContent = "config.js에 Supabase 설정을 입력하세요.";
      return;
    }

    const f = new FormData(login);

    const { error } = await db.auth.signInWithPassword({
      email: f.get("email"),
      password: f.get("password")
    });

    if (error) {
      status.textContent = "로그인 정보를 확인해 주세요.";
      return;
    }

    login.hidden = true;
    dash.hidden = false;

    await load();
  });

  // 회신 목록 불러오기
  async function load() {
    const { data, error } = await db
      .from("rsvps")
      .select("name, attendance, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      dash.insertAdjacentText(
        "beforeend",
        " 회신 목록을 불러오지 못했습니다."
      );
      return;
    }

    rows = data || [];

    const target = document.querySelector("#rows");

    target.innerHTML = rows.map((r, index) => {
      const number = rows.length - index;

      return `
        <article class="guest-entry">
          <div class="rsvp-entry-left">
            <strong>${number}. ${escapeHtml(r.name)}</strong>
            <span>· ${escapeHtml(r.attendance)}</span>
          </div>
          <time>${formatDate(r.created_at)}</time>
        </article>
      `;
    }).join("") || "아직 회신이 없습니다.";
  }

  // 날짜와 시간 표시
  function formatDate(value) {
    const date = new Date(value);

    return date.toLocaleString("ko-KR", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    });
  }

  // HTML 문자 처리
  function escapeHtml(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  // 로그아웃
  document.querySelector("#logout").onclick = async () => {
    await db.auth.signOut();
    location.reload();
  };

  // CSV 다운로드
  document.querySelector("#export").onclick = () => {
    const header = [
      "순번",
      "이름",
      "참석 여부",
      "회신 일시"
    ];

    const lines = [
      header,
      ...rows.map((r, index) => [
        rows.length - index,
        r.name,
        r.attendance,
        r.created_at
      ])
    ].map((a) =>
      a.map((v) =>
        '"' + String(v ?? "").replace(/"/g, '""') + '"'
      ).join(",")
    ).join("\r\n");

    const blob = new Blob(
      ["\ufeff" + lines],
      { type: "text/csv;charset=utf-8" }
    );

    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "wedding-rsvp.csv";
    a.click();

    URL.revokeObjectURL(a.href);
  };
})();
