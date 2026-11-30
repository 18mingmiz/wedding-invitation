(() => {
  const cfg = window.WEDDING_CONFIG || {};
  const configured = Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
  const db = configured ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const $ = (s) => document.querySelector(s);

  const accountToggle = $(".account-toggle");
  accountToggle.addEventListener("click", () => {
    const list = $(".account-list");
    const open = list.hidden;
    list.hidden = !open;
    accountToggle.setAttribute("aria-expanded", String(open));
    accountToggle.textContent = open ? "계좌번호 접기" : "계좌번호 확인하기";
  });
  document.querySelectorAll("[data-copy]").forEach(btn => btn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = "복사됨"; }
    catch { btn.textContent = "복사 실패"; }
    setTimeout(() => btn.textContent = "복사", 1500);
  }));

  $(".guestbook-open").addEventListener("click", () => {
    const form = $("#guestbook-form");
    form.hidden = !form.hidden;
    $(".guestbook-open").textContent = form.hidden ? "방명록" : "닫기";
  });

  async function loadGuestbook() {
    const list = $("#guestbook-list");
    if (!db) { list.innerHTML = '<p class="empty">방명록 서비스 설정이 완료되면 등록된 글이 여기에 표시됩니다.</p>'; return; }
    const { data, error } = await db.from("guestbook").select("id,name,message,created_at").order("created_at", {ascending:false}).limit(100);
    if (error) { list.innerHTML = '<p class="empty">방명록을 불러오지 못했습니다.</p>'; return; }
    list.innerHTML = data.length ? "" : '<p class="empty">첫 축하 메시지를 남겨주세요.</p>';
    data.forEach(item => {
      const article = document.createElement("article"); article.className = "guest-entry";
      const name = document.createElement("strong"); name.textContent = item.name;
      const time = document.createElement("time"); time.textContent = new Date(item.created_at).toLocaleDateString("ko-KR");
      const message = document.createElement("p"); message.textContent = item.message;
      article.append(name,time,message); list.append(article);
    });
  }

  $("#guestbook-form").addEventListener("submit", async e => {
    e.preventDefault(); const form=e.currentTarget; const status=form.querySelector(".form-status");
    if (!db) { status.textContent="방명록 데이터베이스 설정이 아직 필요합니다."; return; }
    const fd=new FormData(form); status.textContent="등록 중...";
    const {error}=await db.from("guestbook").insert({name:String(fd.get("name")).trim(),message:String(fd.get("message")).trim()});
    if(error){status.textContent="등록하지 못했습니다. 잠시 후 다시 시도해 주세요.";return;}
    form.reset();status.textContent="방명록을 남겼습니다.";await loadGuestbook();
  });

  $("#rsvp-form").addEventListener("submit", async e => {
    e.preventDefault(); const form=e.currentTarget; const status=form.querySelector(".form-status");
    if (!db) { status.textContent="참석 회신 서비스 설정이 아직 필요합니다."; return; }
    const fd=new FormData(form); status.textContent="회신 전송 중...";
    const {error}=await db.from("rsvps").insert({
      name:String(fd.get("name")).trim(), attendance:fd.get("attendance"),
      guests:Number(fd.get("guests")), note:String(fd.get("note")||"").trim()
    });
    if(error){status.textContent="회신을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.";return;}
    form.reset();status.textContent="참석 여부가 전달되었습니다.";
  });

  const shareBtn=$("#share-button");
  shareBtn.addEventListener("click", async () => {
    const url=location.href;
    if(window.Kakao && cfg.KAKAO_JS_KEY){
      if(!Kakao.isInitialized()) Kakao.init(cfg.KAKAO_JS_KEY);
      Kakao.Share.sendDefault({
        objectType:"feed",
        content:{title:"이재동 · 황은실 백년가약",description:"2027년 3월 7일 일요일 오후 1시 · 경주 황룡원",imageUrl:new URL("assets/main.jpg?v=4",url).href,link:{mobileWebUrl:url,webUrl:url}},
        buttons:[{title:"청첩장 보기",link:{mobileWebUrl:url,webUrl:url}}]
      });
    } else if(navigator.share) {
      await navigator.share({title:"이재동 · 황은실 백년가약",text:"2027년 3월 7일 일요일 오후 1시 · 경주 황룡원",url});
    } else {
      try{await navigator.clipboard.writeText(url);shareBtn.textContent="청첩장 주소 복사됨";}catch{shareBtn.textContent="주소 복사 실패";}
    }
  });
  loadGuestbook();
})();