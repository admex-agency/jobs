const root = "/flamingo/meeting2122026/";
const mom = root + "mom/";
const backend = "https://flamingo-mom-02dec2026.hungcuong-oscartran.chatgpt.site";
const routeLangs = ["en", "vi", "zh"];
let token = "";
let pending;
let currentView;

function language() {
  const lang = new URLSearchParams(location.search).get("lang");
  return routeLangs.includes(lang) ? lang : "en";
}

function locationFor(page, lang) {
  return page + "?lang=" + lang;
}

function isMom() {
  return location.pathname.replace(/\/$/, "") === mom.slice(0, -1);
}

function request(endpoint, params, init = {}) {
  const url = new URL("/api/branded/" + endpoint, backend);
  url.search = new URLSearchParams(params);
  const headers = new Headers(init.headers);
  if (token && endpoint === "page") headers.set("Authorization", "Bearer " + token);
  return fetch(url, { ...init, headers, credentials: "omit", cache: "no-store", redirect: "error" });
}

function rewriteRoutes() {
  for (const link of document.querySelectorAll("a[href]")) {
    const href = link.getAttribute("href");
    if (href.startsWith("/?")) link.setAttribute("href", root + href.slice(1));
    if (href.startsWith("/mom/?")) link.setAttribute("href", mom + href.slice(5));
  }
}

function showMeetingLanguage(lang) {
  const selected = lang === "vi" ? "vi" : "en";
  document.documentElement.lang = selected;
  document.querySelectorAll("[data-panel]").forEach(panel => { panel.hidden = panel.dataset.panel !== selected; });
  document.querySelectorAll("[data-en][data-vi]").forEach(label => { label.textContent = label.dataset[selected]; });
  document.querySelectorAll("[data-language]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.language === selected)));
  document.querySelectorAll("[data-section]").forEach(link => { link.href = "#" + selected + "-" + link.dataset.section; });
  document.querySelector(".resources-button").href = locationFor(mom, lang);
  document.querySelector(".nav").setAttribute("aria-label", selected === "vi" ? "Các phần của buổi họp" : "Meeting sections");
  document.title = selected === "vi" ? "Thảo luận về thị trường Trung Quốc và kinh doanh du lịch" : "China Market & Tourism Business Discussion";
}

function render(html, view) {
  const page = new DOMParser().parseFromString(html, "text/html");
  page.body.querySelectorAll("script, iframe, object, embed").forEach(node => node.remove());
  const style = document.createElement("style");
  style.id = "meeting-style";
  style.textContent = [...page.head.querySelectorAll("style")].map(node => node.textContent).join("\n");
  document.head.querySelector("#meeting-style")?.remove();
  document.head.append(style);
  document.title = page.title;
  document.documentElement.lang = page.documentElement.lang || "en";
  document.body.className = page.body.className;
  document.body.replaceChildren(...page.body.childNodes);
  currentView = view;
  rewriteRoutes();
  if (view === "meeting") {
    const anchorLang = location.hash.match(/^#(en|vi)-/)?.[1];
    showMeetingLanguage(anchorLang || language());
  }
  scrollToTarget();
}

function scrollToTarget() {
  const target = document.getElementById(location.hash.slice(1));
  if (target && !target.closest("[hidden]")) target.scrollIntoView();
  else window.scrollTo(0, 0);
}

function showError() {
  if (currentView === "login") {
    const form = document.querySelector(".lock-card form");
    if (form && !form.querySelector("[data-connection-error]")) {
      const message = document.createElement("p");
      message.dataset.connectionError = "";
      message.className = "error";
      message.role = "alert";
      message.textContent = "Unable to connect. Please try again. / Vui lòng thử lại.";
      form.append(message);
    }
    return;
  }
  document.body.className = "";
  const message = document.createElement("main");
  message.id = "status";
  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = "Retry / Thử lại";
  retry.addEventListener("click", load, { once: true });
  message.append(retry);
  document.body.replaceChildren(message);
}

async function load() {
  pending?.abort();
  const controller = new AbortController();
  pending = controller;
  const lang = language();
  const view = !token ? "login" : isMom() ? "mom" : "meeting";
  try {
    const result = await request("page", { view, lang }, { signal: controller.signal });
    if (![200, 401, 503].includes(result.status)) throw Error("Meeting page unavailable");
    if (controller.signal.aborted) return;
    if (result.status === 401) token = "";
    render(await result.text(), result.ok && view !== "login" ? view : "login");
  } catch (error) {
    if (error.name !== "AbortError") showError();
  }
}

function navigate(url) {
  history.pushState(null, "", url);
  load();
}

document.addEventListener("click", event => {
  const button = event.target.closest("[data-language]");
  if (button && currentView === "meeting") {
    const lang = button.dataset.language;
    const section = location.hash.match(/^#(?:en|vi)-(.+)$/)?.[1];
    history.replaceState(null, "", locationFor(root, lang) + (section ? "#" + lang + "-" + section : ""));
    showMeetingLanguage(lang);
    document.querySelector(".language-menu").open = false;
    if (section) scrollToTarget();
    return;
  }
  const link = event.target.closest("a[href]");
  if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const href = link.getAttribute("href");
  if (!href.startsWith(root)) return;
  event.preventDefault();
  navigate(href);
});

document.addEventListener("submit", async event => {
  const form = event.target;
  if (form.getAttribute("action")?.startsWith("/lock?")) {
    event.preventDefault();
    token = "";
    navigate(locationFor(root, language()));
    return;
  }
  if (!form.getAttribute("action")?.startsWith("/unlock?")) return;
  event.preventDefault();
  const submit = form.querySelector("button");
  if (submit.disabled) return;
  submit.disabled = true;
  const data = new URLSearchParams(new FormData(form));
  try {
    const result = await request("login", { lang: language() }, { method: "POST", body: data });
    if (!result.ok) {
      if ([400, 401, 429, 503].includes(result.status)) render(await result.text(), "login");
      else throw Error("Authentication unavailable");
      return;
    }
    token = (await result.json()).token;
    if (typeof token !== "string" || !token) throw Error("Invalid session");
    history.replaceState(null, "", locationFor(root, language()));
    await load();
  } catch {
    token = "";
    showError();
  } finally {
    form.reset();
    submit.disabled = false;
  }
});
window.addEventListener("popstate", load);
load();
