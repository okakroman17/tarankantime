const SERVER = {
  host: "play.tarankantima.pro",
  javaPort: 25565,
  bedrockPort: 19132,
};

// DonationAlerts page, for example "https://www.donationalerts.com/r/username".
const DONATE_URL = "";
const DONATE_NOTE = "В комментарии к платежу укажи свой игровой ник — зачислим вручную в течение 10 минут.";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

let currentMode = "java";

/* ---------- IP card ---------- */
const ipEl = $("#serverIp");
const portHint = $("#portHint");

function renderAddress() {
  const bedrock = currentMode === "bedrock";
  ipEl.textContent = bedrock ? `${SERVER.host}:${SERVER.bedrockPort}` : SERVER.host;
  portHint.textContent = bedrock ? `порт ${SERVER.bedrockPort}` : `порт ${SERVER.javaPort}`;
}

$$(".ip-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    currentMode = tab.dataset.mode;
    $$(".ip-tab").forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
    renderAddress();
  });
});

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}

let toastTimer;
function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("is-visible"), 2200);
}

$("#copyIp").addEventListener("click", async () => {
  const value = currentMode === "bedrock"
    ? `${SERVER.host}:${SERVER.bedrockPort}`
    : SERVER.host;
  const ok = await copyText(value);
  toast(ok ? "Адрес скопирован" : "Не получилось скопировать");
});

$$(".copy-address").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const ok = await copyText(btn.dataset.address);
    toast(ok ? "Адрес скопирован" : "Не получилось скопировать");
  });
});

/* ---------- Server status ---------- */
const statusEl = $("#status");
const statOnline = $("#statOnline");

function setStatus(kind, text) {
  statusEl.innerHTML = `<span class="status__dot ${kind}"></span> ${text}`;
}

async function updateStatus() {
  setStatus("", "Проверяем сервер…");
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(`https://api.mcsrvstat.us/3/${SERVER.host}`, {
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) throw new Error("status api");
    const data = await res.json();
    if (data.online) {
      const online = data.players?.online ?? 0;
      const max = data.players?.max ?? "—";
      setStatus("is-online", `Онлайн · ${online}/${max}`);
      statOnline.textContent = online;
    } else {
      setStatus("is-offline", "Сервер скоро · идёт сборка");
      statOnline.textContent = "0";
    }
  } catch {
    setStatus("is-offline", "Статус недоступен · сервер в сборке");
    statOnline.textContent = "—";
  }
}

updateStatus();
setInterval(updateStatus, 60_000);

/* ---------- Modal ---------- */
const modal = $("#modal");
const modalTitle = $("#modalTitle");
const modalText = $("#modalText");

const modalAction = $("#modalAction");

function openModal(title, text, action) {
  modalTitle.textContent = title;
  modalText.textContent = text;
  if (action && action.url) {
    modalAction.href = action.url;
    modalAction.textContent = action.label || "Перейти к оплате";
    modalAction.hidden = false;
  } else {
    modalAction.hidden = true;
    modalAction.removeAttribute("href");
  }
  modal.classList.add("is-open");
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

$("#modalClose").addEventListener("click", closeModal);
$("#modalOk").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modal.classList.contains("is-open")) closeModal();
});

$$(".buy").forEach((btn) => {
  btn.addEventListener("click", () => {
    openModal(
      btn.dataset.item,
      "Покупается в игре: /shop. Цена — в кристаллах. Кристаллы можно получить в блоке «Донат» ниже или заработать на ивентах."
    );
  });
});

$$(".pack").forEach((btn) => {
  btn.addEventListener("click", () => {
    const crystals = btn.dataset.crystals;
    const price = btn.dataset.price;
    openModal(
      `${crystals} кристаллов`,
      `Стоимость ${price} ₽. Оплата картой или СБП через DonationAlerts. ${DONATE_NOTE}`,
      DONATE_URL ? { label: `Оплатить ${price} ₽`, url: DONATE_URL } : null
    );
  });
});

$$(".rank").forEach((btn) => {
  btn.addEventListener("click", () => {
    openModal(
      btn.dataset.item,
      `Косметический ранг за ${btn.querySelector("span").textContent}. Не даёт преимуществ в бою. ${DONATE_NOTE}`,
      DONATE_URL ? { label: "Оплатить", url: DONATE_URL } : null
    );
  });
});

/* ---------- Mobile nav ---------- */
const burger = $("#burger");
const navLinks = $("#navLinks");

burger.addEventListener("click", () => {
  const open = navLinks.classList.toggle("is-open");
  burger.setAttribute("aria-expanded", String(open));
});

$$("#navLinks a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
  });
});

/* ---------- Reveal on scroll ---------- */
const revealTargets = $$(".card, .shop-card, .start-card, .section__head, .world__copy, .world__map, .donate, .rules details");
revealTargets.forEach((el) => el.classList.add("reveal"));

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealTargets.forEach((el) => observer.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add("is-visible"));
}

/* ---------- Small QoL ---------- */
renderAddress();

// Prevent the demo modal from opening on page load.
closeModal();
