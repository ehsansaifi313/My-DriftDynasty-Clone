
const $ = (s, p = document) => p.querySelector(s);
const $$ = (s, p = document) => [...p.querySelectorAll(s)];
const todayISO = () => {
  const d = new Date();
  const off = d.getTimezoneOffset();
  const local = new Date(d.getTime() - off * 60000);
  return local.toISOString().slice(0, 10);
};

//! Mock Data (later: swap to Firestore)
const COURSES = [
  { id:"starter", name:"Starter Drift 101", level:"Beginner", hrs:2, price:149,
    img:"assets/Beginner.jpg",
    bullets:["Skid pad basics","Weight transfer","Handbrake safety"] },
  { id:"proday", name:"Pro Day", level:"Intermediate", hrs:5, price:399,
    img:"assets/Intermediate.jpg",
    bullets:["Figure 8s","Clutch kick/Scandi flick","Telemetry review"] },
  { id:"tandem", name:"Tandem Lab", level:"Advanced", hrs:8, price:699,
    img:"assets/Advanced.jpg",
    bullets:["Lead/Follow","High-speed initiations","Pro certificate"] },
];

const SCHEDULE = [
  { date:"2025-09-05", track:"Karachi Autodrome", courseId:"starter", slots:8 },
  { date:"2025-09-12", track:"Lahore Speedway",  courseId:"proday",  slots:6 },
  { date:"2025-09-19", track:"Islamabad Circuit", courseId:"tandem",  slots:4 },
];

const INSTRUCTORS = [
  { name:"Ayan Khan",  title:"Lead Instructor",     img:"assets/Ayan-Khan.jpg" },
  { name:"Sara Malik", title:"Car Control Coach",   img:"assets/Sara-Malik.jpg" },
  { name:"Omar Farooq",title:"Telemetry Analyst",   img:"assets/Omar-Farooq.jpg" },
  { name:"Hiba Shah",  title:"Tandem Specialist",   img:"assets/Hiba-Shah.jpg" },
];

//! Utils
const fmtMoney = n => `$${Number(n).toLocaleString()}`;
const byId = id => COURSES.find(c=>c.id===id) || {};
const byCourseName = n => COURSES.find(c=>c.name===n);
const toNiceDate = iso => new Date(iso).toLocaleDateString(undefined,{weekday:'short', month:'short', day:'numeric', year:'numeric'});

//! Renderers
function renderCourses(){
  const wrap = $("#courseList");
  if(!wrap) return;
  wrap.innerHTML = COURSES.map(c => `
    <article class="card" data-course="${c.id}">
      <img class="card__media" src="${c.img}" alt="${c.name}" loading="lazy">
      <div class="card__body">
        <span class="badge">${c.level}</span>
        <h3 style="margin:.5rem 0">${c.name}</h3>
        <div class="card__meta">
          <span>⏱ ${c.hrs} hrs</span>
          <span>💸 ${fmtMoney(c.price)}</span>
        </div>
        <ul class="ticks" style="margin-top:10px">${c.bullets.map(b=>`<li>${b}</li>`).join("")}</ul>
      </div>
      <div class="card__actions">
        <button class="btn btn--ghost" data-book="${c.id}">Book</button>
        <a class="btn" href="#schedule">See dates</a>
      </div>
    </article>
  `).join("");
}

function renderSchedule(filters = {}){
  const t = $("#scheduleTable");
  if(!t) return;
  const { courseId = "all", track = "all" } = filters;
  const rows = SCHEDULE
    .filter(r => (courseId==="all" || r.courseId===courseId) && (track==="all" || r.track===track))
    .map(r=>{
      const course = byId(r.courseId);
      return `
        <tr>
          <td>${toNiceDate(r.date)}</td>
          <td>${r.track}</td>
          <td>${course.name || "-"}</td>
          <td>${r.slots}</td>
          <td><button class="btn btn--primary" data-book-by='${course.id}|${r.date}'>Book</button></td>
        </tr>
      `;
    }).join("");

  t.innerHTML = `
    <div style="display:flex;gap:10px;align-items:center;padding:10px;border-bottom:1px solid var(--border)">
      <label>Course
        <select id="schCourse" style="margin-left:6px">
          <option value="all">All</option>
          ${COURSES.map(c=>`<option value="${c.id}">${c.name}</option>`).join("")}
        </select>
      </label>
      <label>Track
        <select id="schTrack" style="margin-left:6px">
          <option value="all">All</option>
          ${[...new Set(SCHEDULE.map(s=>s.track))].map(tr=>`<option value="${tr}">${tr}</option>`).join("")}
        </select>
      </label>
    </div>
    <table>
      <thead><tr><th>Date</th><th>Track</th><th>Course</th><th>Slots</th><th></th></tr></thead>
      <tbody>${rows || `<tr><td colspan="5">No matching dates rn 😪</td></tr>`}</tbody>
    </table>
  `;

  $("#schCourse").value = courseId;
  $("#schTrack").value  = track;

  //! filter handlers
  $("#schCourse").addEventListener("change", (e)=>{
    renderSchedule({ courseId: e.target.value, track: $("#schTrack").value });
  });
  $("#schTrack").addEventListener("change", (e)=>{
    renderSchedule({ courseId: $("#schCourse").value, track: e.target.value });
  });
}

function renderInstructors(){
  const g = $("#instructorGrid");
  if(!g) return;
  g.innerHTML = INSTRUCTORS.map(i=>`
    <div class="inst" tabindex="0" aria-label="${i.name}, ${i.title}">
      <img src="${i.img}" alt="${i.name}" loading="lazy">
      <h4>${i.name}</h4>
      <p>${i.title}</p>
    </div>
  `).join("");
}

//! Booking Modal (accessible)
const modal = $("#bookingModal");
const bookingForm = $("#bookingForm");

function hydrateBookingSelect(){
  const sel = $("#bookingModal select[name='course']");
  if(!sel) return;
  sel.innerHTML = `<option value="">Select course</option>` + COURSES.map(c=>`<option value="${c.id}">${c.name}</option>`).join("");
}

function openBooking(courseId, date){
  if(!modal) return;
  const sel = $("#bookingModal select[name='course']");
  const dateInput = $("#bookingModal input[name='date']");
  dateInput.min = todayISO(); // no past bookings
  if(courseId) sel.value = courseId;
  if(date)     dateInput.value = date;
  lastActive = document.activeElement;
  modal.showModal();
  //! focus first field
  $("#bookingForm [name='fullName']").focus();
}

function closeBooking(){
  if(!modal || !modal.open) return;
  modal.close();
  lastActive?.focus?.();
}

let lastActive = null;

function attachModalEvents(){
  if(!modal) return;
  $("#closeBooking")?.addEventListener("click", (e)=>{ e.preventDefault(); closeBooking(); });
  modal.addEventListener("cancel", (e)=>{ e.preventDefault(); closeBooking(); });
  modal.addEventListener("click", (e)=>{
    const rect = $(".modal__card").getBoundingClientRect();
    const inside = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
    if(!inside) closeBooking();
  });
  //! trap focus
  modal.addEventListener("keydown", (e)=>{
    if(e.key !== "Tab") return;
    const focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal).filter(el=>!el.disabled);
    const first = focusables[0], last = focusables[focusables.length-1];
    if(e.shiftKey && document.activeElement === first){ last.focus(); e.preventDefault(); }
    else if(!e.shiftKey && document.activeElement === last){ first.focus(); e.preventDefault(); }
  });
}

function echoBookingToLocal(fObj){
  try{
    const key = "drift_last_booking";
    localStorage.setItem(key, JSON.stringify({...fObj, ts: Date.now()}));
  }catch{}
}

function preloadBookingNote(){
  try{
    const raw = localStorage.getItem("drift_last_booking");
    if(!raw) return;
    const data = JSON.parse(raw);
    const note = $("#bookingNote");
    if(note){
      const c = byId(data.course)?.name || data.course;
      note.textContent = `Last booking: ${data.fullName} → ${c} on ${toNiceDate(data.date)}`;
      setTimeout(()=> note.textContent = "", 3000);
    }
  }catch{}
}

//! Forms
function handleBooking(e){
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target).entries());
  //! soft validation
  if(!/^[a-zA-Z\s]{3,}$/.test(f.fullName || "")){
    msg("#bookingNote","Name zara sahi likh bro 🙏"); return;
  }
  if(!/^\S+@\S+\.\S+$/.test(f.email || "")){
    msg("#bookingNote","Valid email required"); return;
  }
  if(!f.course || !f.date){ msg("#bookingNote","Course + date select karo."); return; }

  //! pretend success
  msg("#bookingNote","Booked! Email sent (mock) ✅");
  echoBookingToLocal(f);
  //! reset + close
  setTimeout(()=>{ $("#bookingNote").textContent=""; closeBooking(); e.target.reset(); }, 1400);
}

function handleContact(e){
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  if(!data.name || !/^\S+@\S+\.\S+$/.test(data.email || "") || !data.message){
    msg("#contactNote","Please fill all the fields 🙏"); return;
  }
  msg("#contactNote","Thanks! We'll reply ASAP. (Mock)");
  setTimeout(()=> $("#contactNote").textContent = "", 1500);
}

function msg(sel, text){ const el = $(sel); if(el) el.textContent = text; }

//! Nav / UX
function setupNav(){
  $("#burger")?.addEventListener("click", ()=> $(".nav__links").classList.toggle("show"));
  $$(".nav__links a").forEach(a=>{
    a.addEventListener("click", ()=> $(".nav__links").classList.remove("show"));
    a.addEventListener("click", e=>{
      const href = a.getAttribute("href");
      if(href?.startsWith("#")){
        e.preventDefault();
        document.querySelector(href)?.scrollIntoView({behavior:"smooth", block:"start"});
      }
    });
  });
}

function heroCounters(){
  //! cute micro: animate numbers on view
  const targets = $$(".hero__stats strong");
  if(!targets.length) return;
  const obs = new IntersectionObserver(entries=>{
    entries.forEach(en=>{
      if(!en.isIntersecting) return;
      const el = en.target;
      const end = parseInt(el.textContent.replace(/\D/g,"")) || 0;
      const dur = 700, start = performance.now();
      const step = now=>{
        const p = Math.min(1, (now - start)/dur);
        el.textContent = Math.round(end * p) + (/\+$/.test(el.nextElementSibling?.textContent || "") ? "+" : "");
        if(p<1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      obs.unobserve(el);
    });
  },{threshold:0.6});
  targets.forEach(t=>obs.observe(t));
}

function fadeInOnScroll(){
  const els = $$(".card, .inst, .price, .masonry img");
  const obs = new IntersectionObserver(es=>{
    es.forEach(e=>{
      if(e.isIntersecting){
        e.target.style.transition = "opacity .5s ease, transform .5s ease";
        e.target.style.opacity = 1; e.target.style.transform = "translateY(0)";
        obs.unobserve(e.target);
      }
    });
  },{threshold:0.2});
  els.forEach(el=>{
    el.style.opacity = 0.001; el.style.transform = "translateY(12px)";
    obs.observe(el);
  });
}

//! Event Wiring
function wireActions(){
  //! global open-book buttons
  $$("#openBooking, #openBookingHero").forEach(b=> b.addEventListener("click", ()=> openBooking()));
  //! card-level book
  $("#courseList")?.addEventListener("click", (e)=>{
    const btn = e.target.closest("[data-book]");
    if(btn) openBooking(btn.getAttribute("data-book"));
  });
  //! schedule table book
  $("#scheduleTable")?.addEventListener("click", (e)=>{
    const btn = e.target.closest("[data-book-by]");
    if(!btn) return;
    const [courseId, date] = btn.getAttribute("data-book-by").split("|");
    openBooking(courseId, date);
  });
  //! pricing section inline book buttons
  $$(".openBookingInline").forEach(b=> b.addEventListener("click", ()=> openBooking()));
  //! toTop
  $("#toTop")?.addEventListener("click", (e)=>{ e.preventDefault(); window.scrollTo({top:0,behavior:"smooth"}); });
}

//! Boot 
function boot(){
  renderCourses();
  renderSchedule();     //! with filters
  renderInstructors();
  hydrateBookingSelect();
  setupNav();
  heroCounters();
  fadeInOnScroll();
  attachModalEvents();
  preloadBookingNote();

  $("#year").textContent = new Date().getFullYear();
  $("#bookingForm")?.addEventListener("submit", handleBooking);
  $("#contactForm")?.addEventListener("submit", handleContact);
}

document.addEventListener("DOMContentLoaded", boot);
