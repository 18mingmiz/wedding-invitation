(() => {
  const c = window.WEDDING_CONFIG || {};

  const ok = Boolean(
    c.SUPABASE_URL &&
    c.SUPABASE_ANON_KEY &&
    window.supabase
  );

  const db = ok
    ? window.supabase.createClient(
        c.SUPABASE_URL,
        c.SUPABASE_ANON_KEY
      )
    : null;

  const login = document.querySelector("#login");
  const dash = document.querySelector("#dashboard");
  const status = login?.querySelector(".form-status");
  const target = document.querySelector("#rows");

  if (!login || !dash || !target) return;

  let rows = [];

  // =====================================
  // 관리자 화면 디자인
  // =====================================

  const style = document.createElement("style");

  style.textContent = `
    #rows {
      margin-top: 20px;
    }

    #rows .guest-entry {
      padding: 14px 0;
      border-bottom: 1px solid rgba(90, 78, 61, 0.2);
    }

    #rows .guest-entry strong {
      font-size: 15px;
      font-weight: 600;
    }

    #rows .guest-entry time {
      display: block;
      margin-top: 5px;
      font-size: 12px;
      color: #81796e;
      white-space: nowrap;
    }
  `;

  document.head.append(style);

  // =====================================
  // 날짜 및 시간 표시
  // =====================================

  function formatDateTime(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("ko-KR", {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true
    });
  }

  // =====================================
  // HTML 특수문자 처리
  // =====================================

  function escapeHtml(value) {
    return String(value ?? "").replace(
      /[&<>"']/g,
      (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]
    );
  }

  // =====================================
  // 로그인
  // =====================================

  login.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!db) {
      status.textContent =
        "config.js에 Supabase 설정을 입력하세요.";
      return;
    }

    const form = new FormData(login);

    const { error } = await db.auth.signInWithPassword({
      email: form.get("email"),
      password: form.get("password")
    });

    if (error) {
      status.textContent =
        "로그인 정보를 확인해 주세요.";
      return;
    }

    login.hidden = true;
    dash.hidden = false;

    await load();
  });

  // =====================================
  // 참석 회신 목록 불러오기
  // =====================================

  async function load() {
    const { data, error } = await db
      .from("rsvps")
      .select("name, attendance, created_at")
      .order("created_at", {
        ascending: false
      });

    if (error) {
      console.error(error);

      target.textContent =
        "회신 목록을 불러오지 못했습니다.";

      return;
    }

    rows = data || [];

    if (rows.length === 0) {
      target.textContent = "아직 회신이 없습니다.";
      return;
    }

    target.innerHTML = rows.map((r, index) => `
      <article class="guest-entry">
        <strong>
          ${index + 1}. ${escapeHtml(r.name)}
          · ${escapeHtml(r.attendance)}
        </strong>
        <time>
          ${escapeHtml(formatDateTime(r.created_at))}
        </time>
      </article>
    `).join("");
  }

  // =====================================
  // 로그아웃
  // =====================================

  const logoutButton = document.querySelector("#logout");

  if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
      await db.auth.signOut();
      location.reload();
    });
  }

  // =====================================
  // CSV 다운로드
  // =====================================

  const exportButton = document.querySelector("#export");

  if (exportButton) {
    exportButton.addEventListener("click", () => {
      const header = [
        "순번",
        "이름",
        "참석 여부",
        "회신 일시"
      ];

      const lines = [
        header,
        ...rows.map((r, index) => [
          index + 1,
          r.name,
          r.attendance,
          formatDateTime(r.created_at)
        ])
      ]
        .map((row) =>
          row.map((value) =>
            '"' + String(value ?? "").replace(/"/g, '""') + '"'
          ).join(",")
        )
        .join("\r\n");

      const blob = new Blob(
        ["\ufeff" + lines],
        { type: "text/csv;charset=utf-8" }
      );

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");

      a.href = url;
      a.download = "wedding-rsvp.csv";

      a.click();

      URL.revokeObjectURL(url);
    });
  }

})();
