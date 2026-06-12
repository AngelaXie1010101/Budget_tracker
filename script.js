const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const monthName = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });

const today = new Date();

function toDateInputValue(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateInput(value) {
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const defaultState = {
  bills: [
    {
      id: "rent",
      title: "Rent",
      note: "The biggest monthly bill. Set this aside first.",
      due: toDateInputValue(new Date(today.getFullYear(), today.getMonth(), 3)),
      amount: 1425,
      icon: "◌",
      done: true,
    },
    {
      id: "internet",
      title: "Internet",
      note: "Home connection and work fallback.",
      due: toDateInputValue(new Date(today.getFullYear(), today.getMonth(), 11)),
      amount: 74,
      icon: "▣",
      done: false,
    },
    {
      id: "electric",
      title: "Electric bill",
      note: "Track usage before the last reminder lands.",
      due: toDateInputValue(new Date(today.getFullYear(), today.getMonth(), 18)),
      amount: 96,
      icon: "◔",
      done: false,
    },
    {
      id: "insurance",
      title: "Car insurance",
      note: "Recurring payment that is easy to forget.",
      due: toDateInputValue(new Date(today.getFullYear(), today.getMonth(), 27)),
      amount: 188,
      icon: "◫",
      done: true,
    },
  ],
  subscriptions: [
    {
      id: "streaming",
      title: "Streaming bundle",
      note: "Entertainment charge that renews automatically.",
      next: toDateInputValue(new Date(today.getFullYear(), today.getMonth(), 14)),
      amount: 18.99,
      cadence: "Monthly",
    },
    {
      id: "cloud",
      title: "Cloud storage",
      note: "Photos and file backup for the phone and laptop.",
      next: toDateInputValue(new Date(today.getFullYear(), today.getMonth(), 22)),
      amount: 9.99,
      cadence: "Monthly",
    },
    {
      id: "gym",
      title: "Gym membership",
      note: "Easy to overlook unless it is clearly listed.",
      next: toDateInputValue(new Date(today.getFullYear(), today.getMonth(), 29)),
      amount: 34,
      cadence: "Monthly",
    },
  ],
  savings: {
    target: 1800,
    saved: 640,
    months: 5,
  },
};

const state = loadState();

const elements = {
  monthLabel: document.getElementById("monthLabel"),
  summaryGrid: document.getElementById("summaryGrid"),
  spendDial: document.getElementById("spendDial"),
  handledAmount: document.getElementById("handledAmount"),
  handledMeta: document.getElementById("handledMeta"),
  nextDueLabel: document.getElementById("nextDueLabel"),
  nextDueMeta: document.getElementById("nextDueMeta"),
  billList: document.getElementById("billList"),
  subscriptionList: document.getElementById("subscriptionList"),
  savingsRing: document.getElementById("savingsRing"),
  savingsAmount: document.getElementById("savingsAmount"),
  savingsPercent: document.getElementById("savingsPercent"),
  targetLabel: document.getElementById("targetLabel"),
  monthlyLabel: document.getElementById("monthlyLabel"),
  targetInput: document.getElementById("targetInput"),
  savedInput: document.getElementById("savedInput"),
  monthsInput: document.getElementById("monthsInput"),
  goalForm: document.getElementById("goalForm"),
};

function loadState() {
  const saved = window.localStorage.getItem("ledgerlight-state");
  if (!saved) {
    return structuredClone(defaultState);
  }

  try {
    const parsed = JSON.parse(saved);
    return {
      bills: defaultState.bills.map((bill) => {
        const match = parsed.bills?.find((item) => item.id === bill.id);
        return {
          ...bill,
          done: match?.done ?? bill.done,
          title: match?.title ?? bill.title,
          note: match?.note ?? bill.note,
          amount: Number(match?.amount ?? bill.amount),
          due: match?.due ?? bill.due,
          icon: match?.icon ?? bill.icon,
        };
      }),
      subscriptions: defaultState.subscriptions.map((subscription) => {
        const match = parsed.subscriptions?.find((item) => item.id === subscription.id);
        return {
          ...subscription,
          title: match?.title ?? subscription.title,
          note: match?.note ?? subscription.note,
          amount: Number(match?.amount ?? subscription.amount),
          next: match?.next ?? subscription.next,
          cadence: match?.cadence ?? subscription.cadence,
        };
      }),
      savings: {
        target: Number(parsed.savings?.target ?? defaultState.savings.target),
        saved: Number(parsed.savings?.saved ?? defaultState.savings.saved),
        months: Number(parsed.savings?.months ?? defaultState.savings.months),
      },
    };
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  const payload = {
    bills: state.bills.map((bill) => ({ ...bill })),
    subscriptions: state.subscriptions.map((subscription) => ({ ...subscription })),
    savings: state.savings,
  };
  window.localStorage.setItem("ledgerlight-state", JSON.stringify(payload));
}

function formatMoney(value) {
  return currency.format(Number(value || 0));
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function billDueDate(bill) {
  return parseDateInput(bill.due);
}

function subscriptionDate(subscription) {
  return parseDateInput(subscription.next);
}

function updateBillField(id, field, value) {
  const bill = state.bills.find((entry) => entry.id === id);
  if (!bill) return;

  if (field === "title") {
    bill.title = value;
  } else if (field === "note") {
    bill.note = value;
  } else if (field === "amount") {
    bill.amount = Math.max(0, Number(value) || 0);
  } else if (field === "due") {
    bill.due = value || bill.due;
  } else if (field === "done") {
    bill.done = Boolean(value);
  } else if (field === "icon") {
    bill.icon = value || bill.icon;
  }
}

function updateSubscriptionField(id, field, value) {
  const subscription = state.subscriptions.find((entry) => entry.id === id);
  if (!subscription) return;

  if (field === "title") {
    subscription.title = value;
  } else if (field === "note") {
    subscription.note = value;
  } else if (field === "amount") {
    subscription.amount = Math.max(0, Number(value) || 0);
  } else if (field === "next") {
    subscription.next = value || subscription.next;
  } else if (field === "cadence") {
    subscription.cadence = value;
  }
}

function savingsNeeded() {
  return Math.max(state.savings.target - state.savings.saved, 0);
}

function recommendedMonthly() {
  return savingsNeeded() / Math.max(state.savings.months, 1);
}

function renderSummary() {
  const totalDue = state.bills.reduce((sum, bill) => sum + bill.amount, 0);
  const handled = state.bills.filter((bill) => bill.done).reduce((sum, bill) => sum + bill.amount, 0);
  const remaining = totalDue - handled;
  const dueCount = state.bills.filter((bill) => !bill.done).length;

  elements.monthLabel.textContent = monthName.format(today);
  elements.summaryGrid.innerHTML = [
    {
      title: "Total due",
      value: formatMoney(totalDue),
      note: `${dueCount} item${dueCount === 1 ? "" : "s"} still open`,
      tone: "gold",
    },
    {
      title: "Handled already",
      value: formatMoney(handled),
      note: "Tracked and checked off",
      tone: "sage",
    },
    {
      title: "Still to cover",
      value: formatMoney(remaining),
      note: "Money left to set aside",
      tone: "clay",
    },
  ]
    .map(
      (card) => `
        <article class="summary-card summary-card--${card.tone}">
          <span>${card.title}</span>
          <strong>${card.value}</strong>
          <p>${card.note}</p>
        </article>
      `,
    )
    .join("");

  const progress = totalDue > 0 ? Math.round((handled / totalDue) * 100) : 0;
  elements.spendDial.style.setProperty("--dial-progress", `${progress}%`);
  elements.handledAmount.textContent = formatMoney(handled);
  elements.handledMeta.textContent = `of ${formatMoney(totalDue)} tracked`;

  const nextBill = [...state.bills]
    .filter((bill) => !bill.done)
    .sort((a, b) => billDueDate(a) - billDueDate(b))[0];

  if (nextBill) {
    elements.nextDueLabel.textContent = `Next due: ${nextBill.title}`;
    elements.nextDueMeta.textContent = `${shortDate.format(billDueDate(nextBill))} · ${formatMoney(nextBill.amount)}`;
  } else {
    elements.nextDueLabel.textContent = "Next due: all handled";
    elements.nextDueMeta.textContent = "You’ve checked off every bill in the list.";
  }
}

function renderBills() {
  elements.billList.innerHTML = state.bills
    .map(
      (bill) => `
        <article
          class="bill-item ${bill.done ? "is-done" : ""}"
          data-id="${bill.id}"
        >
          <div class="item-badge" aria-hidden="true">${escapeHtml(bill.icon)}</div>
          <div class="item-copy">
            <label class="edit-field">
              <span>What is due</span>
              <input data-field="title" type="text" value="${escapeHtml(bill.title)}" />
            </label>
            <label class="edit-field">
              <span>Details</span>
              <textarea data-field="note" rows="2">${escapeHtml(bill.note)}</textarea>
            </label>
          </div>
          <div class="item-meta">
            <label class="edit-field edit-field--compact">
              <span>Amount</span>
              <input data-field="amount" type="number" min="0" step="1" value="${bill.amount}" />
            </label>
            <label class="edit-field edit-field--compact">
              <span>Due date</span>
              <input data-field="due" type="date" value="${bill.due}" />
            </label>
            <label class="check-row">
              <input data-field="done" type="checkbox" ${bill.done ? "checked" : ""} />
              <span>Handled</span>
            </label>
          </div>
        </article>
      `,
    )
    .join("");
}

function renderSubscriptions() {
  elements.subscriptionList.innerHTML = state.subscriptions
    .map(
      (subscription) => `
        <article class="subscription-item">
          <div class="item-badge" aria-hidden="true">↺</div>
          <div class="subscription-copy">
            <label class="edit-field">
              <span>Charge</span>
              <input data-field="title" type="text" value="${escapeHtml(subscription.title)}" />
            </label>
            <label class="edit-field">
              <span>Details</span>
              <textarea data-field="note" rows="2">${escapeHtml(subscription.note)}</textarea>
            </label>
          </div>
          <div class="subscription-meta">
            <label class="edit-field edit-field--compact">
              <span>Monthly charge</span>
              <input data-field="amount" type="number" min="0" step="0.01" value="${subscription.amount}" />
            </label>
            <label class="edit-field edit-field--compact">
              <span>Next charge</span>
              <input data-field="next" type="date" value="${subscription.next}" />
            </label>
            <label class="edit-field edit-field--compact">
              <span>Cadence</span>
              <select data-field="cadence">
                <option value="Monthly" ${subscription.cadence === "Monthly" ? "selected" : ""}>Monthly</option>
                <option value="Weekly" ${subscription.cadence === "Weekly" ? "selected" : ""}>Weekly</option>
                <option value="Yearly" ${subscription.cadence === "Yearly" ? "selected" : ""}>Yearly</option>
              </select>
            </label>
          </div>
        </article>
      `,
    )
    .join("");
}

function renderSavings() {
  const total = state.savings.target;
  const saved = clamp(state.savings.saved, 0, total || state.savings.saved);
  const progress = total > 0 ? clamp(Math.round((saved / total) * 100), 0, 100) : 0;

  elements.savingsRing.style.setProperty("--savings-progress", `${progress}%`);
  elements.savingsAmount.textContent = formatMoney(saved);
  elements.savingsPercent.textContent = `${progress}% complete`;
  elements.targetLabel.textContent = formatMoney(total);
  elements.monthlyLabel.textContent = formatMoney(recommendedMonthly());
  elements.targetInput.value = total;
  elements.savedInput.value = saved;
  elements.monthsInput.value = state.savings.months;
}

function syncAll() {
  renderSummary();
  renderBills();
  renderSubscriptions();
  renderSavings();
  saveState();
}

elements.goalForm.addEventListener("change", (event) => {
  const field = event.target;
  if (!(field instanceof HTMLInputElement)) return;

  const value = Number(field.value);
  if (Number.isNaN(value)) return;

  if (field.id === "targetInput") {
    state.savings.target = Math.max(0, value);
    state.savings.saved = clamp(state.savings.saved, 0, state.savings.target || state.savings.saved);
  }

  if (field.id === "savedInput") {
    state.savings.saved = Math.max(0, value);
  }

  if (field.id === "monthsInput") {
    state.savings.months = Math.max(1, value);
  }

  renderSummary();
  renderSavings();
  saveState();
});

syncAll();

function handleEditableInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const field = target.getAttribute("data-field");
  const item = target.closest("[data-id]");
  if (!field || !item) return;

  const { id } = item.dataset;
  if (!id) return;

  if (item.classList.contains("bill-item")) {
    updateBillField(id, field, target.type === "checkbox" ? target.checked : target.value);
    if (field === "done") {
      item.classList.toggle("is-done", target.checked);
    }
  } else if (item.classList.contains("subscription-item")) {
    updateSubscriptionField(id, field, target.value);
  }

  renderSummary();
  renderSavings();
  saveState();
}

elements.billList.addEventListener("input", handleEditableInput);
elements.billList.addEventListener("change", handleEditableInput);
elements.subscriptionList.addEventListener("input", handleEditableInput);
elements.subscriptionList.addEventListener("change", handleEditableInput);
