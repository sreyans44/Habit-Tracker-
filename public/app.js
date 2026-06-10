const state = {
  habits: [],
  filter: "all",
  today: new Date().toISOString().slice(0, 10),
  storageMode: location.port === "3000" ? "api" : "local",
  currentView: "dashboard"
};

const STORAGE_KEY = "habitflow-habits";

const elements = {
  navItems: document.querySelectorAll(".nav-item"),
  viewPanels: document.querySelectorAll("[data-view-panel]"),
  pageTitle: document.querySelector("#pageTitle"),
  habitList: document.querySelector("#habitList"),
  habitTable: document.querySelector("#habitTable"),
  habitForm: document.querySelector("#habitForm"),
  categoryFilter: document.querySelector("#categoryFilter"),
  todayLabel: document.querySelector("#todayLabel"),
  totalHabits: document.querySelector("#totalHabits"),
  doneToday: document.querySelector("#doneToday"),
  bestStreak: document.querySelector("#bestStreak"),
  weeklyRate: document.querySelector("#weeklyRate"),
  sidebarRate: document.querySelector("#sidebarRate"),
  weekStrip: document.querySelector("#weekStrip"),
  analyticsChart: document.querySelector("#analyticsChart"),
  categoryBreakdown: document.querySelector("#categoryBreakdown"),
  storageStatus: document.querySelector("#storageStatus"),
  resetLocalData: document.querySelector("#resetLocalData"),
  template: document.querySelector("#habitTemplate")
};

const viewTitles = {
  dashboard: "Habit Tracker",
  habits: "Habits",
  analytics: "Analytics",
  settings: "Settings"
};

function formatDate(date) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(date);
}

function createId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function getDateOffset(daysBack) {
  const date = new Date();
  date.setDate(date.getDate() - daysBack);
  return date.toISOString().slice(0, 10);
}

function getLastSevenDays() {
  return Array.from({ length: 7 }, (_, index) => getDateOffset(6 - index));
}

function calculateStreak(habit) {
  let streak = 0;

  for (let offset = 0; offset < 365; offset += 1) {
    const date = getDateOffset(offset);
    if (!habit.completions[date]) {
      break;
    }
    streak += 1;
  }

  return streak;
}

function calculateWeeklyRate() {
  const days = getLastSevenDays();
  const totalSlots = state.habits.length * days.length;

  if (!totalSlots) {
    return 0;
  }

  const completedSlots = state.habits.reduce((total, habit) => {
    return total + days.filter(date => habit.completions[date]).length;
  }, 0);

  return Math.round((completedSlots / totalSlots) * 100);
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Something went wrong." }));
    throw new Error(error.message);
  }

  return response.json();
}

function createStarterHabits() {
  return [
    {
      id: createId(),
      name: "Morning study",
      category: "College",
      color: "#1a73e8",
      target: "45 min",
      createdAt: state.today,
      completions: { [state.today]: true }
    },
    {
      id: createId(),
      name: "Drink water",
      category: "Health",
      color: "#0f9d58",
      target: "8 glasses",
      createdAt: state.today,
      completions: {}
    },
    {
      id: createId(),
      name: "Read notes",
      category: "Learning",
      color: "#fbbc04",
      target: "20 min",
      createdAt: state.today,
      completions: {}
    }
  ];
}

function loadLocalHabits() {
  const savedHabits = localStorage.getItem(STORAGE_KEY);
  if (savedHabits) {
    return JSON.parse(savedHabits);
  }

  const starterHabits = createStarterHabits();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(starterHabits));
  return starterHabits;
}

function saveLocalHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.habits));
}

async function loadHabits() {
  if (state.storageMode === "api") {
    try {
      state.habits = await apiRequest("/api/habits");
    } catch (error) {
      state.storageMode = "local";
      state.habits = loadLocalHabits();
    }
  } else {
    state.habits = loadLocalHabits();
  }

  render();
}

async function addHabit(habitData) {
  const name = habitData.name.trim();
  if (!name) {
    return;
  }

  if (state.storageMode === "api") {
    const habit = await apiRequest("/api/habits", {
      method: "POST",
      body: JSON.stringify(habitData)
    });
    state.habits.push(habit);
    return;
  }

  state.habits.push({
    id: createId(),
    name,
    category: habitData.category.trim() || "Personal",
    target: habitData.target.trim(),
    color: habitData.color,
    createdAt: state.today,
    completions: {}
  });
  saveLocalHabits();
}

async function toggleHabit(habitId) {
  const habit = state.habits.find(item => item.id === habitId);
  if (!habit) {
    return;
  }

  habit.completions[state.today] = !habit.completions[state.today];
  if (!habit.completions[state.today]) {
    delete habit.completions[state.today];
  }

  render();

  if (state.storageMode === "api") {
    try {
      await apiRequest(`/api/habits/${habitId}/toggle`, {
        method: "PUT",
        body: JSON.stringify({ date: state.today })
      });
    } catch (error) {
      habit.completions[state.today] = !habit.completions[state.today];
      if (!habit.completions[state.today]) {
        delete habit.completions[state.today];
      }
      render();
      alert("Could not update the backend. Please try again.");
    }
  } else {
    saveLocalHabits();
  }
}

async function deleteHabit(habitId) {
  const previousHabits = [...state.habits];
  state.habits = state.habits.filter(habit => habit.id !== habitId);
  render();

  if (state.storageMode === "api") {
    try {
      await apiRequest(`/api/habits/${habitId}`, { method: "DELETE" });
    } catch (error) {
      state.habits = previousHabits;
      render();
      alert("Could not delete the habit. Please try again.");
    }
  } else {
    saveLocalHabits();
  }
}

function getVisibleHabits() {
  if (state.filter === "all") {
    return state.habits;
  }

  return state.habits.filter(habit => habit.category === state.filter);
}

function renderCategories() {
  const categories = [...new Set(state.habits.map(habit => habit.category).filter(Boolean))].sort();
  elements.categoryFilter.innerHTML = '<option value="all">All categories</option>';

  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    elements.categoryFilter.append(option);
  });

  elements.categoryFilter.value = state.filter;
}

function renderStats() {
  const doneToday = state.habits.filter(habit => habit.completions[state.today]).length;
  const bestStreak = state.habits.reduce((best, habit) => Math.max(best, calculateStreak(habit)), 0);
  const weeklyRate = calculateWeeklyRate();

  elements.totalHabits.textContent = state.habits.length;
  elements.doneToday.textContent = doneToday;
  elements.bestStreak.textContent = bestStreak;
  elements.weeklyRate.textContent = `${weeklyRate}%`;
  elements.sidebarRate.textContent = `${weeklyRate}%`;
}

function createHabitNode(habit) {
  const node = elements.template.content.firstElementChild.cloneNode(true);
  const isDone = Boolean(habit.completions[state.today]);
  const checkButton = node.querySelector(".check-button");
  const deleteButton = node.querySelector(".delete-button");
  const title = node.querySelector(".habit-info strong");
  const subtitle = node.querySelector(".habit-info span");
  const streak = node.querySelector(".streak-badge");

  node.classList.toggle("done", isDone);
  node.style.borderLeft = `5px solid ${habit.color}`;
  checkButton.style.color = isDone ? "#ffffff" : habit.color;
  title.textContent = habit.name;
  subtitle.textContent = `${habit.category}${habit.target ? ` - ${habit.target}` : ""}`;
  streak.textContent = `${calculateStreak(habit)} day streak`;

  checkButton.addEventListener("click", () => {
    toggleHabit(habit.id);
  });

  deleteButton.addEventListener("click", () => {
    const confirmed = confirm(`Delete "${habit.name}"?`);
    if (confirmed) {
      deleteHabit(habit.id);
    }
  });

  return node;
}

function renderHabits() {
  const visibleHabits = getVisibleHabits();
  elements.habitList.innerHTML = "";

  if (!visibleHabits.length) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    emptyState.textContent = "No habits found. Add a new one to start tracking your day.";
    elements.habitList.append(emptyState);
    return;
  }

  visibleHabits.forEach(habit => {
    elements.habitList.append(createHabitNode(habit));
  });
}

function renderHabitTable() {
  elements.habitTable.innerHTML = "";

  if (!state.habits.length) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    emptyState.textContent = "No habits available yet.";
    elements.habitTable.append(emptyState);
    return;
  }

  state.habits.forEach(habit => {
    const row = document.createElement("div");
    const info = document.createElement("div");
    const title = document.createElement("strong");
    const subtitle = document.createElement("span");
    const status = document.createElement("span");

    row.className = "table-row";
    title.textContent = habit.name;
    subtitle.textContent = `${habit.category}${habit.target ? ` - ${habit.target}` : ""}`;
    status.className = "status-pill";
    status.textContent = habit.completions[state.today] ? "Done today" : "Pending";
    info.append(title, subtitle);
    row.append(info, status);
    elements.habitTable.append(row);
  });
}

function renderWeekStrip() {
  const days = getLastSevenDays();
  elements.weekStrip.innerHTML = "";

  days.forEach(date => {
    const day = new Date(`${date}T00:00:00`);
    const completed = state.habits.filter(habit => habit.completions[date]).length;
    const cell = document.createElement("div");
    cell.className = "day-cell";
    cell.classList.toggle("complete", completed > 0 && completed === state.habits.length);
    cell.innerHTML = `
      <div>
        <strong>${day.toLocaleDateString("en-IN", { weekday: "short" })}</strong>
        <span>${completed}/${state.habits.length}</span>
      </div>
    `;
    elements.weekStrip.append(cell);
  });
}

function renderAnalytics() {
  const days = getLastSevenDays();
  elements.analyticsChart.innerHTML = "";

  days.forEach(date => {
    const day = new Date(`${date}T00:00:00`);
    const completed = state.habits.filter(habit => habit.completions[date]).length;
    const percent = state.habits.length ? Math.round((completed / state.habits.length) * 100) : 0;
    const bar = document.createElement("div");
    bar.className = "bar-item";
    bar.innerHTML = `
      <span class="status-pill">${percent}%</span>
      <div class="bar-track"><div class="bar-fill" style="height: ${percent}%"></div></div>
      <span class="bar-label">${day.toLocaleDateString("en-IN", { weekday: "short" })}</span>
    `;
    elements.analyticsChart.append(bar);
  });

  const categoryCounts = state.habits.reduce((counts, habit) => {
    counts[habit.category] = (counts[habit.category] || 0) + 1;
    return counts;
  }, {});

  elements.categoryBreakdown.innerHTML = "";
  Object.entries(categoryCounts).forEach(([category, count]) => {
    const row = document.createElement("div");
    const title = document.createElement("strong");
    const total = document.createElement("span");

    row.className = "category-row";
    title.textContent = category;
    total.textContent = `${count} habit${count === 1 ? "" : "s"}`;
    row.append(title, total);
    elements.categoryBreakdown.append(row);
  });

  if (!Object.keys(categoryCounts).length) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    emptyState.textContent = "Add habits to see category analytics.";
    elements.categoryBreakdown.append(emptyState);
  }
}

function renderSettings() {
  elements.storageStatus.textContent = state.storageMode === "api"
    ? "Node.js backend with JSON file"
    : "VS Code Live Server using browser localStorage";
}

function setView(view) {
  state.currentView = view;
  elements.pageTitle.textContent = viewTitles[view];

  elements.navItems.forEach(item => {
    item.classList.toggle("active", item.dataset.view === view);
  });

  elements.viewPanels.forEach(panel => {
    panel.classList.toggle("active", panel.dataset.viewPanel === view);
  });
}

function render() {
  elements.todayLabel.textContent = formatDate(new Date());
  renderCategories();
  renderStats();
  renderHabits();
  renderHabitTable();
  renderWeekStrip();
  renderAnalytics();
  renderSettings();
}

elements.navItems.forEach(item => {
  item.addEventListener("click", () => {
    setView(item.dataset.view);
  });
});

elements.habitForm.addEventListener("submit", async event => {
  event.preventDefault();
  const formData = new FormData(elements.habitForm);

  await addHabit({
    name: formData.get("name"),
    category: formData.get("category") || "Personal",
    target: formData.get("target") || "",
    color: formData.get("color")
  });

  elements.habitForm.reset();
  document.querySelector("#habitColor").value = "#1a73e8";
  render();
});

elements.categoryFilter.addEventListener("change", event => {
  state.filter = event.target.value;
  renderHabits();
});

elements.resetLocalData.addEventListener("click", () => {
  const confirmed = confirm("Reset browser habit data?");
  if (!confirmed) {
    return;
  }

  localStorage.removeItem(STORAGE_KEY);
  state.habits = loadLocalHabits();
  render();
});

loadHabits();
