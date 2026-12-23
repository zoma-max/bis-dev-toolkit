/* Monetag integration: leave disabled until your approved Zone IDs are available. */
const MONETAG_CONFIG = {
  enabled: false,
  directLink: "https://uplcm.com/4/12550391",
  directLinkEnabled: true,
  inPagePushZoneId: "",
  vignetteZoneId: "",
  bannerZoneId: ""
};

const SQL_TEMPLATES = {
  postgres: `-- PostgreSQL starter schema\nCREATE TABLE students (\n  student_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  full_name VARCHAR(120) NOT NULL,\n  email VARCHAR(255) NOT NULL UNIQUE\n);\n\nCREATE TABLE courses (\n  course_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,\n  course_code VARCHAR(20) NOT NULL UNIQUE,\n  title VARCHAR(160) NOT NULL,\n  credit_hours NUMERIC(3,1) NOT NULL CHECK (credit_hours > 0)\n);\n\nCREATE TABLE enrollments (\n  student_id INTEGER REFERENCES students(student_id),\n  course_id INTEGER REFERENCES courses(course_id),\n  semester VARCHAR(20) NOT NULL,\n  grade CHAR(2),\n  PRIMARY KEY (student_id, course_id, semester)\n);`,
  mysql: `-- MySQL starter schema\nCREATE TABLE students (\n  student_id INT AUTO_INCREMENT PRIMARY KEY,\n  full_name VARCHAR(120) NOT NULL,\n  email VARCHAR(255) NOT NULL UNIQUE\n);\n\nCREATE TABLE courses (\n  course_id INT AUTO_INCREMENT PRIMARY KEY,\n  course_code VARCHAR(20) NOT NULL UNIQUE,\n  title VARCHAR(160) NOT NULL,\n  credit_hours DECIMAL(3,1) NOT NULL CHECK (credit_hours > 0)\n);\n\nCREATE TABLE enrollments (\n  student_id INT NOT NULL,\n  course_id INT NOT NULL,\n  semester VARCHAR(20) NOT NULL,\n  grade CHAR(2),\n  PRIMARY KEY (student_id, course_id, semester),\n  FOREIGN KEY (student_id) REFERENCES students(student_id),\n  FOREIGN KEY (course_id) REFERENCES courses(course_id)\n);`
};
const grades = { A:4, "A-":3.7, "B+":3.3, B:3, "B-":2.7, "C+":2.3, C:2, "C-":1.7, "D+":1.3, D:1, F:0 };
const gradeOptions = Object.keys(grades).map(g => `<option value="${g}">${g} — ${grades[g].toFixed(1)}</option>`).join("");
const $ = s => document.querySelector(s);

function isValidExternalUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function openDirectLink() {
  const url = (MONETAG_CONFIG.directLink || "").trim();
  if (!MONETAG_CONFIG.directLinkEnabled || !isValidExternalUrl(url)) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

function initDirectLinkButtons() {
  const directLink = (MONETAG_CONFIG.directLink || "").trim();
  const active = MONETAG_CONFIG.directLinkEnabled && isValidExternalUrl(directLink);

  document.querySelectorAll("[data-monetag-direct-link]").forEach(el => {
    if (!active) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    if (el.tagName === "A") {
      el.href = directLink;
      el.target = "_blank";
      el.rel = "noopener noreferrer";
    } else {
      el.addEventListener("click", openDirectLink);
    }
  });
}

function initAds() {
  // Reserved containers maintain their dimensions. With empty IDs and enabled=false they remain inert.
  document.querySelectorAll("[data-ad-slot]").forEach(slot => {
    const zoneId = MONETAG_CONFIG.bannerZoneId.trim();
    if (!MONETAG_CONFIG.enabled || !zoneId) { slot.hidden = true; return; }
    slot.hidden = false;
    // Paste only the official Monetag banner integration snippet here after creating a real zone.
    // Keep it scoped to this container; never add forced clicks, redirects, or fake traffic.
    slot.dataset.zoneId = zoneId;
  });
  initDirectLinkButtons();
}
function addCourse(name="", credits="3", grade="A") {
  const row = document.createElement("div"); row.className = "course-row";
  row.innerHTML = `<div class="field"><label>اسم المادة</label><input class="course-name" maxlength="40" placeholder="مثال: قواعد بيانات" value=""></div><div class="field"><label>الساعات</label><input class="course-credits" type="number" min="0.5" max="30" step="0.5" value=""></div><div class="field"><label>التقدير</label><select class="course-grade">${gradeOptions}</select></div><button class="remove-course" type="button" aria-label="حذف المادة">×</button>`;
  row.querySelector(".course-name").value = name; row.querySelector(".course-credits").value = credits; row.querySelector(".course-grade").value = grade;
  row.querySelectorAll("input,select").forEach(el => el.addEventListener("input", calculateGPA));
  row.querySelector(".remove-course").addEventListener("click", () => { row.remove(); calculateGPA(); });
  $("#course-list").append(row); calculateGPA();
}
function calculateGPA() {
  let points=0, total=0;
  document.querySelectorAll(".course-row").forEach(row => { const c=Number(row.querySelector(".course-credits").value); if(c>0 && Number.isFinite(c)){ points += c*grades[row.querySelector(".course-grade").value]; total += c; } });
  const gpa = total ? points/total : 0; $("#gpa-value").innerHTML = `${gpa.toFixed(2)} <small>/ 4.00</small>`;
  $("#gpa-label").textContent = total ? (gpa>=3.5?"ممتاز":gpa>=3?"جيد جداً":gpa>=2?"جيد":gpa>=1?"مقبول":"يحتاج تحسين") : "أضف موادك";
}
function renderNotes(filter="") {
  let notes=[]; try { notes=JSON.parse(localStorage.getItem("bis-toolkit-notes")||"[]"); } catch {}
  const list=$("#notes-list"); list.replaceChildren();
  const filtered=notes.filter(n => `${n.title} ${n.body}`.toLocaleLowerCase().includes(filter.toLocaleLowerCase()));
  if(!filtered.length){ const empty=document.createElement("p"); empty.className="empty-notes"; empty.textContent=notes.length?"ما لقينا ملاحظات تطابق البحث.":"ما عندك ملاحظات بعد — أضف أول فكرة فوق."; list.append(empty); return; }
  filtered.forEach(note => { const card=document.createElement("article"); card.className="note-item"; const title=document.createElement("h4"); title.textContent=note.title; const body=document.createElement("p"); body.textContent=note.body; const actions=document.createElement("div"); actions.className="note-actions";
    const copy=document.createElement("button"); copy.type="button"; copy.textContent="نسخ"; copy.addEventListener("click",()=>copyText(`${note.title}\n${note.body}`,copy));
    const del=document.createElement("button"); del.type="button"; del.textContent="حذف"; del.className="delete-note"; del.addEventListener("click",()=>{saveNotes(notes.filter(n=>n.id!==note.id));renderNotes($("#note-search").value)});
    actions.append(copy,del); card.append(title,body,actions); list.append(card);
  });
}
function saveNotes(notes) { localStorage.setItem("bis-toolkit-notes",JSON.stringify(notes)); }
async function copyText(text,button) { try { await navigator.clipboard.writeText(text); const old=button.textContent; button.textContent="تم النسخ ✓"; setTimeout(()=>button.textContent=old,1400); } catch { button.textContent="تعذر النسخ"; } }
function init() {
  const theme=localStorage.getItem("bis-toolkit-theme"); if(theme==="light") document.body.classList.add("light");
  $("#theme-toggle").addEventListener("click",()=>{document.body.classList.toggle("light");localStorage.setItem("bis-toolkit-theme",document.body.classList.contains("light")?"light":"dark")});
  $("#add-course").addEventListener("click",()=>addCourse()); addCourse("",3,"A");
  document.querySelectorAll(".sql-tab").forEach(tab=>tab.addEventListener("click",()=>{document.querySelectorAll(".sql-tab").forEach(t=>{t.classList.remove("active");t.setAttribute("aria-selected","false")});tab.classList.add("active");tab.setAttribute("aria-selected","true");$("#sql-code").textContent=SQL_TEMPLATES[tab.dataset.dialect]}));
  $("#sql-code").textContent=SQL_TEMPLATES.postgres; $("#copy-sql").addEventListener("click",e=>copyText($("#sql-code").textContent,e.currentTarget));
  $("#note-form").addEventListener("submit",e=>{e.preventDefault();let notes=[];try{notes=JSON.parse(localStorage.getItem("bis-toolkit-notes")||"[]")}catch{}notes.unshift({id:Date.now().toString(),title:$("#note-title").value.trim(),body:$("#note-body").value.trim()});saveNotes(notes);e.currentTarget.reset();renderNotes($("#note-search").value)});
  $("#note-search").addEventListener("input",e=>renderNotes(e.target.value)); renderNotes(); initAds();
}
document.addEventListener("DOMContentLoaded",init);
