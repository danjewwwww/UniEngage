"use strict";
const ICONS = {
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4-4"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/>',
  wrench:
    '<path d="M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14a5 5 0 0 1 5 5"/>',
  trophy:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v2a3 3 0 0 0 4 3M16 6h4v2a3 3 0 0 1-4 3M12 13v4M8 20h8"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.2 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  logout: '<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
};
const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;
const CATS = [
  { k: "curriculum", l: "Curriculum", i: "book" },
  { k: "cocurricular", l: "Co-Curricular", i: "user" },
  { k: "social", l: "Social", i: "heart" },
  { k: "seminar", l: "Seminar", i: "bell" },
  { k: "workshop", l: "Workshop", i: "wrench" },
  { k: "cultural", l: "Cultural", i: "globe" },
  { k: "competition", l: "Competition", i: "trophy" },
];
const cat = (k) => CATS.find((c) => c.k === k) || CATS[0];
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const pad = (n) => String(n).padStart(2, "0");
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const addDays = (n) => {
  const d = today();
  d.setDate(d.getDate() + n);
  return iso(d);
};
const parse = (s) => new Date(s + "T00:00:00");
const daysFrom = (s) => Math.round((parse(s) - today()) / 864e5);
const fShort = (s) => parse(s).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const fLong = (s) =>
  parse(s).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
const to12 = (t) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;
};
/* ---------- state + API ---------- */
const S = {
  user: null,
  acts: [],
  orgs: [],
  myFb: {},
  manage: null,
  loadingManage: null,
  ready: false,
  q: "",
  cat: "all",
  org: "all",
  open: false,
  tab: "upcoming",
  authTab: "login",
  authRole: "student",
  pop: false,
  err: {},
  draft: {},
  rate: {},
};
async function api(method, url, body) {
  let res;
  try {
    res = await fetch("/api/v1" + url, {
      method,
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new Error("Cannot reach the server. Is it running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Something went wrong.");
    err.status = res.status;
    err.field = data.field;
    throw err;
  }
  return data;
}
function applyState(d) {
  S.user = d.user;
  S.acts = d.activities.map((a) => ({
    id: a.id,
    t: a.title,
    cat: a.category,
    date: a.date,
    time: a.time,
    venue: a.venue,
    org: a.orgId,
    cap: a.capacity,
    desc: a.description,
    taken: a.taken,
    avg: a.avgRating,
    reviews: a.reviews,
    reg: a.registered,
  }));
  S.orgs = d.orgs.map((o) => ({
    id: o.id,
    n: o.name,
    t: o.type,
    d: o.description,
    m: o.members,
    following: o.following,
    joined: o.joined,
  }));
  S.myFb = Object.fromEntries(
    Object.entries(d.myFeedback).map(([k, v]) => [k, { r: v.rating, c: v.comment }]),
  );
}
async function refresh() {
  applyState(await api("GET", "/state"));
}
const orgName = (id) => (S.orgs.find((o) => o.id === id) || { n: "Campus" }).n;
const actOf = (id) => S.acts.find((a) => a.id == id);
const isPast = (a) => daysFrom(a.date) < 0;
const left = (a) => a.cap - a.taken;
const isReg = (a) => a.reg;
const byDate = (a, b) =>
  a.date === b.date ? a.time.localeCompare(b.time) : a.date.localeCompare(b.date);
const upcoming = () => S.acts.filter((a) => !isPast(a)).sort(byDate);
const myActs = () => S.acts.filter(isReg).sort(byDate);
const reminders = () =>
  myActs().filter((a) => {
    const d = daysFrom(a.date);
    return d >= 0 && d <= 3;
  });
const thisMonth = (a) => {
  const d = parse(a.date),
    n = new Date();
  return d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear();
};
const myOrgActs = () => S.acts.filter((a) => S.user && a.org === S.user.orgId).sort(byDate);
const avg = (a) => a.avg;
function toast(m) {
  const t = document.getElementById("toast");
  t.textContent = m;
  t.classList.remove("hidden");
  clearTimeout(toast.h);
  toast.h = setTimeout(() => t.classList.add("hidden"), 2800);
}
const stars = (n, sm) =>
  `<span aria-label="${n.toFixed(1)} out of 5" style="color:var(--c-competition);white-space:nowrap">${[1, 2, 3, 4, 5].map((i) => `<svg class="ic" style="fill:${i <= Math.round(n) ? "currentColor" : "none"}" viewBox="0 0 24 24">${ICONS.star}</svg>`).join("")}</span>`;
const route = () => {
  const h = location.hash.replace("#", "");
  const m = h.match(/^(activity|manage|edit)-(\d+)$/);
  return m ? { name: m[1], id: +m[2] } : { name: h || "", id: null };
};
const go = (h) => {
  if (location.hash === "#" + h) render();
  else location.hash = h;
};
function shell(inner) {
  const u = S.user,
    r = route().name,
    org = u.role === "org";
  const L = org
    ? [
        ["org-dashboard", "Dashboard"],
        ["org-post", "Post activity"],
      ]
    : [
        ["dashboard", "Dashboard"],
        ["browse", "Browse"],
        ["my-activities", "My activities"],
        ["organizations", "Organizations"],
      ];
  const cur = (n) =>
    n === r ||
    (n === "browse" && r === "activity") ||
    (n === "org-dashboard" && (r === "manage" || r === "edit")) ||
    (n === "org-post" && r === "edit" && false)
      ? ' aria-current="page"'
      : "";
  const rem = org ? [] : reminders();
  return `<header class="nav"><div class="nav-in">
   <a class="brand" href="#${org ? "org-dashboard" : "dashboard"}"><span class="logo">LOGO</span>UniEngage</a>
   <nav class="links" aria-label="Main">${L.map(([h, t]) => `<a href="#${h}"${cur(h)}>${t}</a>`).join("")}</nav>
   <div class="nav-r">
    ${
      org
        ? ""
        : `<label class="pill-search">${ic("search")}<input id="navq" type="search" placeholder="Search activities, organizations" aria-label="Search activities" value="${esc(S.q)}"></label>
    <button class="iconbtn" data-action="bell" aria-label="Reminders" aria-expanded="${S.pop}">${ic("bell")}${rem.length ? '<span class="dot"></span>' : ""}</button>`
    }
    <button class="iconbtn" data-action="logout" aria-label="Log out" title="Log out">${ic("logout")}</button>
    ${S.pop && !org ? `<div class="pop"><h3>Reminders</h3>${rem.length ? `<ul>${rem.map((a) => `<li><a href="#activity-${a.id}"><b>${esc(a.t)}</b></a><div class="meta">${ic("clock")}${daysFrom(a.date) === 0 ? "Today" : daysFrom(a.date) === 1 ? "Tomorrow" : "In " + daysFrom(a.date) + " days"}, ${to12(a.time)} &middot; ${esc(a.venue)}</div></li>`).join("")}</ul>` : '<p class="muted" style="margin-top:8px">Nothing coming up in the next 3 days.</p>'}</div>` : ""}
   </div></div></header><main class="wrap" id="main">${inner}<p class="foot">&copy; UniEngage Campus Activities Hub &middot; Signed in as ${esc(u.name)}</p></main>`;
}
function vAuth() {
  const reg = S.authTab === "register",
    org = S.authRole === "org",
    e = S.err;
  const fe = (k) => `<div class="err" id="e-${k}">${esc(e[k] || "")}</div>`;
  return `<div class="auth"><section class="auth-l"><div class="brand"><span class="logo" style="border-color:currentColor">LOGO</span>UniEngage</div>
   <div><blockquote>&ldquo;Every activity is a chance to find your people.&rdquo;</blockquote><p class="sm" style="margin-top:14px;opacity:.8">One account for every event, seminar, and org on campus.</p></div>
   <p class="sm" style="opacity:.7">&copy; Campus Activities Hub</p></section>
  <section class="auth-r"><div class="tabs" role="tablist"><button role="tab" aria-selected="${!reg}" data-action="authtab" data-v="login">Log In</button><button role="tab" aria-selected="${reg}" data-action="authtab" data-v="register">Register</button></div>
   <div class="seg" role="group" aria-label="Account type"><button aria-pressed="${!org}" data-action="authrole" data-v="student">Student</button><button aria-pressed="${org}" data-action="authrole" data-v="org">Organization</button></div>
   ${
     reg
       ? `<form data-form="register" novalidate>
     <div class="field"><label for="f-name">${org ? "Organization name" : "Full name"}</label><input id="f-name" name="name" value="${esc(S.draft.name || "")}" autocomplete="name" placeholder="${org ? "e.g. Photography Club" : "Juan Dela Cruz"}">${fe("name")}</div>
     ${
       org
         ? `<div class="row2"><div class="field"><label for="f-officer">Officer in charge</label><input id="f-officer" name="officer" value="${esc(S.draft.officer || "")}" placeholder="Full name">${fe("officer")}</div><div class="field"><label for="f-type">Type</label><select id="f-type" name="type">${["Academic", "Arts & Culture", "Sports", "Professional", "Student Government", "Community"].map((t) => `<option>${t}</option>`).join("")}</select></div></div>`
         : `<div class="row2"><div class="field"><label for="f-sid">Student ID</label><input id="f-sid" name="sid" value="${esc(S.draft.sid || "")}" placeholder="2024-00123">${fe("sid")}</div><div class="field"><label for="f-prog">Program</label><input id="f-prog" name="program" value="${esc(S.draft.program || "")}" placeholder="BS Computer Science"></div></div>`
     }
     <div class="field"><label for="f-email">${org ? "Contact email" : "Student email"}</label><input id="f-email" name="email" value="${esc(S.draft.email || "")}" type="email" autocomplete="email" placeholder="${org ? "club@university.edu" : "juan.delacruz@university.edu"}">${fe("email")}</div>
     <div class="row2"><div class="field"><label for="f-pw">Password</label><input id="f-pw" name="pw" type="password" autocomplete="new-password" placeholder="At least 8 characters">${fe("pw")}</div><div class="field"><label for="f-pw2">Confirm password</label><input id="f-pw2" name="pw2" type="password" autocomplete="new-password">${fe("pw2")}</div></div>
     <button class="btn block" type="submit">Create ${org ? "organization" : "student"} account</button></form>`
       : `<form data-form="login" novalidate>
     <div class="field"><label for="f-email">${org ? "Organization email" : "Student email"}</label><input id="f-email" name="email" value="${esc(S.draft.email || "")}" type="email" autocomplete="username" placeholder="${org ? "cssociety@university.edu" : "juan.delacruz@university.edu"}">${fe("email")}</div>
     <div class="field"><label for="f-pw">Password</label><input id="f-pw" name="pw" type="password" autocomplete="current-password" placeholder="Your password">${fe("pw")}</div>
     <div class="err" id="e-form">${esc(e.form || "")}</div>
     <button class="btn block" type="submit">Log In</button>
     <p class="demo">Forgot your password? <button type="button" data-action="reset">Reset it</button></p>
     <p class="demo">Don't have an account? <button type="button" data-action="authtab" data-v="register">Register here</button></p>
     <p class="demo">Trying it out? <button type="button" data-action="demo">Fill in the demo ${org ? "organization" : "student"} account</button></p></form>`
   }
  </section></div>`;
}
function card(a) {
  const c = cat(a.cat),
    full = left(a) <= 0;
  return `<a class="card cat-${a.cat}" href="#activity-${a.id}"><div class="top">${ic(c.i)}</div><div class="body">
   <span class="badge">${c.l}</span><h3>${esc(a.t)}</h3>
   <div class="meta">${ic("calendar")}${fShort(a.date)} &middot; ${to12(a.time)}</div>
   <div class="meta">${ic("pin")}${esc(a.venue)} &middot; ${esc(orgName(a.org))}</div>
   ${isReg(a) ? `<div class="meta" style="color:var(--good);font-weight:700">${ic("check")}Registered</div>` : full && !isPast(a) ? '<div class="meta" style="color:var(--bad);font-weight:700">Full</div>' : ""}</div></a>`;
}
function vDashboard() {
  const u = S.user,
    h = new Date().getHours(),
    g = h < 12 ? "Morning" : h < 18 ? "Afternoon" : "Evening";
  const up = myActs().filter((a) => !isPast(a)),
    wk = upcoming().filter((a) => daysFrom(a.date) <= 7),
    rem = reminders()[0];
  const sem = wk.find((a) => a.cat === "seminar" && isReg(a));
  return `<div class="head"><div><h1>Good ${g}, ${esc(u.name.split(" ")[0])}</h1><p>You have ${up.filter((a) => daysFrom(a.date) <= 7).length} registered activit${up.filter((a) => daysFrom(a.date) <= 7).length === 1 ? "y" : "ies"} this week${sem ? ` and a seminar starting soon` : ""}.</p></div></div>
  <div class="stats">
   <div class="stat"><div class="l">${ic("calendar")}Activities &amp; Events</div><b>${up.length}</b><span class="muted sm">Upcoming activities</span></div>
   <div class="stat"><div class="l">${ic("check")}This Month</div><b>${myActs().filter(thisMonth).length}</b><span class="muted sm">Registered this month</span></div>
   <div class="stat"><div class="l">${ic("heart")}Following</div><b>${S.orgs.filter((o) => o.following).length}</b><span class="muted sm">Organizations followed</span></div>
   <div class="stat dash"><div class="l">${ic("bell")}Reminder</div>${rem ? `<p style="margin-top:8px"><b style="font:700 14px var(--sans);display:inline">${esc(rem.t)}</b> starts ${daysFrom(rem.date) === 0 ? "today" : daysFrom(rem.date) === 1 ? "tomorrow" : "in " + daysFrom(rem.date) + " days"} &mdash; ${to12(rem.time)}, ${esc(rem.venue)}.</p>` : '<p class="muted" style="margin-top:8px">No reminders. You\'re all caught up.</p>'}</div>
  </div>
  <div class="sec"><h2>Upcoming This Week</h2><a href="#browse">See all activities</a></div>
  ${wk.length ? `<div class="grid">${wk.slice(0, 6).map(card).join("")}</div>` : '<div class="empty">Nothing scheduled in the next 7 days. <a href="#browse">Browse activities</a></div>'}`;
}
function filtered() {
  const q = S.q.trim().toLowerCase();
  return upcoming().filter(
    (a) =>
      (S.cat === "all" || a.cat === S.cat) &&
      (S.org === "all" || a.org === S.org) &&
      (!S.open || left(a) > 0) &&
      (!q || [a.t, a.venue, orgName(a.org), cat(a.cat).l].join(" ").toLowerCase().includes(q)),
  );
}
function results() {
  const r = filtered();
  return (
    `<p class="muted sm" style="margin-bottom:10px">${r.length} activit${r.length === 1 ? "y" : "ies"} found</p>` +
    (r.length
      ? `<div class="grid">${r.map(card).join("")}</div>`
      : '<div class="empty">No activities match. Try a different filter or search term.</div>')
  );
}
function vBrowse() {
  return `<div class="head"><div><h1>Browse Activities</h1><p>Explore what's happening across the campus this month.</p></div></div>
  <div class="chips" role="group" aria-label="Filter by category"><button class="chip" aria-pressed="${S.cat === "all"}" data-action="cat" data-v="all">All</button>${CATS.map((c) => `<button class="chip" aria-pressed="${S.cat === c.k}" data-action="cat" data-v="${c.k}">${c.l}</button>`).join("")}
   <button class="chip" aria-pressed="${S.open}" data-action="open" style="margin-left:auto">Open spots only</button>
   ${S.org !== "all" ? `<button class="chip" data-action="clearorg">${esc(orgName(S.org))} ${ic("x")}</button>` : ""}</div>
  <div id="results">${results()}</div>`;
}
function vDetail(id) {
  const a = actOf(id);
  if (!a)
    return `<div class="empty">Activity not found. <a href="#browse">Back to browse</a></div>`;
  const u = S.user,
    c = cat(a.cat),
    past = isPast(a),
    n = a.taken,
    pct = Math.min(100, Math.round((n / a.cap) * 100)),
    reg = isReg(a),
    isOwner = u.role === "org" && a.org === u.orgId;
  let act;
  if (u.role === "org")
    act = isOwner
      ? `<a class="btn block" href="#manage-${a.id}">Manage participants</a>`
      : '<p class="muted sm">Sign in as a student to register.</p>';
  else if (past)
    act = reg
      ? `<p class="muted" style="margin-bottom:10px">You attended this activity.</p><a class="btn block" href="#my-activities" data-action="pasttab">${S.myFb[a.id] ? "View your feedback" : "Give feedback"}</a>`
      : '<p class="muted">This activity has ended.</p>';
  else if (reg)
    act = `<div class="notice" style="margin-bottom:12px">${ic("check")} You're registered. A reminder shows up 3 days before.</div><button class="btn danger block" data-action="unreg" data-id="${a.id}">Cancel registration</button>`;
  else if (left(a) <= 0) act = '<button class="btn block" disabled>Activity full</button>';
  else
    act = `<button class="btn block" data-action="reg" data-id="${a.id}">Register for this activity</button>`;
  return `<p style="margin-bottom:14px"><a href="#browse" class="muted">&larr; Back to activities</a></p>
  <div class="split cat-${a.cat}"><section class="panel"><span class="badge">${c.l}</span>
   <h1 style="margin:10px 0 14px">${esc(a.t)}</h1>
   <div class="list" style="margin-bottom:14px"><div class="meta" style="font-size:14px">${ic("calendar")}${fLong(a.date)}</div><div class="meta" style="font-size:14px;margin-top:6px">${ic("clock")}${to12(a.time)}</div><div class="meta" style="font-size:14px;margin-top:6px">${ic("pin")}${esc(a.venue)}</div><div class="meta" style="font-size:14px;margin-top:6px">${ic("users")}Hosted by <a href="#browse" data-action="vieworg" data-v="${a.org}"><b>${esc(orgName(a.org))}</b></a></div></div>
   <h3>About</h3><p style="margin-top:6px;max-width:65ch">${esc(a.desc)}</p>
   ${past && a.reviews ? `<h3 style="margin-top:20px">Attendee ratings</h3><p style="margin-top:6px">${stars(avg(a))} <b>${avg(a).toFixed(1)}</b> <span class="muted sm">from ${a.reviews} reviews</span></p>` : ""}</section>
  <aside class="panel"><h3>Registration</h3><div style="margin:12px 0"><div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div><p class="sm muted" style="margin-top:6px">${n} of ${a.cap} spots taken &middot; ${Math.max(0, left(a))} left</p></div>${act}</aside></div>`;
}
function calendar() {
  const n = new Date(),
    y = n.getFullYear(),
    m = n.getMonth(),
    first = new Date(y, m, 1).getDay(),
    days = new Date(y, m + 1, 0).getDate();
  const mine = {};
  myActs().forEach((a) => {
    const d = parse(a.date);
    if (d.getMonth() === m && d.getFullYear() === y)
      (mine[d.getDate()] = mine[d.getDate()] || []).push(a.t);
  });
  let h =
    ["S", "M", "T", "W", "T", "F", "S"].map((d) => `<span class="dw">${d}</span>`).join("") +
    "<span></span>".repeat(first);
  for (let d = 1; d <= days; d++)
    h += `<span class="${mine[d] ? "has" : ""}${d === n.getDate() ? " today" : ""}" ${mine[d] ? `title="${esc(mine[d].join(", "))}"` : ""}>${d}</span>`;
  return `<h3 style="margin-bottom:10px">${n.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3><div class="cal">${h}</div><p class="muted sm" style="margin-top:10px">Filled days have an activity you registered for.</p>`;
}
function vMine() {
  const u = S.user,
    t = S.tab,
    all = myActs(),
    up = all.filter((a) => !isPast(a)),
    past = all.filter(isPast).reverse(),
    mo = up.filter(thisMonth);
  const upRow = (a) =>
    `<div class="li cat-${a.cat}"><span class="badge">${cat(a.cat).l}</span><div class="grow"><a href="#activity-${a.id}"><b>${esc(a.t)}</b></a><div class="meta">${ic("calendar")}${fShort(a.date)} &middot; ${to12(a.time)} &middot; ${esc(a.venue)}</div></div><button class="btn ghost sm" data-action="unreg" data-id="${a.id}">Cancel</button></div>`;
  const pastRow = (a) => {
    const f = S.myFb[a.id],
      cur = (S.rate && S.rate[a.id]) || 0;
    return `<div class="li cat-${a.cat}" style="align-items:flex-start"><div class="grow"><span class="badge">${cat(a.cat).l}</span><div style="margin-top:4px"><a href="#activity-${a.id}"><b>${esc(a.t)}</b></a></div><div class="meta">${ic("calendar")}${fShort(a.date)} &middot; ${esc(orgName(a.org))}</div></div>
    <div style="flex:1 1 260px;min-width:0">${
      f
        ? `<div>${stars(f.r)}</div><p class="sm" style="margin-top:4px">${esc(f.c || "No comment left.")}</p><p class="muted sm">Feedback sent</p>`
        : `<form data-form="feedback" data-id="${a.id}"><div class="stars" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map((i) => `<button type="button" role="radio" aria-checked="${cur === i}" aria-label="${i} star${i > 1 ? "s" : ""}" class="${i <= cur ? "on" : ""}" data-action="rate" data-id="${a.id}" data-v="${i}">${ic("star")}</button>`).join("")}</div>
    <div class="field" style="margin:6px 0"><label class="sm" for="fb-${a.id}">Comments (optional)</label><textarea id="fb-${a.id}" name="c" style="min-height:64px" placeholder="What worked, what could be better?"></textarea></div><div class="err" id="fe-${a.id}"></div><button class="btn sm" type="submit">Send feedback</button></form>`
    }</div></div>`;
  };
  return `<div class="head"><div><h1>My Activities</h1><p>Keep track of what you've joined and what's coming this month.</p></div><a class="btn" href="#browse">Find activities</a></div>
  <div class="split"><section><div class="tabs" role="tablist"><button role="tab" aria-selected="${t === "upcoming"}" data-action="tab" data-v="upcoming">Upcoming (${up.length})</button><button role="tab" aria-selected="${t === "past"}" data-action="tab" data-v="past">Past (${past.length})</button></div>
   <div class="panel">${t === "upcoming" ? (up.length ? `<div class="list">${up.map(upRow).join("")}</div>` : '<div class="empty" style="border:0">You haven\'t registered for anything upcoming yet. <a href="#browse">Browse activities</a></div>') : past.length ? `<div class="list">${past.map(pastRow).join("")}</div>` : '<div class="empty" style="border:0">Activities you attend will show up here, with a chance to leave feedback.</div>'}</div></section>
  <aside class="panel">${calendar()}<h3 style="margin-top:18px">Coming up this month</h3>${mo.length ? `<ul style="padding:0;margin:8px 0 0;list-style:none">${mo.map((a) => `<li class="sm" style="padding:5px 0"><b>${fShort(a.date)}</b> &middot; ${esc(a.t)}</li>`).join("")}</ul>` : '<p class="muted sm" style="margin-top:6px">Nothing else registered this month.</p>'}</aside></div>`;
}
function vOrgs() {
  const u = S.user;
  return `<div class="head"><div><h1>Organizations &amp; Clubs</h1><p>Follow groups to see their activities. Join the ones you want to be part of.</p></div></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(290px,1fr))">${S.orgs.map(
    (o) => {
      const f = o.following,
        j = o.joined,
        n = upcoming().filter((a) => a.org === o.id).length;
      return `<article class="panel" style="display:flex;flex-direction:column;gap:8px"><div class="meta">${ic("users")}${esc(o.t)} &middot; ${o.m} members</div><h3>${esc(o.n)}</h3><p class="muted" style="flex:1">${esc(o.d || "Student organization on campus.")}</p>
   <a class="sm" href="#browse" data-action="vieworg" data-v="${o.id}"><b>${n} upcoming activit${n === 1 ? "y" : "ies"}</b></a>
   <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px"><button class="btn sm ${f ? "ghost" : ""}" data-action="follow" data-v="${o.id}" aria-pressed="${f}">${f ? "Following" : "Follow"}</button><button class="btn sm ghost" data-action="join" data-v="${o.id}" aria-pressed="${j}">${j ? ic("check") + " Joined" : "Join"}</button></div></article>`;
    },
  ).join("")}</div>`;
}
function vOrgDash() {
  const mine = myOrgActs(),
    up = mine.filter((a) => !isPast(a)),
    regs = mine.reduce((s, a) => s + a.taken, 0),
    nrev = mine.reduce((s, a) => s + a.reviews, 0),
    av = nrev ? mine.reduce((s, a) => s + a.avg * a.reviews, 0) / nrev : 0;
  const row = (
    a,
  ) => `<div class="li cat-${a.cat}"><span class="badge">${cat(a.cat).l}</span><div class="grow"><a href="#manage-${a.id}"><b>${esc(a.t)}</b></a><div class="meta">${ic("calendar")}${fShort(a.date)} &middot; ${to12(a.time)} &middot; ${esc(a.venue)}</div></div>
   <span class="sm" style="font-variant-numeric:tabular-nums">${a.taken}/${a.cap} registered</span>${isPast(a) ? `<span class="sm muted">${a.reviews} reviews</span>` : ""}
   <a class="btn ghost sm" href="#manage-${a.id}">Participants</a>${isPast(a) ? "" : `<a class="btn ghost sm" href="#edit-${a.id}">Edit</a>`}</div>`;
  return `<div class="head"><div><h1>${esc(S.user.name)}</h1><p>Post activities, manage sign-ups and read feedback.</p></div><a class="btn" href="#org-post">${ic("plus")} Post activity</a></div>
  <div class="stats"><div class="stat"><div class="l">${ic("calendar")}Upcoming</div><b>${up.length}</b><span class="muted sm">Activities posted</span></div><div class="stat"><div class="l">${ic("users")}Registrations</div><b>${regs}</b><span class="muted sm">Across all activities</span></div><div class="stat"><div class="l">${ic("star")}Feedback</div><b>${av ? av.toFixed(1) : "-"}</b><span class="muted sm">${nrev} reviews</span></div></div>
  <div class="sec"><h2>Your activities</h2></div><div class="panel">${mine.length ? `<div class="list">${mine.map(row).join("")}</div>` : '<div class="empty" style="border:0">No activities yet. Post your first seminar, workshop or event.</div>'}</div>`;
}
function vForm(id) {
  const a = id ? actOf(id) : null,
    e = S.err,
    fe = (k) => `<div class="err">${esc(e[k] || "")}</div>`;
  if (id && (!a || a.org !== S.user.orgId))
    return '<div class="empty">You can only edit your own activities.</div>';
  const base = a || {
    t: "",
    cat: "seminar",
    date: addDays(7),
    time: "09:00",
    venue: "",
    cap: 50,
    desc: "",
  };
  const dr = S.actDraft || {};
  const v = {
    t: dr.title ?? base.t,
    cat: dr.category ?? base.cat,
    date: dr.date ?? base.date,
    time: dr.time ?? base.time,
    venue: dr.venue ?? base.venue,
    cap: dr.capacity ?? base.cap,
    desc: dr.description ?? base.desc,
  };
  return `<p style="margin-bottom:14px"><a href="#org-dashboard" class="muted">&larr; Back to dashboard</a></p><div class="head"><div><h1>${a ? "Update activity" : "Post an activity"}</h1><p>${a ? "Changes show up for students right away." : "Announce an event, seminar or workshop and set how many students can register."}</p></div></div>
  <form class="panel" data-form="activity" data-id="${a ? a.id : ""}" novalidate style="max-width:720px">
   <div class="field"><label for="a-t">Title</label><input id="a-t" name="t" value="${esc(v.t)}" placeholder="e.g. Intro to Web Security">${fe("t")}</div>
   <div class="row2"><div class="field"><label for="a-c">Category</label><select id="a-c" name="cat">${CATS.map((c) => `<option value="${c.k}" ${c.k === v.cat ? "selected" : ""}>${c.l}</option>`).join("")}</select></div><div class="field"><label for="a-cap">Registration limit</label><input id="a-cap" name="cap" type="number" min="1" value="${v.cap}">${fe("cap")}</div></div>
   <div class="row2"><div class="field"><label for="a-d">Date</label><input id="a-d" name="date" type="date" value="${v.date}">${fe("date")}</div><div class="field"><label for="a-tm">Start time</label><input id="a-tm" name="time" type="time" value="${v.time}"></div></div>
   <div class="field"><label for="a-v">Venue</label><input id="a-v" name="venue" value="${esc(v.venue)}" placeholder="e.g. AVR Hall">${fe("venue")}</div>
   <div class="field"><label for="a-ds">Description</label><textarea id="a-ds" name="desc" placeholder="What will happen, who it is for, what to bring.">${esc(v.desc)}</textarea>${fe("desc")}</div>
   <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="submit">${a ? "Save changes" : "Publish activity"}</button><a class="btn ghost" href="#org-dashboard">Cancel</a></div></form>`;
}
function vManage(id) {
  const a = actOf(id);
  if (!a || a.org !== S.user.orgId) return '<div class="empty">Activity not found.</div>';
  const m = S.manage && S.manage.id === id ? S.manage : null,
    parts = m ? m.participants : [],
    fbs = m ? m.feedback : [];
  const n = a.taken,
    pct = Math.min(100, Math.round((n / a.cap) * 100)),
    past = isPast(a);
  const rows = m
    ? parts
        .map(
          (p) =>
            `<tr><td>${esc(p.name)}</td><td>${esc(p.sid)}</td><td>${esc(p.email)}</td><td>${past ? "" : `<button class="btn danger sm" data-action="remove" data-id="${a.id}" data-sid="${p.id}">Remove</button>`}</td></tr>`,
        )
        .join("") || '<tr><td colspan="4" class="muted">No one has registered yet.</td></tr>'
    : '<tr><td colspan="4" class="muted">Loading participants...</td></tr>';
  return `<p style="margin-bottom:14px"><a href="#org-dashboard" class="muted">&larr; Back to dashboard</a></p>
  <div class="head cat-${a.cat}"><div><span class="badge">${cat(a.cat).l}</span><h1 style="margin-top:8px">${esc(a.t)}</h1><p>${fLong(a.date)} &middot; ${to12(a.time)} &middot; ${esc(a.venue)}</p></div>${past ? "" : `<a class="btn ghost" href="#edit-${a.id}">Edit details</a>`}</div>
  <div class="split"><section class="panel"><div class="sec"><h2>Participants (${n})</h2></div><div class="tw"><table><thead><tr><th>Name</th><th>Student ID</th><th>Email</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>
  <aside style="display:flex;flex-direction:column;gap:16px"><div class="panel"><h3>Registration limit</h3><div class="bar" style="margin:12px 0 6px"><i style="width:${pct}%"></i></div><p class="sm muted">${n} of ${a.cap} spots taken &middot; ${Math.max(0, left(a))} left</p></div>
   <div class="panel"><h3>Participant feedback</h3>${a.reviews ? `<p style="margin:8px 0">${stars(a.avg)} <b>${a.avg.toFixed(1)}</b> <span class="muted sm">(${a.reviews})</span></p><ul style="padding:0;margin:0;list-style:none">${fbs.map((f) => `<li class="li" style="display:block"><b class="sm">${esc(f.name)}</b> ${stars(f.rating)}<p class="sm">${esc(f.comment || "")}</p></li>`).join("")}</ul>` : `<p class="muted sm" style="margin-top:8px">${past ? "No feedback yet." : "Feedback opens after the activity ends."}</p>`}</div></aside></div>`;
}
async function loadManage(id) {
  if (S.loadingManage === id) return;
  S.loadingManage = id;
  try {
    const d = await api("GET", `/activities/${id}/manage`);
    S.manage = { id, participants: d.participants, feedback: d.feedback };
  } catch (e) {
    S.manage = null;
    toast(e.message);
  }
  S.loadingManage = null;
  render();
}
function render() {
  const app = document.getElementById("app");
  if (!S.ready) {
    app.innerHTML = '<p class="muted" style="padding:60px 0;text-align:center">Loading...</p>';
    return;
  }
  if (!S.user) {
    app.innerHTML = vAuth();
    return;
  }
  const org = S.user.role === "org",
    r = route();
  let n = r.name;
  const stu = ["dashboard", "browse", "my-activities", "organizations", "activity"],
    og = ["org-dashboard", "org-post", "edit", "manage", "activity"];
  if (!(org ? og : stu).includes(n)) {
    n = org ? "org-dashboard" : "dashboard";
    try {
      history.replaceState(null, "", "#" + n);
    } catch (e) {}
  }
  const body = {
    dashboard: vDashboard,
    browse: vBrowse,
    "my-activities": vMine,
    organizations: vOrgs,
    activity: () => vDetail(r.id),
    "org-dashboard": vOrgDash,
    "org-post": () => vForm(),
    edit: () => vForm(r.id),
    manage: () => vManage(r.id),
  }[n];
  app.innerHTML = shell(body());
  if (n === "manage" && !(S.manage && S.manage.id === r.id) && actOf(r.id)) loadManage(r.id);
}
const emailOk = (e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
function setErr(o, f) {
  if (f)
    S.draft = { name: f.name, officer: f.officer, sid: f.sid, program: f.program, email: f.email };
  S.err = o;
  render();
}

async function run(fn) {
  try {
    await fn();
  } catch (e) {
    if (e.status === 401 && S.user) {
      S.user = null;
      S.err = { form: "Your session expired. Please log in again." };
      render();
    } else {
      toast(e.message);
      try {
        await refresh();
      } catch (_) {}
      render();
    }
  }
}
const fieldErr = (e) => (e.field ? { [e.field]: e.message } : { form: e.message });
const home = () => (S.user.role === "org" ? "org-dashboard" : "dashboard");
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (S.pop && !e.target.closest(".pop") && !(el && el.dataset.action === "bell")) {
    S.pop = false;
    if (!el) render();
  }
  if (!el) return;
  const a = el.dataset.action,
    v = el.dataset.v,
    id = +el.dataset.id;
  switch (a) {
    case "authtab":
      S.authTab = v;
      S.err = {};
      S.draft = {};
      render();
      break;
    case "authrole":
      S.authRole = v;
      S.err = {};
      S.draft = {};
      render();
      break;
    case "demo": {
      const em = S.authRole === "org" ? "cssociety@university.edu" : "juan.delacruz@university.edu";
      document.getElementById("f-email").value = em;
      document.getElementById("f-pw").value = "password123";
      break;
    }
    case "reset":
      toast("Password reset is not available yet.");
      break;
    case "bell":
      S.pop = !S.pop;
      render();
      break;
    case "logout":
      run(async () => {
        await api("POST", "/auth/logout");
        S.user = null;
        S.pop = false;
        S.err = {};
        S.draft = {};
        S.manage = null;
        location.hash = "";
        render();
      });
      break;
    case "cat":
      S.cat = v;
      render();
      break;
    case "open":
      S.open = !S.open;
      render();
      break;
    case "clearorg":
      S.org = "all";
      render();
      break;
    case "vieworg":
      S.org = v;
      S.cat = "all";
      S.q = "";
      render();
      break;
    case "tab":
      S.tab = v;
      render();
      break;
    case "pasttab":
      S.tab = "past";
      break;
    case "rate": {
      S.rate[id] = +v;
      const g = el.parentElement;
      [...g.children].forEach((b, i) => {
        b.classList.toggle("on", i < +v);
        b.setAttribute("aria-checked", String(i + 1 === +v));
      });
      break;
    }
    case "reg":
      run(async () => {
        await api("POST", `/activities/${id}/register`);
        await refresh();
        toast("You are registered for " + actOf(id).t);
        render();
      });
      break;
    case "unreg":
      run(async () => {
        await api("DELETE", `/activities/${id}/register`);
        await refresh();
        toast("Registration cancelled");
        render();
      });
      break;
    case "follow":
    case "join": {
      const o = S.orgs.find((x) => x.id == v),
        key = a === "follow" ? "following" : "joined",
        on = !o[key];
      run(async () => {
        await api(on ? "POST" : "DELETE", `/organizations/${v}/${a}`);
        await refresh();
        toast(
          a === "follow"
            ? (on ? "Following " : "Unfollowed ") + o.n
            : (on ? "You joined " : "You left ") + o.n,
        );
        render();
      });
      break;
    }
    case "remove":
      run(async () => {
        await api("DELETE", `/activities/${id}/participants/${el.dataset.sid}`);
        await refresh();
        S.manage = null;
        toast("Participant removed");
        render();
      });
      break;
  }
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && S.pop) {
    S.pop = false;
    render();
  }
  if (e.key === "Enter" && e.target.id === "navq") {
    S.q = e.target.value;
    S.cat = "all";
    S.org = "all";
    if (route().name === "browse") render();
    else go("browse");
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "navq") {
    S.q = e.target.value;
    if (route().name === "browse") {
      document.getElementById("results").innerHTML = results();
    }
  }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = e.target,
    kind = f.dataset.form,
    d = Object.fromEntries(new FormData(f));
  if (kind === "login") {
    const er = {},
      em = (d.email || "").trim().toLowerCase();
    if (!emailOk(em)) er.email = "Enter your email address.";
    if (!d.pw) er.pw = "Enter your password.";
    if (Object.keys(er).length) {
      setErr(er, d);
      return;
    }
    run(async () => {
      try {
        await api("POST", "/auth/login", { email: em, password: d.pw, role: S.authRole });
      } catch (x) {
        if (x.status === 401) {
          setErr(fieldErr(x), d);
          return;
        }
        throw x;
      }
      await refresh();
      S.err = {};
      S.draft = {};
      S.tab = "upcoming";
      location.hash = home();
      render();
    });
    return;
  }
  if (kind === "register") {
    const er = {},
      org = S.authRole === "org",
      em = (d.email || "").trim().toLowerCase();
    if (!(d.name || "").trim())
      er.name = org ? "Enter the organization name." : "Enter your full name.";
    if (org && !(d.officer || "").trim()) er.officer = "Enter the officer in charge.";
    if (!org && !(d.sid || "").trim()) er.sid = "Enter your student ID.";
    if (!emailOk(em)) er.email = "Enter a valid email address.";
    if ((d.pw || "").length < 8) er.pw = "Use at least 8 characters.";
    if (d.pw !== d.pw2) er.pw2 = "Passwords do not match.";
    if (Object.keys(er).length) {
      setErr(er, d);
      return;
    }
    run(async () => {
      try {
        await api("POST", "/auth/register", {
          role: S.authRole,
          name: d.name,
          email: em,
          password: d.pw,
          officer: d.officer,
          type: d.type,
          studentNo: d.sid,
          program: d.program,
        });
      } catch (x) {
        if (x.field) {
          setErr(fieldErr(x), d);
          return;
        }
        throw x;
      }
      await refresh();
      S.err = {};
      location.hash = home();
      toast("Account created. Welcome to UniEngage!");
      render();
    });
    return;
  }
  if (kind === "feedback") {
    const id = +f.dataset.id,
      r = S.rate[id];
    if (!r) {
      document.getElementById("fe-" + id).textContent = "Pick a star rating first.";
      return;
    }
    run(async () => {
      await api("POST", `/activities/${id}/feedback`, { rating: r, comment: (d.c || "").trim() });
      await refresh();
      toast("Thanks for your feedback");
      render();
    });
    return;
  }
  if (kind === "activity") {
    const id = f.dataset.id ? +f.dataset.id : null,
      er = {},
      cap = parseInt(d.cap, 10);
    if (!(d.t || "").trim()) er.t = "Give the activity a title.";
    if (!d.date) er.date = "Pick a date.";
    if (!(d.venue || "").trim()) er.venue = "Enter the venue.";
    if (!(d.desc || "").trim()) er.desc = "Add a short description.";
    if (!(cap >= 1)) er.cap = "Enter a limit of 1 or more.";
    if (Object.keys(er).length) {
      S.actDraft = {
        title: d.t,
        category: d.cat,
        date: d.date,
        time: d.time,
        venue: d.venue,
        capacity: d.cap,
        description: d.desc,
      };
      setErr(er);
      return;
    }
    const body = {
      title: d.t,
      category: d.cat,
      date: d.date,
      time: d.time || "09:00",
      venue: d.venue,
      description: d.desc,
      capacity: cap,
    };
    run(async () => {
      try {
        await (id ? api("PUT", `/activities/${id}`, body) : api("POST", "/activities", body));
      } catch (x) {
        if (x.field) {
          S.actDraft = {
            title: d.t,
            category: d.cat,
            date: d.date,
            time: d.time,
            venue: d.venue,
            capacity: d.cap,
            description: d.desc,
          };
          setErr(fieldErr(x));
          return;
        }
        throw x;
      }
      await refresh();
      S.err = {};
      S.manage = null;
      toast(id ? "Changes saved" : "Activity published");
      go("org-dashboard");
    });
  }
});
window.addEventListener("hashchange", () => {
  S.actDraft = null;
  S.err = {};
  S.pop = false;
  render();
  window.scrollTo(0, 0);
});
(async () => {
  try {
    await refresh();
  } catch (e) {
    S.user = null;
  }
  S.ready = true;
  render();
})();