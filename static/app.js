/* ── State ────────────────────────────────────────────── */
const state = {
  currentScreen: "overview",
  history: [],
  selectedHistoryIndex: null,
  isSubmitting: false,
};

/* ── DOM refs ────────────────────────────────────────── */
const screenMap = {
  overview: document.getElementById("screen-overview"),
  check: document.getElementById("screen-check"),
  history: document.getElementById("screen-history"),
  safety: document.getElementById("screen-safety"),
};

const navButtons = [...document.querySelectorAll(".nav-link")];
const shortcutButtons = [...document.querySelectorAll("[data-screen-target]")];
const chatForm = document.getElementById("chat-form");
const userIdInput = document.getElementById("user-id");
const symptomsInput = document.getElementById("symptoms");
const submitButton = document.getElementById("submit-button");
const formStatus = document.getElementById("form-status");
const resultCard = document.getElementById("result-card");
const emptyResult = document.getElementById("empty-result");
const diagnosisText = document.getElementById("diagnosis-text");
const recommendationsList = document.getElementById("recommendations-list");
const resultDisclaimer = document.getElementById("result-disclaimer");
const sourceBadge = document.getElementById("source-badge");
const sourceBanner = document.getElementById("source-banner");
const sourceTitle = document.getElementById("source-title");
const sourceDescription = document.getElementById("source-description");
const historyList = document.getElementById("history-list");
const refreshHistoryButton = document.getElementById("refresh-history");
const loadHistoryInlineButton = document.getElementById("load-history-inline");
const jumpToCheckButton = document.getElementById("jump-to-check");
const historySourceBadge = document.getElementById("history-source-badge");
const historyDetail = document.getElementById("history-detail");
const historyDetailEmpty = document.getElementById("history-detail-empty");
const historyDetailSymptoms = document.getElementById("history-detail-symptoms");
const historyDetailDiagnosis = document.getElementById("history-detail-diagnosis");
const historyDetailRecommendations = document.getElementById("history-detail-recommendations");
const historySourceBanner = document.getElementById("history-source-banner");
const historySourceTitle = document.getElementById("history-source-title");
const historySourceDescription = document.getElementById("history-source-description");
const toastContainer = document.getElementById("toast-container");

/* ── Utilities ───────────────────────────────────────── */

/** Generate a short random user ID like "user_a3k9" */
function generateUserId() {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  for (let i = 0; i < 4; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return `user_${id}`;
}

/** Show a toast notification */
function showToast(message, type = "info") {
  const icons = { success: "✓", error: "✕", info: "ℹ" };
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type] || icons.info}</span><span>${message}</span>`;
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("removing");
    toast.addEventListener("animationend", () => toast.remove());
  }, 3500);
}

/** Toggle loading state on the submit button */
function setLoading(loading) {
  state.isSubmitting = loading;
  submitButton.disabled = loading;
  if (loading) {
    submitButton.classList.add("btn-loading");
    submitButton.dataset.originalText = submitButton.textContent;
    submitButton.textContent = "Analyzing...";
  } else {
    submitButton.classList.remove("btn-loading");
    submitButton.textContent = submitButton.dataset.originalText || "Generate Guidance";
  }
}

/* ── Navigation ──────────────────────────────────────── */

function goToScreen(screenName) {
  if (state.currentScreen === screenName) return;
  state.currentScreen = screenName;

  Object.entries(screenMap).forEach(([name, el]) => {
    el.classList.toggle("active", name === screenName);
  });

  navButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.screen === screenName);
  });
}

/* ── Source copy helpers ─────────────────────────────── */

function getSourceCopy(source) {
  if (source === "fallback") {
    return {
      badge: "fallback",
      title: "Local fallback guidance",
      description:
        "Gemini was unavailable or returned an unusable result. This response was generated from local symptom rules.",
    };
  }
  return {
    badge: "gemini",
    title: "Gemini-assisted guidance",
    description:
      "Generated from the Gemini API using a single low-cost structured prompt.",
  };
}

function applySourceStyles(source, badgeEl, bannerEl, titleEl, descEl) {
  const copy = getSourceCopy(source);
  badgeEl.textContent = copy.badge;
  badgeEl.classList.toggle("fallback", source === "fallback");
  bannerEl.classList.toggle("fallback", source === "fallback");
  bannerEl.classList.toggle("gemini", source !== "fallback");
  titleEl.textContent = copy.title;
  descEl.textContent = copy.description;
}

/* ── Rendering ───────────────────────────────────────── */

function renderLatestResponse(response) {
  diagnosisText.textContent = response.diagnosis;
  resultDisclaimer.textContent = response.disclaimer;
  recommendationsList.innerHTML = "";

  response.recommendations.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    recommendationsList.appendChild(li);
  });

  applySourceStyles(
    response.source,
    sourceBadge,
    sourceBanner,
    sourceTitle,
    sourceDescription,
  );

  emptyResult.classList.add("hidden");
  resultCard.classList.remove("hidden");
}

function renderHistory(items) {
  state.history = [...items].reverse();
  state.selectedHistoryIndex = state.history.length ? 0 : null;
  historyList.innerHTML = "";

  if (!state.history.length) {
    historyList.innerHTML =
      '<p class="empty-state">No conversations stored yet for this user.</p>';
    renderHistoryDetail();
    return;
  }

  state.history.forEach((item, index) => {
    const source = item.response?.source || "pending";
    const container = document.createElement("article");
    container.className = `history-item${index === state.selectedHistoryIndex ? " active" : ""}`;

    const header = document.createElement("div");
    header.className = "history-item-header";

    const symptoms = document.createElement("p");
    symptoms.className = "history-symptoms";
    symptoms.textContent = item.symptoms;

    const badge = document.createElement("span");
    badge.className = `mini-badge ${
      source === "fallback" ? "fallback" : source === "pending" ? "pending" : "gemini"
    }`;
    badge.textContent = source;

    header.append(symptoms, badge);

    const response = document.createElement("p");
    response.className = "history-response";
    response.textContent = item.response?.diagnosis || "Pending response";

    const meta = document.createElement("div");
    meta.className = "history-item-meta";
    meta.innerHTML = '<span class="panel-note">In-memory</span>';

    container.append(header, response, meta);
    container.addEventListener("click", () => {
      state.selectedHistoryIndex = index;
      document.querySelectorAll(".history-item").forEach((el, i) => {
        el.classList.toggle("active", i === index);
      });
      renderHistoryDetail();
    });
    historyList.appendChild(container);
  });

  renderHistoryDetail();
}

function renderHistoryDetail() {
  const item =
    state.selectedHistoryIndex === null
      ? null
      : state.history[state.selectedHistoryIndex];

  if (!item || !item.response) {
    historyDetail.classList.add("hidden");
    historyDetailEmpty.classList.remove("hidden");
    historySourceBadge.textContent = "source";
    historySourceBadge.classList.remove("fallback");
    return;
  }

  historyDetailEmpty.classList.add("hidden");
  historyDetail.classList.remove("hidden");
  historyDetailSymptoms.textContent = item.symptoms;
  historyDetailDiagnosis.textContent = item.response.diagnosis;
  historyDetailRecommendations.innerHTML = "";
  item.response.recommendations.forEach((entry) => {
    const li = document.createElement("li");
    li.textContent = entry;
    historyDetailRecommendations.appendChild(li);
  });

  applySourceStyles(
    item.response.source,
    historySourceBadge,
    historySourceBanner,
    historySourceTitle,
    historySourceDescription,
  );
}

/* ── API calls ───────────────────────────────────────── */

async function loadHistory() {
  const userId = userIdInput.value.trim();
  if (!userId) {
    historyList.innerHTML =
      '<p class="empty-state">Enter a user ID on the New Check screen first.</p>';
    state.history = [];
    state.selectedHistoryIndex = null;
    renderHistoryDetail();
    return;
  }

  historyList.innerHTML = '<p class="empty-state">Loading...</p>';
  try {
    const res = await fetch(`/history/${encodeURIComponent(userId)}`, {
      method: "POST",
    });
    const data = await res.json();
    renderHistory(data.history || []);
  } catch {
    historyList.innerHTML =
      '<p class="empty-state">Unable to load history right now.</p>';
  }
}

async function submitChat(event) {
  event.preventDefault();
  if (state.isSubmitting) return;

  const user_id = userIdInput.value.trim();
  const symptoms = symptomsInput.value.trim();

  if (!user_id || !symptoms) {
    showToast("Please enter a user ID and symptoms.", "error");
    return;
  }

  setLoading(true);
  formStatus.textContent = "Analyzing symptoms...";

  try {
    const res = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id, symptoms }),
    });
    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Unable to generate diagnosis");
    }

    renderLatestResponse(data);

    if (data.source === "fallback") {
      formStatus.textContent = "Fallback guidance used — Gemini was unavailable.";
      showToast("Fallback guidance generated", "info");
    } else {
      formStatus.textContent = "Gemini guidance ready.";
      showToast("Guidance generated successfully", "success");
    }

    // Quietly refresh history in the background
    loadHistory().catch(() => {});
  } catch (error) {
    formStatus.textContent = error.message;
    showToast(error.message, "error");
  } finally {
    setLoading(false);
  }
}

/* ── Event listeners ─────────────────────────────────── */

navButtons.forEach((btn) => {
  btn.addEventListener("click", () => goToScreen(btn.dataset.screen));
});

shortcutButtons.forEach((btn) => {
  btn.addEventListener("click", () => goToScreen(btn.dataset.screenTarget));
});

document.querySelectorAll(".symptom-chip").forEach((btn) => {
  btn.addEventListener("click", () => {
    symptomsInput.value = btn.dataset.symptoms || "";
    goToScreen("check");
    symptomsInput.focus();
  });
});

chatForm.addEventListener("submit", submitChat);
refreshHistoryButton.addEventListener("click", loadHistory);
loadHistoryInlineButton.addEventListener("click", loadHistory);
jumpToCheckButton.addEventListener("click", () => goToScreen("check"));

// Ctrl+Enter to submit from anywhere on the page
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    if (state.currentScreen === "check" && !state.isSubmitting) {
      e.preventDefault();
      chatForm.requestSubmit();
    }
  }
});

/* ── Init ────────────────────────────────────────────── */
userIdInput.value = generateUserId();
