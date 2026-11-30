(() => {
 const c=window.WEDDING_CONFIG||{}, ok=c.SUPABASE_URL&&c.SUPABASE_ANON_KEY;
 const db=ok?supabase.createClient(c.SUPABASE_URL,c.SUPABASE_ANON_KEY):null;
 const login=document.querySelector("#login"), dash=document.querySelector("#dashboard"), status=login.querySelector(".form-status");
 let rows=[];
 login.addEventListener("submit",async e=>{e.preventDefault();if(!db){status.textContent="config.js에 Supabase 설정을 입력하세요.";return;}
 const f=new FormData(login);const {error}=await db.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});
 if(error){status.textContent="로그인 정보를 확인해 주세요.";return;}login.hidden=true;dash.hidden=false;await load();});
 async function load(){const {data,error}=await db.from("rsvps").select("*").order("created_at",{ascending:false});if(error){dash.insertAdjacentText("beforeend"," 회신 목록을 불러오지 못했습니다.");return;}rows=data||[];
 const target=document.querySelector("#rows");target.innerHTML=rows.map(r=>`<article class="guest-entry"><strong>${escapeHtml(r.name)}</strong> · ${escapeHtml(r.attendance)} · 동행 ${r.guests}<p>${escapeHtml(r.note||"")}</p><time>${new Date(r.created_at).toLocaleString("ko-KR")}</time></article>`).join("")||"아직 회신이 없습니다.";}
 function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
 document.querySelector("#logout").onclick=async()=>{await db.auth.signOut();location.reload();};
 document.querySelector("#export").onclick=()=>{const header=["이름","참석 여부","동행 인원","전달 사항","회신 날짜"];const lines=[header,...rows.map(r=>[r.name,r.attendance,r.guests,r.note,r.created_at])].map(a=>a.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const blob=new Blob(["\ufeff"+lines],{type:"text/csv;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="wedding-rsvp.csv";a.click();URL.revokeObjectURL(a.href);};
})();