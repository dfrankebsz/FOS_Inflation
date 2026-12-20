"use strict";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  side = $("aside"),
  dlg = $("dialog");
const esc = (x) =>
  String(x ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const fmt = (x) =>
  esc(x)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .split("\n")
    .map((s) => "<p>" + s + "</p>")
    .join("");
const btn = (a, t, c = "") =>
  `<button class="${c}" data-act="${a}">${t}</button>`;
const link = (i, t, c = "") => `<a href="#${i}" class="btn ${c}">${t}</a>`;
const pad = (i) => String(i).padStart(2, "0");
const art = `<svg viewBox="0 0 260 220" aria-hidden="true"><circle cx="130" cy="112" r="101" fill="#215950"/><g transform="rotate(-12 135 100)" stroke="#123f39" stroke-width="4"><rect x="61" y="46" width="147" height="119" rx="14" fill="#b5e793"/><rect x="55" y="34" width="147" height="119" rx="14" fill="#ebf8db"/><path d="M75 64h36M75 75h20" stroke-linecap="round"/><path d="M74 130L110 103 131 111 178 63M150 63h28v26" stroke="#009077" stroke-width="9" fill="none" stroke-linejoin="round"/></g><g stroke="#123f39" stroke-width="4" fill="#ffb747">${[0, 1, 2, 3].map((i) => `<rect x="33" y="${174 - i * 13}" width="88" height="19" rx="9"/>`).join("")}<circle cx="170" cy="153" r="50" fill="#ffb845"/><circle cx="178" cy="150" r="49" fill="#ffdc72"/><circle cx="178" cy="150" r="38" stroke="#e5a436" fill="none"/></g><text x="177" y="170" font-size="57" font-weight="800" text-anchor="middle" fill="#17493d">€</text><path fill="#dafa99" d="M36 58l5 14 14 5-14 5-5 14-5-14-14-5 14-5zm188-27 4 12 12 4-12 4-4 12-4-12-12-4 12-4z"/></svg>`;
const skills = [
  "Ich kann die Geldentwertung 1923 und 2019 vergleichen.",
  "Ich kann Warenkorb, Wägung und HVPI erklären.",
  "Ich kann Kaufkraftänderungen berechnen und deuten.",
  "Ich kann Nominal- und Reallöhne vergleichen.",
  "Ich kann Inflationsraten berechnen und Inflationsformen unterscheiden.",
  "Ich kann Nachfrage- und Angebotsursachen an Fällen erkennen.",
  "Ich kann die Lohn-Preis-Spirale aus beiden Perspektiven erklären.",
  "Ich kann Inflationsfolgen für Haushalte, Banken und Unternehmen beurteilen.",
  "Ich kann die Deflationsspirale und die Krise 1929 erklären.",
];
const pets = ["🦊", "🐼", "🦉", "🐙", "🐯", "🦄", "🐲", "🪐"],
  cost = [0, 50, 100, 150, 200, 250, 350, 450];
let C,
  all,
  user = null,
  S,
  page = 0,
  dirty = false,
  saving = false,
  timer,
  toastTimer,
  view = {},
  people = [],
  selected = null;
const blank = () => ({
  answers: {},
  done: {},
  earned: {},
  ratings: {},
  checked: {},
  owned: [0],
  pet: 0,
  last: 1,
});
function guest() {
  try {
    return JSON.parse(localStorage.preiswerk || "{}");
  } catch {
    return {};
  }
}
function notify(t) {
  $("#toast").textContent = t;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), 3500);
}
async function api(action, data = {}) {
  const res = await fetch("/.netlify/functions/kurs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...data }),
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Die Anmeldung benötigt Netlify Functions.");
  const d = await res.json();
  if (!res.ok) throw Error(d.error || "Bitte versuchen Sie es erneut.");
  return d;
}
function change() {
  stats();
  if (!user || user.teacher) {
    try {
      localStorage.preiswerk = JSON.stringify(S);
    } catch {
      notify("Lokales Speichern nicht möglich.");
    }
    return;
  }
  dirty = true;
  $("#sync").textContent = "Speichert …";
  clearTimeout(timer);
  timer = setTimeout(send, 480);
}
async function send() {
  if (saving || !dirty) return;
  dirty = false;
  saving = true;
  try {
    const d = await api("save", { state: S, rev: user.rev });
    user.rev = d.rev;
    $("#sync").textContent = "✓ Gespeichert";
    saving = false;
    if (dirty) await send();
  } catch (e) {
    dirty = true;
    saving = false;
    $("#sync").textContent = "Nicht gespeichert";
    notify(e.message);
  }
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden && dirty && !saving) send();
});
window.addEventListener("online", () => {
  if (dirty && !saving) send();
});
window.onbeforeunload = (e) => {
  if (dirty || saving) {
    e.preventDefault();
    e.returnValue = true;
  }
};
const points = (q) => q.a * 10 + (q.bonus ? 15 : 0);
const xp = () => all.reduce((n, q) => n + (S.earned[q.id] ? points(q) : 0), 0);
const count = (c, d = S.done) => c.q.filter((q) => d?.[q.id]).length;
const titles = () => [
  ...C.map((c) => c.title),
  "Selbstcheck",
  "Lernübersichten",
];
function stats() {
  const prevScroll = side.scrollTop;
  const n = count({ q: all });
  $("#xp").textContent = (pets[S.pet] || pets[0]) + " " + xp() + " XP";
  $("#account").textContent = user
    ? user.teacher
      ? "Klasse"
      : "Konto"
    : "Anmelden";
  side.innerHTML =
    `<div class="row"><b>Ihr Fortschritt</b><small>${n} / ${all.length}</small></div><progress value="${n}" max="${all.length}"></progress>` +
    [
      "Kursübersicht",
      ...titles(),
      "Lexikon",
      "XP-Galerie",
      "Meine Antworten",
      ...(user?.teacher ? ["Klassenraum"] : []),
    ]
      .map(
        (t, i) =>
          `<a href="#${i}" class="${page === i ? "active" : ""}"><b>${i === 0 ? "⌂" : i < 14 ? pad(i) : ["Aa", "★", "↓", "◎"][i - 14]}</b>${t}${C[i - 1] ? "<small>" + count(C[i - 1]) + "/" + C[i - 1].q.length + "</small>" : ""}</a>`,
      )
      .join("") +
    `<hr><small>${user ? esc(user.name || "Lehrkraft") + " · " + esc(user.g) : "Gast · auf diesem Gerät"}<br>${user?.teacher ? "Übungen im Gastmodus" : user ? "Kontospeicher aktiv" : "Mit Konto auf anderen Geräten fortsetzen"}</small>`;
  side.scrollTop = prevScroll;
}
function hero(top, title, p, action = "") {
  return `<section class="hero card"><div><div class="over">${top}</div><h1>${title}</h1><p>${p}</p>${action}</div>${art}</section>`;
}
const icon = (c) => `<img class="icon" alt="" src="img/image${c.icon}.png">`;
const pic = (f, t) =>
  `<a href="img/${f}" target="_blank" rel="noopener"><img class="pic" src="img/${f}" alt="${esc(t)} · vergrößern"></a>`;
function home() {
  return (
    hero(
      "Wirtschaft  /  Lernkurs",
      "Inflation und Deflation",
      "Warum können Sie sich trotz einer Lohnerhöhung weniger leisten? Begleiten Sie das Team eines Elektronikbetriebs vom ersten Preisvergleich bis zur Lohnrunde.",
      link(
        S.last,
        xp() || Object.keys(S.answers).length
          ? "Weiterlernen →"
          : "Kurs starten →",
      ),
    ) +
    `<div class="row"><h2>Ihr Lernweg</h2><span class="chip">Level ${1 + Math.floor(xp() / 150)} · ${pets[S.pet]} ${xp()} XP</span></div><div class="grid">` +
    titles()
      .map((t, j) => {
        const c = C[j];
        return `<a class="card" href="#${j + 1}">${c ? icon(c) : ""}<div class="over">Kapitel ${pad(j + 1)}</div><h3>${t}</h3>${c ? `<progress value="${count(c)}" max="${c.q.length}"></progress><small>${count(c)} von ${c.q.length} Aufgaben ${count(c) === c.q.length ? "✓" : ""}</small>` : j === 11 ? "Kompetenzen einschätzen" : "Wiederholen und nachschlagen"}</a>`;
      })
      .join("") +
    "</div>"
  );
}
function lab() {
  const inputs = {
    3: [
      ["Anteil der Ausgaben", 0, 100, 25.9],
      ["Preisanstieg der Gruppe", 0, 40, 10],
    ],
    4: [["Preisentwicklung", -40, 100, 20]],
    5: [
      ["Nominallohn", -20, 30, 10],
      ["Preise", -20, 30, 20],
    ],
    6: [
      ["VPI Vorjahr", 80, 150, 106.2],
      ["VPI Berichtsjahr", 80, 150, 108.3],
    ],
  }[page];
  return inputs
    ? `<section class="lab"><h3>Rechenlabor</h3>${inputs.map(([t, min, max, x]) => `<label>${t} <b></b><input type="range" min="${min}" max="${max}" step="0.1" value="${x}"></label>`).join("")}<output></output></section>`
    : "";
}
function plot() {
  if (!$(".lab")) return;
  let [a, b] = [...document.querySelectorAll(".lab input")].map((e) => {
    e.previousElementSibling.textContent =
      e.value.replace(".", ",") + (page === 6 ? "" : " %");
    return +e.value;
  });
  const [title, v, formula] = {
    3: [
      "Gesamtrate bei sonst festen Preisen",
      (a * b) / 100,
      "Ausgabenanteil × Preisrate ÷ 100",
    ],
    4: [
      "Kaufkraftänderung",
      (100 / (100 + a) - 1) * 100,
      "(100 ÷ (100 + Preisrate) − 1) × 100",
    ],
    5: [
      "Reallohnänderung",
      ((100 + a) / (100 + b) - 1) * 100,
      "((100 + Lohnrate) ÷ (100 + Preisrate) − 1) × 100",
    ],
    6: [
      "Inflationsrate",
      (b / a - 1) * 100,
      "(neuer VPI ÷ alter VPI − 1) × 100",
    ],
  }[page];
  $(".lab output").innerHTML =
    title +
    "<br>" +
    formula +
    " = " +
    v.toFixed(2).replace(".", ",") +
    " %" +
    [100, 100 + v]
      .map(
        (z, i) =>
          `<div class="meter"><i style="width:${z / 2}%;background:${i ? "#00675b" : "#71899d"}"></i></div><small>${i ? "Neuer Index" : "Ausgangswert"} · ${z.toFixed(2).replace(".", ",")}</small>`,
      )
      .join("");
}
function film(v) {
  if (!v) return "";
  return `<article><div class="over">▶ Filmstation</div><h2>${v[0]}</h2>${v[2]}<p><small>Erst beim Öffnen werden Daten an den Videoanbieter übertragen.</small></p><div class="flow">${v[4] ? "" : btn("play", "▶ Video laden", "primary")}<a class="btn" target="_blank" rel="noreferrer" href="${v[1]}">Film extern ansehen ↗</a>${v[4] ? '<a href="' + v[4] + '" target="_blank" rel="noreferrer">Kurzlink ↗</a>' : ""}</div><div id="player"></div><details class="note"><summary>Kein Video verfügbar? Lesefassung öffnen</summary>${v[3]}</details></article>`;
}
function chapter(c) {
  return (
    hero(
      "Kapitel " + pad(page) + " · " + c.q.length + " Aufgaben",
      c.title,
      c.case,
      link("tasks", "Zu den Aufgaben ↓").replace(
        'href="#tasks"',
        'data-act="jump"',
      ),
    ) +
    film(c.video) +
    (c.text
      ? `<article>${icon(c)}<h2>${page === 11 ? "So prüfen Sie sich" : "Grundlagen und Beispiele"}</h2>${fmt(c.text)}${lab()}${c.imgs.map((f, i) => pic("image" + f, { 1: ["Historisches Foto 1923"], 2: ["Leere Regale"], 3: ["Wägungsschema Deutschland 2020"], 5: ["Löhne und Verbraucherpreise", "Haushaltseinkommen", "Produktivität je Erwerbstätigen", "Geschätzte KI-Effekte"], 6: ["Preisanstieg"], 8: ["Lohn-Preis-Spirale", "Preis-Lohn-Spirale", "Preisanstieg und Lohnforderungen", "Investitionen und Beschäftigung"], 10: ["Deflationsspirale"] }[page]?.[i] || c.title)).join("")}</article>`
      : "") +
    `<div class="row" id="tasks"><h2>Aufgaben</h2><span id="score"></span></div><small>Sie erhalten XP beim ersten Erfolg. Bei offenen Antworten vergleichen Sie selbst mit der Musterlösung.</small>` +
    c.q.map(task).join("") +
    c.apps
      .map(
        ([t, id]) =>
          `<p><a href="https://learningapps.org/watch?v=${id}" rel="noreferrer" target="_blank">Weitere Übung · ${t} ↗</a></p>`,
      )
      .join("") +
    link(page + 1, "Weiter zu " + titles()[page] + " →", "primary")
  );
}
const free = (q) => !q.o.length && !q.tol;
const answer = (q) => S.answers[q.id] ?? (q.o.length ? [] : "");
function readable(q, v) {
  if (!q.o.length) return String(v);
  return q.r.length
    ? q.r.map((r, j) => r + " → " + (q.o[v[j]] || "–")).join("\n")
    : v.map((i) => q.o[i]).join("\n");
}
function task(q) {
  let id = q.id,
    v = answer(q),
    done = S.done[id],
    show = view[id]?.show;
  let fields = q.r.length
    ? `<small>Ziehen Sie die Begriffe auf die Fälle oder wählen Sie im Feld aus.</small><div class="flow">${q.o.map((t, i) => `<span draggable="true" data-drag="${i}" class="chip">${esc(t)}</span>`).join("")}</div>` +
      q.r
        .map(
          (r, j) =>
            `<label class="drop">${esc(r)}<select data-j="${j}"><option value="">Auswählen</option>${q.o.map((t, i) => `<option value="${i}" ${v[j] === i ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`,
        )
        .join("")
    : q.o.length
      ? `<small>${q.k.length > 1 ? "Mehrfachauswahl · " + q.k.length + " Antworten" : "Eine Antwort"}</small>` +
        q.o
          .map(
            (t, i) =>
              `<label class="option"><input name="a${id}" type="${q.k.length > 1 ? "checkbox" : "radio"}" value="${i}" ${v.includes(i) ? "checked" : ""}>${esc(t)}</label>`,
          )
          .join("")
      : q.tol
        ? `<input aria-label="Ergebnis" type="text" value="${esc(v)}" placeholder="Zahl mit Vorzeichen" maxlength="30"> ${q.k === 108 ? "Punkte" : "%"}`
        : `<textarea aria-label="Ihre Antwort" placeholder="Ihre Antwort" maxlength="2800">${esc(v)}</textarea>`;
  return `<article id="q${id}" data-id="${id}" class="${done ? "ok" : ""}"><div class="row"><span class="over">${id} · ${q.tag || (free(q) ? "Freitext" : q.tol ? "Berechnung" : q.r.length ? "Zuordnung" : "Auswahl")}</span><span class="chip">AFB ${q.a}</span><span class="chip gold">${q.bonus ? "★ Bonus · " : ""}${points(q)} XP</span></div>${q.img ? pic(q.img, q.tag === "Übung 26" ? "Waage für Güterangebot und Geldmenge" : q.img === "image15.jpeg" ? "Reallöhne und Verbraucherpreise im Vergleich" : "Fallbeschreibung") : ""}<p class="prompt">${esc(q.p)}</p>${fields}<div class="flow">${free(q) ? "" : btn("check", "Prüfen", "primary")}${btn("show", show ? "Lösung schließen" : "Musterlösung", free(q) ? "primary" : "")}${done ? btn("undo", "Zurücksetzen") : ""}</div><div class="feedback" aria-live="polite">${done ? "<p><strong>✓ " + (free(q) ? "Selbst geprüft" : "Richtig gelöst") + "</strong></p>" : view[id]?.error ? '<p class="bad">' + view[id].error + "</p>" : ""}</div>${show ? `<div class="solution"><strong>Musterlösung</strong>\n${q.o.length ? esc(readable(q, q.k)) + "\n" : ""}${esc(q.s)}${free(q) ? "<p>Vergleichen Sie Begründung und Ergebnis. Ergänzen Sie bei Bedarf Ihre Antwort oben.</p>" + btn("self", "Als korrekt abhaken", "primary") + " " + btn("edit", "Überarbeiten") : ""}</div>` : ""}</article>`;
}
function updateScore() {
  if ($("#score"))
    $("#score").textContent =
      count(C[page - 1]) +
      " / " +
      C[page - 1].q.length +
      " erledigt" +
      (page === 11 ? " · " + Math.round(count(C[10]) * 10) + " %" : "");
}
function judge(q, v) {
  if (q.tol) {
    let raw = v
      .trim()
      .replace("−", "-")
      .replace(",", ".")
      .replace(/\s*%$/, "")
      .replace(/^([+-])\s+/, "$1");
    return (
      /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) &&
      Math.abs(Number(raw) - q.k) < q.tol
    );
  }
  return (
    Array.isArray(v) &&
    v.length === q.k.length &&
    q.k.every((k, j) => k === v[j])
  );
}
function refresh(q) {
  document.getElementById("q" + q.id).outerHTML = task(q);
  updateScore();
}
function action(q, a) {
  let id = q.id,
    v = answer(q),
    m = (view[id] ??= {});
  m.error = "";
  if (a === "show") {
    if (m.show) m.show = false;
    else if (
      confirm(
        "Möchten Sie die Musterlösung jetzt sehen? Wählen Sie „Abbrechen“, um es selbst noch einmal zu versuchen.",
      )
    )
      m.show = true;
  } else if (a === "edit") {
    m.show = false;
    delete S.done[id];
    change();
  } else if (a === "undo") {
    delete S.done[id];
    delete S.answers[id];
    view[id] = {};
    change();
  } else if (a === "self" || a === "check") {
    if (free(q) ? m.show && v.trim() : judge(q, v)) {
      S.done[id] = true;
      if (!S.earned[id]) notify("Gut gemacht! +" + points(q) + " XP ★");
      S.earned[id] = true;
      change();
      if (count(C[page - 1]) === C[page - 1].q.length)
        notify("🏅 Kapitel geschafft! Alle Aufgaben erledigt.");
    } else
      m.error = free(q)
        ? "Geben Sie zuerst Ihre eigene Antwort ein."
        : q.tol
          ? "Prüfen Sie Bezugswert, Vorzeichen und Rundung."
          : q.r.length
            ? "Prüfen Sie Ihre Zuordnungen. " +
              q.k.filter((k, i) => v[i] === k).length +
              " von " +
              q.r.length +
              " stimmen."
            : "Prüfen Sie noch einmal, welche Aussagen vollständig zutreffen.";
  }
  refresh(q);
  const el = document.getElementById("q" + id);
  if (a === "edit") el.querySelector("textarea").focus();
  if (m.error)
    el.querySelector(".feedback").scrollIntoView({ block: "nearest" });
  if (m.show && a === "show")
    el.querySelector(".solution").scrollIntoView({ block: "nearest" });
}
main.oninput = (e) => {
  const x = e.target,
    el = x.closest("[data-id]");
  if (x.type === "range") return plot();
  if (!el) return;
  let id = el.dataset.id,
    q = all.find((q) => q.id === id),
    v = answer(q);
  if (q.r.length) v[x.dataset.j] = x.value === "" ? null : +x.value;
  else if (q.o.length)
    v = [...el.querySelectorAll("input:checked")].map((y) => +y.value);
  else v = x.value;
  if (Array.isArray(v) ? v.some(Number.isInteger) : v.trim()) S.answers[id] = v;
  else delete S.answers[id];
  delete S.done[id];
  el.classList.remove("ok");
  el.querySelector(".feedback").textContent = "";
  if (view[id]) view[id].error = "";
  change();
  updateScore();
};
main.ondragstart = (e) => {
  if (e.target.dataset.drag)
    e.dataTransfer.setData(
      "text/plain",
      e.target.closest("article").dataset.id + ":" + e.target.dataset.drag,
    );
};
main.ondragover = (e) => {
  if (e.target.closest(".drop")) e.preventDefault();
};
main.ondrop = (e) => {
  let l = e.target.closest(".drop");
  if (!l) return;
  e.preventDefault();
  let [id, i] = e.dataTransfer.getData("text/plain").split(":");
  if (id === l.closest("article").dataset.id) {
    let x = l.querySelector("select");
    x.value = i;
    x.dispatchEvent(new Event("input", { bubbles: true }));
  }
};
function checklist() {
  return (
    hero(
      "Kapitel 12",
      "Selbstcheck",
      "1 bedeutet „noch unsicher“, 5 bedeutet „kann ich selbstständig erklären“. Bewerten Sie sich und haken Sie die Kompetenz anschließend ab.",
    ) +
    [false, true]
      .map(
        (d) =>
          "<h2>" +
          (d ? "Erledigt" : "Offen") +
          "</h2>" +
          skills
            .map((s, i) =>
              !!S.checked[i] !== d
                ? ""
                : `<article>${s}<div class="flow">${[1, 2, 3, 4, 5].map((k) => btn("rate:" + i + ":" + k, k, S.ratings[i] === k ? "primary" : "")).join("")}${btn("tick:" + i, d ? "↶ Zurück zu offen" : "✓ Erledigt")}${btn("unrate:" + i, "Zurücksetzen")}</div></article>`,
            )
            .join(""),
      )
      .join("") +
    link(13, "Zu den Lernübersichten →", "primary")
  );
}
const words = {
  Basisjahr: "Bezugsjahr des Index mit dem Wert 100.",
  Deflation: "Anhaltender Rückgang des allgemeinen Preisniveaus.",
  Devisen: "Guthaben in fremder Währung.",
  Fiskalinflation:
    "Zusätzliche staatliche Nachfrage erzeugt bei knappen Kapazitäten Preisdruck.",
  Geldmenge:
    "Bestand der als Geld erfassten Zahlungsmittel, je nach Abgrenzung einschließlich Bankguthaben.",
  Gläubiger: "Hat Anspruch auf eine Zahlung.",
  HVPI: "Harmonisierter Verbraucherpreisindex für vergleichbare Preisentwicklungen in der EU.",
  Hyperinflation:
    "Extrem schneller allgemeiner Preisanstieg mit massivem Geldwertverlust.",
  Inflationsrate:
    "Relative Veränderung des Preisindex gegenüber dem Vergleichszeitraum.",
  Kaufkraft:
    "Menge an Gütern und Leistungen, die Sie für einen Geldbetrag erhalten.",
  Konjunkturpolitik:
    "Maßnahmen zur Beeinflussung der gesamtwirtschaftlichen Entwicklung.",
  Kosteninflation: "Betriebe geben steigende Kosten über Preise weiter.",
  Marge: "Hier die Differenz zwischen Verkaufspreis und Kosten je Stück.",
  Nachfrageüberhang:
    "Bei gegebenem Preis ist die nachgefragte Menge größer als die angebotene.",
  Nominallohn: "In Geld gezahltes Arbeitsentgelt.",
  Preisniveau: "Zusammenfassender Maßstab für die Höhe vieler Preise.",
  Produktivität:
    "Produktion im Verhältnis zum Einsatz, etwa je Erwerbstätigen.",
  Reallohn: "Um die Preisentwicklung bereinigter Lohn.",
  Reparationen: "Entschädigungsleistungen nach einem Krieg.",
  Sachwerte: "Vermögenswerte wie Grundstücke und Gold.",
  Schuldner: "Muss eine Verbindlichkeit erfüllen.",
  Umlaufgeschwindigkeit:
    "Wie oft eine Geldeinheit in einem Zeitraum im Mittel für Käufe eingesetzt wird.",
  VPI: "Verbraucherpreisindex für die Preisentwicklung des privaten Konsums.",
  Warenkorb: "Repräsentative Auswahl von Waren und Dienstleistungen.",
  Wägungsschema: "Anteile der Ausgabengruppen am Gesamtverbrauch.",
  Zahlungsbilanz: "Erfassung wirtschaftlicher Transaktionen mit dem Ausland.",
};
function gallery() {
  const left = xp() - S.owned.reduce((n, i) => n + cost[i], 0);
  return (
    hero(
      "Level " + (1 + Math.floor(xp() / 150)) + " · " + xp() + " XP",
      "Ihre Galerie",
      left +
        " XP verfügbar. Ihr Begleiter erscheint oben im Kurs. Das Level steigt mit je 150 verdienten XP.",
    ) +
    "<h2>Kapitelmedaillen</h2><p>" +
    C.map(
      (c, i) =>
        `<span class="chip">${count(c) === c.q.length ? "🏅" : "○"} ${pad(i + 1)}</span> `,
    ).join("") +
    '</p><div class="grid">' +
    pets
      .map(
        (p, i) =>
          `<div class="card ${S.pet === i ? "chosen" : ""}"><div class="pet">${p}</div><h3>${["Fuchs", "Panda", "Eule", "Krake", "Tiger", "Einhorn", "Drache", "Saturn"][i]}</h3>${btn("pet:" + i, S.pet === i ? "✓ Aktiv" : S.owned.includes(i) ? "Auswählen" : cost[i] + " XP · Freischalten")}</div>`,
      )
      .join("") +
    "</div>"
  );
}
function report() {
  return C.map((c, j) => {
    const rows = c.q
      .filter((q) => q.id in S.answers)
      .map(
        (q) =>
          `<h3>${q.id} · AFB ${q.a} · ${S.done[q.id] ? (free(q) ? "Selbst geprüft" : "Richtig") : "In Bearbeitung"}</h3><p class="prompt">${esc(q.p)}</p><p class="prompt"><strong>Ihre Antwort</strong>\n${esc(readable(q, answer(q)))}</p><hr>`,
      )
      .join("");
    return rows ? "<h2>" + pad(j + 1) + " · " + c.title + "</h2>" + rows : "";
  }).join("");
}
function summary() {
  return (
    hero(
      "Kapitel 13",
      "Lernübersichten",
      "Nutzen Sie die Merksätze zur Wiederholung. Öffnen Sie die Details, um Beispiele und Rechenwege nachzulesen.",
    ) +
    C.slice(0, 10)
      .map(
        (c, i) =>
          `<article>${icon(c)}<h2>${pad(i + 1)} · ${c.title}</h2><div class="note">${c.summary}</div><details><summary>Vertiefen und wiederholen</summary>${fmt(c.text)}</details><div class="flow">${link(i + 1, "Zum Kapitel →")}</div></article>`,
      )
      .join("") +
    link(11, "Test wiederholen")
  );
}
function render() {
  side.classList.remove("open");
  page = Number(location.hash.slice(1)) || 0;
  if (!Number.isInteger(S.last) || S.last < 1 || S.last > 13) S.last = 1;
  if (!Number.isInteger(page) || page < 0 || page > (user?.teacher ? 17 : 16))
    page = 0;
  if (page > 0 && page <= 13 && S.last !== page) {
    S.last = page;
    change();
  }
  stats();
  main.innerHTML =
    (page === 0
      ? home()
      : page <= 11
        ? chapter(C[page - 1])
        : page === 12
          ? checklist()
          : page === 13
            ? summary()
            : page === 14
              ? hero(
                  "Nachschlagen",
                  "Lexikon",
                  "Öffnen Sie einen Begriff für die kurze Definition.",
                ) +
                Object.entries(words)
                  .map(
                    ([k, v]) =>
                      `<details class="panel"><summary>${k}</summary>${v}</details>`,
                  )
                  .join("")
              : page === 15
                ? gallery()
                : page === 16
                  ? hero(
                      "Lernportfolio",
                      "Meine Antworten",
                      "Im Druckdialog können Sie alle bisherigen Antworten zusammen als PDF sichern. Auch Entwürfe sind enthalten.",
                      btn("print", "PDF / Drucken"),
                    ) +
                    "<article>" +
                    (report() || "Noch keine Antworten vorhanden.") +
                    "</article>"
                  : room()) +
    `<footer><details><summary>Hinweise · KI-Nachweis und Datenschutz</summary><p>Die Konzeption, Gestaltung und technische Überarbeitung dieses Kurses erfolgten am 20.12.2026 unter Nutzung von ChatGPT (GPT-6, Codex). Das KI-Werkzeug wurde insbesondere zur Strukturierung von Kursinhalten sowie zur Erstellung und Überarbeitung von HTML und CSS eingesetzt. Einzelne Grafiken wurden ebenfalls KI-gestützt erstellt. Die fachliche und redaktionelle Prüfung sowie die abschließende Auswahl und Anpassung der Inhalte obliegen der kurserstellenden Lehrkraft. Die Kennzeichnung orientiert sich an den Empfehlungen der Universität Hamburg zum Umgang mit generativer KI.</p><p>Unterrichtsmaterialien und Abbildungen aus den bereitgestellten Vorlagen. Der betriebliche Rahmen verbindet die Fallpersonen zu einer fiktiven Geschichte. Externe Videos und Übungen öffnen sich erst auf Ihre Anforderung. Verwenden Sie einen Nicknamen ohne Klarnamen. Gastdaten liegen in diesem Browser, Kontodaten und Antworten bei Netlify. Lehrkräfte sehen den Bearbeitungsstand der gewählten Klasse.</p></details></footer>`;
  plot();
  updateScore();
}
function modal(t, html) {
  dlg.innerHTML =
    '<div class="row"><h2>' +
    t +
    "</h2>" +
    btn("close", "Schließen") +
    "</div>" +
    html +
    '<p role="alert"></p>';
  if (!dlg.open) dlg.showModal();
}
function account(mode = "login") {
  if (user)
    return modal(
      "Konto",
      "<p>" +
        esc(user.name || "Lehrkraft") +
        " · " +
        esc(user.g) +
        "</p>" +
        (user.teacher
          ? btn("room", "Klassenraum")
          : btn("retry", "Erneut speichern")) +
        " " +
        btn("logout", "Abmelden"),
    );
  modal(
    "Ihr Zugang",
    `<div class="flow">${["login", "register", "teacher"].map((m, i) => btn(m, ["Anmelden", "Registrieren", "Lehrkraft"][i], m === mode ? "primary" : "")).join("")}</div><p>Die Klasse bestimmt die Zuordnung. Verwenden Sie keine Klarnamen.</p><form data-mode="${mode}"><label>Klasse<input required maxlength="32" name="group" autocomplete="off"></label>${mode === "teacher" ? '<label>Lehrkraftcode<input name="code" required type="password"></label>' : '<label>Nickname<input name="name" required maxlength="32" autocomplete="username"></label><label>Passwort · mindestens 8 Zeichen<input name="password" minlength="8" maxlength="160" type="password" required autocomplete="' + (mode === "login" ? "current" : "new") + '-password"></label>'}${mode === "register" ? '<label><input style="display:inline;width:auto" type="checkbox" name="carry"> Eigenen Gastfortschritt übernehmen</label><br>' : ""}<button class="primary">${mode === "register" ? "Konto erstellen" : "Anmelden"}</button></form><hr>Ohne Anmeldung bleibt Ihr Fortschritt auf diesem Gerät. ${btn("wipe", "Gastdaten löschen")}`,
  );
}
function room() {
  return (
    hero(
      "Lehrkraft · " + esc(user.g),
      "Klassenraum",
      "Selbstkontrollen und Übungen sind Lernstände. Die Testanzeige schließt selbst bewertete Antworten ein.",
    ) +
    `<div class="flow">${btn("room", "Aktualisieren", "primary")}${btn("clear", "Gesamten Klassenfortschritt löschen")}</div>` +
    (people.length
      ? people
          .map(
            (p, j) =>
              `<article><h2>${esc(p.name)}</h2><p>${p.attempts.length} begonnen · ${count({ q: all }, p.done || {})} von ${all.length} erledigt · Test ${count(C[10], p.done || {})}/10</p><details><summary>Kapitel und Selbstcheck</summary>${C.map((c) => "<p>" + c.title + " · " + count(c, p.done || {}) + " / " + c.q.length + "</p>").join("")}${skills.map((s, i) => "<p>" + s + " · " + esc(p.ratings?.[i] || "–") + "/5 " + (p.checked?.[i] ? "✓" : "") + "</p>").join("")}</details><div class="flow">${btn("password:" + j, "Passwort zurücksetzen")}${btn("reset:" + j, "Fortschritt löschen")}${btn("remove:" + j, "Konto entfernen")}</div></article>`,
          )
          .join("")
      : "<p>Keine Einträge geladen. Wählen Sie „Aktualisieren“.</p>")
  );
}
function go(n) {
  if (location.hash === "#" + n) render();
  else location.hash = n;
  scrollTo(0, 0);
}
async function loadRoom() {
  people = (await api("list")).people.sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  go(17);
}
function init(u) {
  user = u;
  S = { ...blank(), ...(user && !user.teacher ? user.state : guest()) };
  view = {};
  people = [];
  $("#sync").textContent = user && !user.teacher ? "✓ Geladen" : "Lokal";
}
function problem(e) {
  if (dlg.open) $("dialog [role=alert]").textContent = e.message;
  else notify(e.message);
}
dlg.onsubmit = async (e) => {
  e.preventDefault();
  let form = e.target,
    d = Object.fromEntries(new FormData(form)),
    mode = form.dataset.mode;
  form.querySelector("button").disabled = true;
  try {
    if (mode === "password") {
      await api(mode, { target: selected, password: d.password });
      dlg.close();
      notify("Passwort geändert. Alte Sitzungen sind beendet.");
      return;
    }
    let u = await api(mode, d);
    init(u);
    dlg.close();
    if (u.teacher) {
      go(17);
      await loadRoom();
    } else {
      if (d.carry) {
        S = { ...blank(), ...guest() };
        change();
        await send();
        if (!dirty) localStorage.removeItem("preiswerk");
      }
      go(S.last);
      render();
    }
  } catch (e) {
    problem(e);
  } finally {
    form.querySelector("button").disabled = false;
  }
};
$("#account").onclick = () => account();
$("#menu").onclick = () => side.classList.toggle("open");
$("#xp").onclick = () => go(15);
side.onclick = () => side.classList.remove("open");
document.addEventListener("click", async (e) => {
  let b = e.target.closest("[data-act]");
  if (!b) return;
  const [a, i, k] = b.dataset.act.split(":"),
    j = +i;
  const el = b.closest("[data-id]");
  if (el)
    return action(
      all.find((q) => q.id === el.dataset.id),
      a,
    );
  try {
    if (a === "jump")
      return scrollBy(0, $("#tasks").getBoundingClientRect().top - 85);
    if (a === "play") {
      const url = C[page - 1].video[1],
        id = new URL(url).searchParams.get("v");
      $("#player").innerHTML =
        `<iframe title="Unterrichtsfilm" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen src="${id ? "https://www.youtube-nocookie.com/embed/" + id : "https://player.vimeo.com/video/293924544?dnt=1"}"></iframe>`;
      return;
    }
    if (a === "close") return dlg.close();
    if (["login", "register", "teacher"].includes(a)) return account(a);
    if (
      a === "wipe" &&
      confirm("Alle Gastantworten und XP auf diesem Gerät löschen?")
    ) {
      localStorage.removeItem("preiswerk");
      init(null);
      dlg.close();
      render();
      return;
    }
    if (a === "retry") {
      dlg.close();
      change();
      await send();
      return;
    }
    if (a === "logout") {
      await send();
      if (dirty || saving)
        throw Error(
          "Bitte warten Sie auf die Speicherung. Sichern Sie bei Konflikten Ihre Antworten als PDF und laden Sie die Seite neu.",
        );
      await api("logout");
      init(null);
      dlg.close();
      go(0);
      render();
      return;
    }
    if (a === "room") {
      dlg.close();
      return await loadRoom();
    }
    if (a === "password") {
      selected = people[j].name;
      return modal(
        "Passwort für " + esc(selected),
        '<form data-mode="password"><label>Neues Passwort<input name="password" minlength="8" maxlength="160" required type="password" autocomplete="new-password"></label><button class="primary">Passwort ändern</button></form>',
      );
    }
    if (["clear", "remove", "reset"].includes(a)) {
      const target = people[j]?.name;
      if (
        !confirm(
          (a === "clear"
            ? "Alle Fortschritte der Klasse " + user.g
            : (a === "remove"
                ? "Konto und Antworten von "
                : "Fortschritt von ") + target) + " unwiderruflich löschen?",
        )
      )
        return;
      if (
        a === "clear" &&
        prompt("Geben Sie zur Bestätigung den Klassennamen ein.") !== user.g
      )
        return;
      await api(a, { target });
      return await loadRoom();
    }
    if (a === "print") {
      if (!report()) return notify("Bearbeiten Sie zuerst eine Aufgabe.");
      $("#paper").innerHTML =
        "<h1>Inflation und Deflation</h1><p>" +
        esc(user?.name || "Gast") +
        " · " +
        esc(user?.name ? user.g : "Lernportfolio") +
        "</p>" +
        report();
      window.print();
      return;
    }
    if (a === "rate") S.ratings[j] = +k;
    else if (a === "tick") {
      if (!S.ratings[j]) return notify("Bitte wählen Sie zuerst eine Stufe.");
      S.checked[j] = !S.checked[j];
    } else if (a === "unrate") {
      delete S.checked[j];
      delete S.ratings[j];
    } else if (a === "pet") {
      if (!S.owned.includes(j)) {
        const left = xp() - S.owned.reduce((n, i) => n + cost[i], 0);
        if (left < cost[j])
          return notify("Es fehlen noch " + (cost[j] - left) + " XP.");
        if (!confirm(pets[j] + " für " + cost[j] + " XP freischalten?")) return;
        S.owned.push(j);
      }
      S.pet = j;
    } else return;
    change();
    render();
  } catch (err) {
    problem(err);
  }
});
window.onhashchange = () => {
  render();
  scrollTo(0, 0);
};
window.onafterprint = () => ($("#paper").innerHTML = "");
async function boot() {
  C = COURSE;
  all = C.flatMap((c, i) =>
    c.q.map((q, j) => Object.assign(q, { id: i + 1 + "." + (j + 1) })),
  );
  let u = null;
  if (location.protocol === "https:")
    try {
      u = await api("me");
    } catch (e) {
      if (!e.message.includes("melden Sie sich"))
        notify("Kontospeicher nicht erreichbar. Gastmodus aktiv.");
    }
  init(u);
  if (u?.teacher) {
    page = 17;
    try {
      await loadRoom();
      render();
    } catch (e) {
      go(17);
      render();
      problem(e);
    }
  } else render();
}
boot().catch((e) => {
  main.textContent = "Kurs konnte nicht geladen werden. " + e.message;
});
