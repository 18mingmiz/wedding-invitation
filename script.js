(() => {
  const cfg = window.WEDDING_CONFIG || {};

  const configured = Boolean(
    cfg.SUPABASE_URL &&
    cfg.SUPABASE_ANON_KEY &&
    window.supabase
  );

  const db = configured
    ? window.supabase.createClient(
        cfg.SUPABASE_URL,
        cfg.SUPABASE_ANON_KEY
      )
    : null;

  const $ = (selector) => document.querySelector(selector);

  // =====================================
  // 방명록 디자인
  // =====================================

  const guestbookStyle = document.createElement("style");

  guestbookStyle.textContent = `
    .guestbook-list {
      width: 100%;
    }

    .guestbook-entry {
      display: grid;
      grid-template-columns: minmax(65px, 0.22fr) minmax(0, 1fr) auto;
      align-items: center;
      gap: 12px;
      padding: 13px 0;
      border-bottom: 1px solid rgba(90, 78, 61, 0.18);
      min-width: 0;
    }

    .guestbook-entry strong,
    .guestbook-entry p,
    .guestbook-entry time {
      margin: 0;
      min-width: 0;
    }

    .guestbook-entry strong,
    .guestbook-entry p {
      font-size: 14px;
    }

    .guestbook-entry strong {
      font-weight: 700;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .guestbook-entry p {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      line-height: 1.6;
    }

    .guestbook-entry time {
      white-space: nowrap;
      font-size: 12px;
      color: #81796e;
    }

    /* 페이지 버튼 */
    .guestbook-pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 5px;
      margin: 16px 0 4px;
      flex-wrap: wrap;
    }

    .guestbook-pagination button {
      min-width: 25px;
      min-height: 25px;
      padding: 3px 6px;
      border: 1px solid rgba(90, 78, 61, 0.35);
      background: transparent;
      color: inherit;
      font-family: inherit;
      font-size: 12px;
      line-height: 1;
      cursor: pointer;
    }

    .guestbook-pagination button[aria-current="page"] {
      background: #75664f;
      color: #fff;
      border-color: #75664f;
    }

    .guestbook-pagination button:disabled {
      opacity: 0.35;
      cursor: default;
    }

    /* 모바일 */
    @media (max-width: 480px) {
      .guestbook-entry {
        grid-template-columns: 64px minmax(0, 1fr) auto;
        gap: 7px;
        padding: 11px 0;
      }

      .guestbook-entry strong,
      .guestbook-entry p {
        font-size: 13px;
      }

      .guestbook-entry time {
        font-size: 10px;
      }
    }
  `;

  document.head.append(guestbookStyle);

  // =====================================
  // 계좌번호 복사
  // =====================================

  document.querySelectorAll("[data-copy]").forEach((button) => {
    button.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(
          button.getAttribute("data-copy") || ""
        );

        const original = button.textContent;
        button.textContent = "복사됨";

        setTimeout(() => {
          button.textContent = original;
        }, 1200);

      } catch (error) {
        alert("복사하지 못했습니다. 직접 복사해 주세요.");
      }
    });
  });

  // =====================================
  // 방명록 열기 / 닫기
  // =====================================

  const guestbookToggle = $(".guestbook-open");
  const guestbookForm = $("#guestbook-form");

  if (guestbookToggle && guestbookForm) {
    guestbookToggle.addEventListener("click", () => {
      guestbookForm.hidden = !guestbookForm.hidden;
    });
  }

  // =====================================
  // 방명록 입력 문구 변경
  // =====================================

  if (guestbookForm) {
    const nameLabel = guestbookForm
      .querySelector('input[name="name"]')
      ?.closest("label");

    const nameInput = guestbookForm.querySelector(
      'input[name="name"]'
    );

    if (nameLabel && nameInput) {
      const firstText = Array.from(nameLabel.childNodes).find(
        (node) =>
          node.nodeType === Node.TEXT_NODE &&
          node.textContent.trim()
      );

      if (firstText) {
        firstText.textContent = "성함";
      }

      nameInput.placeholder = "성함을 입력해 주세요";
      nameInput.setAttribute("aria-label", "성함");
    }
  }

  // =====================================
  // 방명록 페이지 설정
  // =====================================

  const guestbookList = $("#guestbook-list");

  const pageSize = 5;

  let guestbookEntries = [];
  let guestbookPage = 1;

  let pagination = null;

  if (guestbookList) {
    pagination = document.createElement("nav");

    pagination.className = "guestbook-pagination";

    pagination.setAttribute(
      "aria-label",
      "방명록 페이지"
    );

    pagination.hidden = true;

    guestbookList.insertAdjacentElement(
      "afterend",
      pagination
    );
  }

  // =====================================
  // 날짜 표시
  // =====================================

  function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    const year = date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      date.getDate()
    ).padStart(2, "0");

    return `${year}.${month}.${day}`;
  }

  // =====================================
  // 방명록 목록 표시
  // =====================================

  function renderGuestbook() {
    if (!guestbookList) return;

    guestbookList.replaceChildren();

    if (!guestbookEntries.length) {
      const empty = document.createElement("p");

      empty.className = "empty";

      empty.textContent =
        "첫 번째 축하 메시지를 남겨주세요.";

      guestbookList.append(empty);

      if (pagination) {
        pagination.hidden = true;
      }

      return;
    }

    const start = (guestbookPage - 1) * pageSize;

    const pageEntries = guestbookEntries.slice(
      start,
      start + pageSize
    );

    pageEntries.forEach((entry) => {
      const article = document.createElement("article");

      article.className = "guestbook-entry";

      const name = document.createElement("strong");
      name.textContent = entry.name;

      const message = document.createElement("p");
      message.textContent = entry.message;
      message.title = entry.message;

      const date = document.createElement("time");
      date.dateTime = entry.created_at;
      date.textContent = formatDate(entry.created_at);

      article.append(
        name,
        message,
        date
      );

      guestbookList.append(article);
    });

    renderPagination();
  }

  // =====================================
  // 페이지 이동 버튼
  // =====================================

  function renderPagination() {
    if (!pagination) return;

    const totalPages = Math.ceil(
      guestbookEntries.length / pageSize
    );

    pagination.replaceChildren();

    if (totalPages <= 1) {
      pagination.hidden = true;
      return;
    }

    pagination.hidden = false;

    // 이전
    const previous = document.createElement("button");

    previous.type = "button";
    previous.textContent = "이전";
    previous.disabled = guestbookPage === 1;

    previous.addEventListener("click", () => {
      if (guestbookPage > 1) {
        guestbookPage--;
        renderGuestbook();
      }
    });

    pagination.append(previous);

    // 페이지 번호
    for (let page = 1; page <= totalPages; page++) {
      const button = document.createElement("button");

      button.type = "button";
      button.textContent = String(page);

      if (page === guestbookPage) {
        button.setAttribute(
          "aria-current",
          "page"
        );
      }

      button.addEventListener("click", () => {
        guestbookPage = page;
        renderGuestbook();
      });

      pagination.append(button);
    }

    // 다음
    const next = document.createElement("button");

    next.type = "button";
    next.textContent = "다음";
    next.disabled = guestbookPage === totalPages;

    next.addEventListener("click", () => {
      if (guestbookPage < totalPages) {
        guestbookPage++;
        renderGuestbook();
      }
    });

    pagination.append(next);
  }

  // =====================================
  // Supabase 방명록 불러오기
  // =====================================

  async function loadGuestbook() {
    if (!guestbookList) return;

    if (!db) {
      guestbookList.textContent =
        "데이터베이스 설정을 확인해 주세요.";

      return;
    }

    guestbookList.textContent =
      "방명록을 불러오는 중입니다.";

    const { data, error } = await db
      .from("guestbook")
      .select("id, name, message, created_at")
      .order("created_at", {
        ascending: false
      });

    if (error) {
      console.error(error);

      guestbookList.textContent =
        "방명록을 불러오지 못했습니다.";

      if (pagination) {
        pagination.hidden = true;
      }

      return;
    }

    guestbookEntries = data || [];
    guestbookPage = 1;

    renderGuestbook();
  }

  // =====================================
  // 방명록 작성 및 저장
  // =====================================

  if (guestbookForm) {
    guestbookForm.addEventListener(
      "submit",
      async (event) => {
        event.preventDefault();

        if (!db) {
          alert("데이터베이스 설정을 확인해 주세요.");
          return;
        }

        const formData = new FormData(guestbookForm);

        const name = String(
          formData.get("name") || ""
        ).trim();

        const message = String(
          formData.get("message") || ""
        ).trim();

        if (!name || !message) {
          alert("성함과 축하 메시지를 입력해 주세요.");
          return;
        }

        const button = guestbookForm.querySelector(
          '[type="submit"]'
        );

        if (button) {
          button.disabled = true;
        }

        const { error } = await db
          .from("guestbook")
          .insert({
            name,
            message
          });

        if (button) {
          button.disabled = false;
        }

        if (error) {
          console.error(error);

          alert("방명록을 등록하지 못했습니다.");

          return;
        }

        guestbookForm.reset();

        await loadGuestbook();

        alert("방명록이 등록되었습니다.");
      }
    );
  }

  // =====================================
  // 참석 여부 회신
  // =====================================

  const rsvpForm = $("#rsvp-form");

  if (rsvpForm) {
    rsvpForm.addEventListener(
      "submit",
      async (event) => {
        event.preventDefault();

        if (!db) {
          alert("데이터베이스 설정을 확인해 주세요.");
          return;
        }

        const formData = new FormData(rsvpForm);

        const name = String(
          formData.get("name") || ""
        ).trim();

        const attendance = String(
          formData.get("attendance") || ""
        );

        if (
          !name ||
          !["참석", "불참"].includes(attendance)
        ) {
          alert("성함과 참석 여부를 입력해 주세요.");
          return;
        }

        const button = rsvpForm.querySelector(
          '[type="submit"]'
        );

        if (button) {
          button.disabled = true;
        }

        const { error } = await db
          .from("rsvps")
          .insert({
            name,
            attendance
          });

        if (button) {
          button.disabled = false;
        }

        if (error) {
          console.error(error);

          alert(
            "회신을 보내지 못했습니다. 잠시 후 다시 시도해 주세요."
          );

          return;
        }

        rsvpForm.reset();

        alert("참석 여부가 전달되었습니다.");
      }
    );
  }

  // =====================================
  // 카카오 공유
  // =====================================

  const shareButton = $("#share-button");

  if (
    shareButton &&
    window.Kakao &&
    cfg.KAKAO_JS_KEY
  ) {
    if (!window.Kakao.isInitialized()) {
      window.Kakao.init(cfg.KAKAO_JS_KEY);
    }

    shareButton.addEventListener("click", () => {
      window.Kakao.Share.sendDefault({
        objectType: "feed",

        content: {
          title: "이재동 · 황은실 전통혼례",

          description:
            "2027년 3월 7일 일요일 오후 1시, 경주 황룡원",

          imageUrl:
            window.location.origin +
            window.location.pathname,

          link: {
            mobileWebUrl: window.location.href,
            webUrl: window.location.href
          }
        },

        buttons: [{
          title: "청첩장 보기",

          link: {
            mobileWebUrl: window.location.href,
            webUrl: window.location.href
          }
        }]
      });
    });
  }

  // 최초 방명록 불러오기
  loadGuestbook();

})();
