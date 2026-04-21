const storageKeys = {
  budgetAmount: "simpleBudgetPreview.budgetAmount",
  budgetPeriod: "simpleBudgetPreview.budgetPeriod",
  legacyWeeklyBudget: "simpleBudgetPreview.weeklyBudget",
  syncSettings: "simpleBudgetPreview.syncSettings",
  transactions: "simpleBudgetPreview.transactions",
};

const categories = [
  { id: "food-drink", label: "Food & Drink", icon: "F" },
  { id: "bills", label: "Bills", icon: "B" },
  { id: "home-improvement", label: "Home Improvement", icon: "H" },
  { id: "entertainment", label: "Entertainment", icon: "E" },
  { id: "groceries", label: "Groceries", icon: "G" },
  { id: "health-wellbeing", label: "Health & Wellbeing", icon: "W" },
  { id: "other", label: "Other", icon: "O" },
  { id: "shopping", label: "Shopping", icon: "S" },
  { id: "transport", label: "Transport", icon: "T" },
  { id: "travel", label: "Travel", icon: "R" },
];

const budgetPeriods = {
  weekly: {
    label: "Weekly",
    heading: "Available This Week",
    description: "Weekly budget ready to track.",
  },
  biweekly: {
    label: "Bi-Weekly",
    heading: "Available This 2-Week Period",
    description: "Bi-weekly budget ready to track.",
  },
  monthly: {
    label: "Monthly",
    heading: "Available This Month",
    description: "Monthly budget ready to track.",
  },
};

const state = {
  budgetAmount: loadBudgetAmount(),
  budgetPeriod: loadBudgetPeriod(),
  syncSettings: loadSyncSettings(),
  transactions: loadTransactions(),
  activeTab: "entry",
};

const elements = {
  budgetPeriodLabel: document.getElementById("budgetPeriodLabel"),
  remainingAmount: document.getElementById("remainingAmount"),
  budgetAmount: document.getElementById("budgetAmount"),
  spentAmount: document.getElementById("spentAmount"),
  transactionCount: document.getElementById("transactionCount"),
  weekRange: document.getElementById("weekRange"),
  budgetDescription: document.getElementById("budgetDescription"),
  openBudgetSetupButton: document.getElementById("openBudgetSetupButton"),
  openGoogleSheetsButton: document.getElementById("openGoogleSheetsButton"),
  backToEntryButton: document.getElementById("backToEntryButton"),
  backFromSyncButton: document.getElementById("backFromSyncButton"),
  weeklyBudgetInput: document.getElementById("weeklyBudgetInput"),
  budgetPeriodInput: document.getElementById("budgetPeriodInput"),
  spreadsheetInput: document.getElementById("spreadsheetInput"),
  sheetNameInput: document.getElementById("sheetNameInput"),
  syncEnabledInput: document.getElementById("syncEnabledInput"),
  syncStatusNote: document.getElementById("syncStatusNote"),
  amountInput: document.getElementById("amountInput"),
  descriptionInput: document.getElementById("descriptionInput"),
  categoryInput: document.getElementById("categoryInput"),
  dateInput: document.getElementById("dateInput"),
  transactionList: document.getElementById("transactionList"),
  emptyState: document.getElementById("emptyState"),
  budgetForm: document.getElementById("budgetForm"),
  syncForm: document.getElementById("syncForm"),
  transactionForm: document.getElementById("transactionForm"),
  tabButtons: Array.from(document.querySelectorAll(".tab-button")),
  entryPanel: document.getElementById("entryPanel"),
  budgetPanel: document.getElementById("budgetPanel"),
  syncPanel: document.getElementById("syncPanel"),
  transactionsPanel: document.getElementById("transactionsPanel"),
};

bootstrap();

function bootstrap() {
  renderCategoryOptions();
  bindEvents();
  elements.weeklyBudgetInput.value = state.budgetAmount || "";
  elements.budgetPeriodInput.value = state.budgetPeriod;
  elements.spreadsheetInput.value = state.syncSettings.spreadsheetIdOrUrl;
  elements.sheetNameInput.value = state.syncSettings.sheetName;
  elements.syncEnabledInput.checked = state.syncSettings.enabled;
  elements.dateInput.value = toDateInputValue(new Date());
  render();
}

function bindEvents() {
  elements.budgetForm.addEventListener("submit", handleBudgetSubmit);
  elements.syncForm.addEventListener("submit", handleSyncSubmit);
  elements.transactionForm.addEventListener("submit", handleTransactionSubmit);
  elements.openBudgetSetupButton.addEventListener("click", () => switchTab("budget"));
  elements.openGoogleSheetsButton.addEventListener("click", () => switchTab("sync"));
  elements.backToEntryButton.addEventListener("click", () => switchTab("entry"));
  elements.backFromSyncButton.addEventListener("click", () => switchTab("entry"));

  elements.tabButtons.forEach((button) => {
    button.addEventListener("click", () => switchTab(button.dataset.tab));
  });
}

function handleBudgetSubmit(event) {
  event.preventDefault();

  const nextBudget = Number.parseFloat(elements.weeklyBudgetInput.value);
  const nextBudgetPeriod = elements.budgetPeriodInput.value;
  if (!Number.isFinite(nextBudget) || nextBudget < 0) {
    return;
  }

  state.budgetAmount = roundToCents(nextBudget);
  state.budgetPeriod = budgetPeriods[nextBudgetPeriod] ? nextBudgetPeriod : "weekly";
  window.localStorage.setItem(storageKeys.budgetAmount, String(state.budgetAmount));
  window.localStorage.setItem(storageKeys.budgetPeriod, state.budgetPeriod);
  switchTab("entry");
  render();
}

function handleSyncSubmit(event) {
  event.preventDefault();

  state.syncSettings = {
    spreadsheetIdOrUrl: elements.spreadsheetInput.value.trim(),
    sheetName: elements.sheetNameInput.value.trim() || "Transactions",
    enabled: elements.syncEnabledInput.checked,
  };

  window.localStorage.setItem(storageKeys.syncSettings, JSON.stringify(state.syncSettings));
  elements.syncStatusNote.textContent = state.syncSettings.enabled
    ? "Saved in the preview. Full Google sign-in and live sync happen in the iPhone app build."
    : "Google Sheets sync is currently turned off in the preview.";
  switchTab("entry");
  render();
}

function handleTransactionSubmit(event) {
  event.preventDefault();

  const amount = Number.parseFloat(elements.amountInput.value);
  const description = elements.descriptionInput.value.trim();
  const category = elements.categoryInput.value;
  const dateValue = elements.dateInput.value;

  if (!Number.isFinite(amount) || amount <= 0 || !dateValue) {
    return;
  }

  const transaction = {
    id: createId(),
    amount: roundToCents(amount),
    description,
    category,
    date: dateValue,
    createdAt: new Date().toISOString(),
  };

  state.transactions.push(transaction);
  saveTransactions();
  elements.transactionForm.reset();
  elements.categoryInput.value = categories[0].id;
  elements.dateInput.value = toDateInputValue(new Date());
  render();
}

function switchTab(nextTab) {
  state.activeTab = nextTab;
  const isEntry = nextTab === "entry";
  const isTransactions = nextTab === "transactions";
  const isBudget = nextTab === "budget";
  const isSync = nextTab === "sync";

  elements.tabButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.tab === nextTab);
  });

  elements.entryPanel.classList.toggle("is-active", isEntry);
  elements.transactionsPanel.classList.toggle("is-active", isTransactions);
  elements.budgetPanel.classList.toggle("is-active", isBudget);
  elements.syncPanel.classList.toggle("is-active", isSync);
}

function render() {
  const currentPeriodTransactions = getCurrentPeriodTransactions();
  const spentThisPeriod = currentPeriodTransactions.reduce((sum, transaction) => sum + transaction.amount, 0);
  const remaining = roundToCents(state.budgetAmount - spentThisPeriod);
  const selectedBudgetPeriod = budgetPeriods[state.budgetPeriod] ?? budgetPeriods.weekly;

  elements.budgetPeriodLabel.textContent = selectedBudgetPeriod.heading;
  elements.remainingAmount.textContent = formatCurrency(remaining);
  elements.remainingAmount.classList.toggle("negative", remaining < 0);
  elements.remainingAmount.classList.toggle("positive", remaining >= 0);
  elements.budgetAmount.textContent = formatCurrency(state.budgetAmount);
  elements.spentAmount.textContent = formatCurrency(spentThisPeriod);
  elements.transactionCount.textContent = String(state.transactions.length);
  elements.weekRange.textContent = formatPeriodRange();
  elements.budgetDescription.textContent = `${selectedBudgetPeriod.label} budget: ${formatCurrency(state.budgetAmount)}`;
  elements.weeklyBudgetInput.value = state.budgetAmount || "";
  elements.budgetPeriodInput.value = state.budgetPeriod;
  elements.syncStatusNote.textContent = state.syncSettings.enabled
    ? `Preview saved for ${state.syncSettings.sheetName}. Full live Google linking works in the iPhone app.`
    : "Google account connection is available in the iOS build.";

  renderTransactions();
}

function renderTransactions() {
  const sortedTransactions = [...state.transactions].sort((left, right) => {
    if (left.date === right.date) {
      return new Date(right.createdAt) - new Date(left.createdAt);
    }

    return new Date(right.date) - new Date(left.date);
  });

  elements.transactionList.innerHTML = "";
  elements.emptyState.hidden = sortedTransactions.length > 0;

  sortedTransactions.forEach((transaction) => {
    const category = categories.find((item) => item.id === transaction.category) ?? categories[categories.length - 1];
    const item = document.createElement("li");
    item.className = "transaction-item";
    item.innerHTML = `
      <div class="transaction-icon" aria-hidden="true">${category.icon}</div>
      <div class="transaction-main">
        <strong>${category.label}</strong>
        ${transaction.description ? `<span>${escapeHtml(transaction.description)}</span>` : ""}
        <span>${formatDate(transaction.date)}</span>
        <button class="transaction-delete" type="button">Delete</button>
      </div>
      <div class="transaction-amount">${formatCurrency(transaction.amount)}</div>
    `;

    item.querySelector(".transaction-delete").addEventListener("click", () => {
      state.transactions = state.transactions.filter((entry) => entry.id !== transaction.id);
      saveTransactions();
      render();
    });

    elements.transactionList.appendChild(item);
  });
}

function renderCategoryOptions() {
  elements.categoryInput.innerHTML = categories
    .map((category) => `<option value="${category.id}">${category.label}</option>`)
    .join("");
}

function getCurrentPeriodTransactions() {
  const { start, end } = getBudgetBounds(new Date(), state.budgetPeriod);

  return state.transactions.filter((transaction) => {
    const transactionDate = new Date(`${transaction.date}T12:00:00`);
    return transactionDate >= start && transactionDate <= end;
  });
}

function getWeekBounds(date) {
  const localDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = localDate.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const start = new Date(localDate);
  start.setDate(localDate.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

function getBiweeklyBounds(date) {
  const weekBounds = getWeekBounds(date);
  const referenceMonday = new Date(2024, 0, 1);
  referenceMonday.setHours(0, 0, 0, 0);

  const diffMs = weekBounds.start.getTime() - referenceMonday.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const biweeklyOffset = Math.floor(diffDays / 14) * 14;

  const start = new Date(referenceMonday);
  start.setDate(referenceMonday.getDate() + biweeklyOffset);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 13);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

function getMonthBounds(date) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  start.setHours(0, 0, 0, 0);

  const end = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

function getBudgetBounds(date, period) {
  switch (period) {
    case "biweekly":
      return getBiweeklyBounds(date);
    case "monthly":
      return getMonthBounds(date);
    case "weekly":
    default:
      return getWeekBounds(date);
  }
}

function formatPeriodRange() {
  const { start, end } = getBudgetBounds(new Date(), state.budgetPeriod);
  const formatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
  return `${formatter.format(start)} - ${formatter.format(end)}`;
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${dateString}T12:00:00`));
}

function formatCurrency(value) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
  }).format(value || 0);
}

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function roundToCents(value) {
  return Math.round(value * 100) / 100;
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `tx-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadBudgetAmount() {
  const value = window.localStorage.getItem(storageKeys.budgetAmount)
    ?? window.localStorage.getItem(storageKeys.legacyWeeklyBudget);
  const parsed = Number.parseFloat(value ?? "0");
  return Number.isFinite(parsed) ? parsed : 0;
}

function loadBudgetPeriod() {
  const saved = window.localStorage.getItem(storageKeys.budgetPeriod);
  return budgetPeriods[saved] ? saved : "weekly";
}

function loadTransactions() {
  const saved = window.localStorage.getItem(storageKeys.transactions);

  if (!saved) {
    return [];
  }

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSyncSettings() {
  const saved = window.localStorage.getItem(storageKeys.syncSettings);

  if (!saved) {
    return {
      spreadsheetIdOrUrl: "",
      sheetName: "Transactions",
      enabled: false,
    };
  }

  try {
    const parsed = JSON.parse(saved);
    return {
      spreadsheetIdOrUrl: parsed.spreadsheetIdOrUrl ?? "",
      sheetName: parsed.sheetName ?? "Transactions",
      enabled: Boolean(parsed.enabled),
    };
  } catch {
    return {
      spreadsheetIdOrUrl: "",
      sheetName: "Transactions",
      enabled: false,
    };
  }
}

function saveTransactions() {
  window.localStorage.setItem(storageKeys.transactions, JSON.stringify(state.transactions));
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("\"", "&quot;")
    .replaceAll("'", "&#39;");
}
