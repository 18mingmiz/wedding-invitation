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

  // 계좌 영역 열기/닫기
  const accountToggle = $("#account-toggle");
  const accountDetails = $("#account-details");

  if (accountToggle && accountDetails) {
    accountToggle.addEventListener("click", () => {
      const hidden = accountDetails.hidden;
      accountDetails.hidden = !hidden;
      accountToggle.setAttribute("aria-expanded", String(hidden));
    });
  }

  // 계좌번호 복사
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

  // 방명록 열기/닫기
  const guestbookToggle = $("#guestbook-toggle");
  const guestbookSection = $("#guestbook-section");

  if (guestbookToggle && guestbookSection) {
    guestbookToggle.addEventListener("click", () => {
      const hidden = guestbookSection.hidden;
      guestbookSection.hidden = !hidden;
      guestbookToggle.setAttribute("aria-expanded", String(hidden));
    });
  }

  // 방명록 불러오기
  const guestbookList = $("#guestbook-list");

  async function loadGuestbook() {
    if (!guestbookList) return;

    if (!db) {
      guestbookList.textContent = "데이터베이스 설정을 확인해 주세요.";
      return;
    }

    const { data, error } = await db
      .from("guestbook")
      .select("id, name, message, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      guestbookList.textContent = "방명록을 불러오지 못했습니다.";
      return;
    }

    guestbookList.replaceChildren();

    if (!data || data.length === 0) {
      guestbookList.textContent = "첫 번째 축하 메시지를 남겨주세요.";
      return;
    }

    data.forEach((entry) => {
      const article = document.createElement("article");
      article.className = "guestbook-entry";

      const name = document.createElement("strong");
      name.textContent = entry.name;

      const message = document.createElement("p");
      message.textContent = entry.message;

      const date = document.createElement("time");
      date.dateTime = entry.created_at;
      date.textContent = new Date(
        entry.created_at
      ).toLocaleDateString("ko-KR");

      article.append(name, message, date);
      guestbookList.append(article);
    });
  }

  // 방명록 작성
  const guestbookForm = $("#guestbook-form");

  if (guestbookForm) {
    guestbookForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!db) {
        alert("데이터베이스 설정을 확인해 주세요.");
        return;
      }

      const formData = new FormData(guestbookForm);
      const name = String(formData.get("name") || "").trim();
      const message = String(formData.get("message") || "").trim();

      if (!name || !message) {
        alert("이름과 내용을 입력해 주세요.");
        return;
      }

      const button = guestbookForm.querySelector('[type="submit"]');
      if (button) button.disabled = true;

      const { error } = await db
        .from("guestbook")
        .insert({ name, message });

      if (button) button.disabled = false;

      if (error) {
        console.error(error);
        alert("방명록을 등록하지 못했습니다.");
        return;
      }

      guestbookForm.reset();
      await loadGuestbook();
      alert("방명록이 등록되었습니다.");
    });
  }

  // 참석 여부 회신
  const rsvpForm = $("#rsvp-form");

  if (rsvpForm) {
    rsvpForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!db) {
        alert("데이터베이스 설정을 확인해 주세요.");
        return;
      }

      const formData = new FormData(rsvpForm);
      const name = String(formData.get("name") || "").trim();
      const attendance = String(
        formData.get("attendance") || ""
      );

      if (!name || !["참석", "불참"].includes(attendance)) {
        alert("성함과 참석 여부를 입력해 주세요.");
        return;
      }

      const button = rsvpForm.querySelector('[type="submit"]');
      if (button) button.disabled = true;

      const { error } = await db
        .from("rsvps")
        .insert({ name, attendance });

      if (button) button.disabled = false;

      if (error) {
        console.error(error);
        alert("회신을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
        return;
      }

      rsvpForm.reset();
      alert("참석 여부가 전달되었습니다.");
    });
  }

  // 카카오 공유 버튼이 있을 때만 실행
  const shareButton = $("#share-button");

  if (shareButton && window.Kakao && cfg.KAKAO_JS_KEY) {
    if (!window.Kakao.isInitialized()) {
      window.Kakao.init(cfg.KAKAO_JS_KEY);
    }

    shareButton.addEventListener("click", () => {
      window.Kakao.Share.sendDefault({
        objectType: "feed",
        content: {
          title: "이재동 · 황은실 전통혼례",
          description: "2027년 3월 7일 일요일 오후 1시, 경주 황룡원",
          imageUrl: window.location.origin + window.location.pathname,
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

  loadGuestbook();
})();
