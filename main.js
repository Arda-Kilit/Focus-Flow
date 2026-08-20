const STORAGE_KEYS = {
    token: "ff_token",
    prefs: "ff_prefs",
};

const ROUTES = ["landing", "dashboard", "tasks", "notes", "chat", "ai", "settings"];
const PROTECTED_ROUTES = new Set(["dashboard", "tasks", "notes", "chat", "ai", "settings"]);
const THEME_ORDER = ["light", "dark", "system"];

const DEFAULT_PREFS = {
    emailNotify: true,
    focusTips: true,
    weeklyDigest: true,
    chatSound: true,
    reduceMotion: false,
    theme: "light",
    gradient: "lagoon",
};

const DEFAULT_PROFILE = {
    displayName: "",
    occupation: "",
    bio: "",
    interests: "",
    goalsShort: "",
    goalsLong: "",
    motivation: "",
    location: "",
    avatar: "",
    dashWidget: "tasks",
    onboardingDone: false,
};

class FocusFlowApp {
    constructor() {
        this.state = {
            route: "landing",
            authTab: "login",
            authenticated: false,
            token: localStorage.getItem(STORAGE_KEYS.token) || "",
            user: null,
            profile: { ...DEFAULT_PROFILE },
            prefs: this.loadPrefs(),
            tasks: [],
            notes: [],
            taskFilter: "all",
            noteSearch: "",
            chatMessages: [],
            chatUsers: [],
            chatRoom: "general",
            aiMessages: [],
            timer: {
                running: false,
                intervalId: null,
                duration: 25 * 60,
                remaining: 25 * 60,
            },
        };

        this.els = {};
        this.revealObserver = null;
        this.chatInterval = null;
        this.systemThemeQuery = window.matchMedia("(prefers-color-scheme: dark)");

        this.init();
    }

    async init() {
        this.cacheElements();
        this.bindEvents();
        this.setupReveal();
        this.renderDate();
        this.applyPrefs();
        await this.restoreSession();
        this.renderAll();
    }

    cacheElements() {
        this.els.root = document.documentElement;
        this.els.brandLink = document.getElementById("brandLink");
        this.els.navButtons = [...document.querySelectorAll(".nav-btn[data-route]")];
        this.els.panels = [...document.querySelectorAll("[data-panel]")];

        this.els.landingSection = document.getElementById("landingSection");
        this.els.featureSection = document.getElementById("featureSection");
        this.els.authPortal = document.getElementById("authPortal");
        this.els.workspaceSection = document.getElementById("workspaceSection");

        this.els.themeToggleBtn = document.getElementById("themeToggleBtn");
        this.els.authSwitchBtn = document.getElementById("authSwitchBtn");
        this.els.ctaStartBtn = document.getElementById("ctaStartBtn");
        this.els.openLoginBtn = document.getElementById("openLoginBtn");
        this.els.openRegisterBtn = document.getElementById("openRegisterBtn");

        this.els.authTitle = document.getElementById("authTitle");
        this.els.authTabs = [...document.querySelectorAll(".tab-btn[data-auth-tab]")];
        this.els.loginForm = document.getElementById("loginForm");
        this.els.registerForm = document.getElementById("registerForm");

        this.els.heroTaskCount = document.getElementById("heroTaskCount");
        this.els.heroCompletionRate = document.getElementById("heroCompletionRate");
        this.els.heroDate = document.getElementById("heroDate");
        this.els.landingPreviewList = document.getElementById("landingPreviewList");
        this.els.landingProgress = document.getElementById("landingProgress");
        this.els.landingProgressText = document.getElementById("landingProgressText");

        this.els.sidebarAvatar = document.getElementById("sidebarAvatar");
        this.els.sidebarName = document.getElementById("sidebarName");
        this.els.sidebarEmail = document.getElementById("sidebarEmail");

        this.els.statOpenTasks = document.getElementById("statOpenTasks");
        this.els.statDoneTasks = document.getElementById("statDoneTasks");
        this.els.statNotes = document.getElementById("statNotes");
        this.els.statChatMessages = document.getElementById("statChatMessages");

        this.els.kpiCompletion = document.getElementById("kpiCompletion");
        this.els.kpiHighPriority = document.getElementById("kpiHighPriority");
        this.els.kpiStreak = document.getElementById("kpiStreak");
        this.els.kpiActiveUsers = document.getElementById("kpiActiveUsers");

        this.els.upcomingTaskList = document.getElementById("upcomingTaskList");
        this.els.latestNoteList = document.getElementById("latestNoteList");
        this.els.refreshAllBtn = document.getElementById("refreshAllBtn");
        this.els.dashAddTaskBtn = document.getElementById("dashAddTaskBtn");
        this.els.dashAddNoteBtn = document.getElementById("dashAddNoteBtn");

        this.els.newTaskBtn = document.getElementById("newTaskBtn");
        this.els.newNoteBtn = document.getElementById("newNoteBtn");
        this.els.quickTaskBtn = document.getElementById("quickTaskBtn");
        this.els.quickNoteBtn = document.getElementById("quickNoteBtn");
        this.els.goChatBtn = document.getElementById("goChatBtn");

        this.els.taskFilterButtons = [...document.querySelectorAll(".chip[data-task-filter]")];
        this.els.taskList = document.getElementById("taskList");
        this.els.noteSearchInput = document.getElementById("noteSearchInput");
        this.els.noteGrid = document.getElementById("noteGrid");

        this.els.chatUsersList = document.getElementById("chatUsersList");
        this.els.chatLog = document.getElementById("chatLog");
        this.els.chatForm = document.getElementById("chatForm");
        this.els.chatInput = document.getElementById("chatInput");
        this.els.refreshChatBtn = document.getElementById("refreshChatBtn");

        this.els.aiLog = document.getElementById("aiLog");
        this.els.aiForm = document.getElementById("aiForm");
        this.els.aiInput = document.getElementById("aiInput");
        this.els.clearAiBtn = document.getElementById("clearAiBtn");
        this.els.aiQuickPrompts = [...document.querySelectorAll("[data-ai-prompt]")];

        this.els.profileForm = document.getElementById("profileForm");
        this.els.themeSelect = document.getElementById("themeSelect");
        this.els.paletteButtons = [...document.querySelectorAll(".palette[data-palette]")];

        this.els.focusTipsToggle = document.getElementById("focusTipsToggle");
        this.els.emailNotifyToggle = document.getElementById("emailNotifyToggle");
        this.els.weeklyDigestToggle = document.getElementById("weeklyDigestToggle");
        this.els.chatSoundToggle = document.getElementById("chatSoundToggle");
        this.els.reduceMotionToggle = document.getElementById("reduceMotionToggle");
        this.els.logoutBtn = document.getElementById("logoutBtn");

        this.els.timerText = document.getElementById("timerText");
        this.els.timerStartBtn = document.getElementById("timerStartBtn");
        this.els.timerResetBtn = document.getElementById("timerResetBtn");

        this.els.taskForm = document.getElementById("taskForm");
        this.els.noteForm = document.getElementById("noteForm");
        this.els.toastStack = document.getElementById("toastStack");
    }

    bindEvents() {
        this.els.brandLink?.addEventListener("click", (event) => {
            event.preventDefault();
            this.goTo("landing");
        });

        this.els.navButtons.forEach((button) => {
            button.addEventListener("click", () => this.goTo(button.dataset.route || "landing"));
        });

        this.els.ctaStartBtn?.addEventListener("click", () => {
            if (this.state.authenticated) {
                this.goTo("dashboard");
            } else {
                this.openAuthPortal("register");
            }
        });

        this.els.authSwitchBtn?.addEventListener("click", () => {
            if (this.state.authenticated) this.goTo("settings");
            else this.openAuthPortal("login");
        });

        this.els.openLoginBtn?.addEventListener("click", () => this.openAuthPortal("login"));
        this.els.openRegisterBtn?.addEventListener("click", () => this.openAuthPortal("register"));
        this.els.themeToggleBtn?.addEventListener("click", () => this.cycleTheme());

        this.els.authTabs.forEach((button) => {
            button.addEventListener("click", () => this.setAuthTab(button.dataset.authTab || "login"));
        });

        this.els.loginForm?.addEventListener("submit", (event) => {
            event.preventDefault();
            this.handleLogin(new FormData(event.currentTarget));
        });

        this.els.registerForm?.addEventListener("submit", (event) => {
            event.preventDefault();
            this.handleRegister(new FormData(event.currentTarget));
        });

        this.els.refreshAllBtn?.addEventListener("click", () => this.refreshAllData());

        this.els.newTaskBtn?.addEventListener("click", () => this.openTaskModal());
        this.els.quickTaskBtn?.addEventListener("click", () => this.openTaskModal());
        this.els.dashAddTaskBtn?.addEventListener("click", () => this.openTaskModal());

        this.els.newNoteBtn?.addEventListener("click", () => this.openNoteModal());
        this.els.quickNoteBtn?.addEventListener("click", () => this.openNoteModal());
        this.els.dashAddNoteBtn?.addEventListener("click", () => this.openNoteModal());
        this.els.goChatBtn?.addEventListener("click", () => this.goTo("chat"));

        this.els.taskForm?.addEventListener("submit", (event) => {
            event.preventDefault();
            this.upsertTask(new FormData(event.currentTarget));
        });

        this.els.noteForm?.addEventListener("submit", (event) => {
            event.preventDefault();
            this.upsertNote(new FormData(event.currentTarget));
        });

        document.querySelectorAll("[data-close-modal]").forEach((el) => {
            el.addEventListener("click", () => this.closeModal(el.dataset.closeModal || ""));
        });

        this.els.taskFilterButtons.forEach((button) => {
            button.addEventListener("click", () => this.setTaskFilter(button.dataset.taskFilter || "all"));
        });

        this.els.taskList?.addEventListener("click", (event) => this.handleTaskListClick(event));
        this.els.taskList?.addEventListener("change", (event) => this.handleTaskListChange(event));

        this.els.noteSearchInput?.addEventListener("input", (event) => {
            this.state.noteSearch = String(event.target.value || "").trim().toLowerCase();
            this.renderNotes();
        });

        this.els.noteGrid?.addEventListener("click", (event) => this.handleNoteGridClick(event));

        this.els.chatForm?.addEventListener("submit", (event) => {
            event.preventDefault();
            this.sendChatMessage(new FormData(event.currentTarget));
        });

        this.els.refreshChatBtn?.addEventListener("click", async () => {
            await Promise.all([this.fetchChatMessages(), this.fetchChatUsers()]);
            this.toast("Sohbet güncellendi.", "success", "Sohbet");
        });

        this.els.aiForm?.addEventListener("submit", (event) => {
            event.preventDefault();
            this.sendAiMessage(String(this.els.aiInput.value || ""));
        });

        this.els.aiQuickPrompts.forEach((button) => {
            button.addEventListener("click", () => this.sendAiMessage(button.dataset.aiPrompt || ""));
        });

        this.els.clearAiBtn?.addEventListener("click", () => {
            this.state.aiMessages = [];
            this.renderAI();
        });

        this.els.profileForm?.addEventListener("submit", (event) => {
            event.preventDefault();
            this.saveProfile(new FormData(event.currentTarget));
        });

        this.els.themeSelect?.addEventListener("change", () => this.updatePrefsAndSync());
        this.els.paletteButtons.forEach((button) => {
            button.addEventListener("click", () => {
                this.state.prefs.gradient = button.dataset.palette || "lagoon";
                this.applyPrefs();
                this.updatePrefsAndSync();
            });
        });

        this.els.focusTipsToggle?.addEventListener("change", () => this.updatePrefsAndSync());
        this.els.emailNotifyToggle?.addEventListener("change", () => this.updatePrefsAndSync());
        this.els.weeklyDigestToggle?.addEventListener("change", () => this.updatePrefsAndSync());
        this.els.chatSoundToggle?.addEventListener("change", () => this.updatePrefsAndSync());
        this.els.reduceMotionToggle?.addEventListener("change", () => this.updatePrefsAndSync());

        this.els.logoutBtn?.addEventListener("click", () => this.logout());
        this.els.timerStartBtn?.addEventListener("click", () => this.toggleTimer());
        this.els.timerResetBtn?.addEventListener("click", () => this.resetTimer());

        this.systemThemeQuery.addEventListener("change", () => {
            if (this.state.prefs.theme === "system") this.applyPrefs();
        });

        window.addEventListener("keydown", (event) => {
            if (event.key === "Escape") {
                this.closeModal("taskModal");
                this.closeModal("noteModal");
            }
        });
    }

    setupReveal() {
        const revealItems = document.querySelectorAll(".reveal");
        if (!("IntersectionObserver" in window)) {
            revealItems.forEach((item) => item.classList.add("is-visible"));
            return;
        }

        this.revealObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        this.revealObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.08 }
        );

        revealItems.forEach((item) => this.revealObserver.observe(item));
    }

    renderDate() {
        const text = new Intl.DateTimeFormat("tr-TR", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        }).format(new Date());
        if (this.els.heroDate) this.els.heroDate.textContent = text;
    }

    loadPrefs() {
        try {
            const raw = localStorage.getItem(STORAGE_KEYS.prefs);
            if (!raw) return { ...DEFAULT_PREFS };
            return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
        } catch {
            return { ...DEFAULT_PREFS };
        }
    }

    persistPrefs() {
        localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify(this.state.prefs));
    }

    normalizePrefs(incoming) {
        const theme = ["light", "dark", "system"].includes(incoming?.theme) ? incoming.theme : "light";
        const gradient = ["lagoon", "ember", "mint", "storm", "sunset"].includes(incoming?.gradient)
            ? incoming.gradient
            : "lagoon";
        return { ...DEFAULT_PREFS, ...incoming, theme, gradient };
    }

    resolveTheme() {
        if (this.state.prefs.theme === "system") {
            return this.systemThemeQuery.matches ? "dark" : "light";
        }
        return this.state.prefs.theme === "dark" ? "dark" : "light";
    }

    applyPrefs() {
        const theme = this.resolveTheme();
        this.els.root.dataset.theme = theme;
        this.els.root.dataset.palette = this.state.prefs.gradient;
        this.els.root.classList.toggle("reduce-motion", Boolean(this.state.prefs.reduceMotion));

        if (this.els.themeSelect) this.els.themeSelect.value = this.state.prefs.theme;
        this.els.paletteButtons.forEach((button) => {
            button.classList.toggle("is-active", button.dataset.palette === this.state.prefs.gradient);
        });

        if (this.els.focusTipsToggle) this.els.focusTipsToggle.checked = Boolean(this.state.prefs.focusTips);
        if (this.els.emailNotifyToggle) this.els.emailNotifyToggle.checked = Boolean(this.state.prefs.emailNotify);
        if (this.els.weeklyDigestToggle) this.els.weeklyDigestToggle.checked = Boolean(this.state.prefs.weeklyDigest);
        if (this.els.chatSoundToggle) this.els.chatSoundToggle.checked = Boolean(this.state.prefs.chatSound);
        if (this.els.reduceMotionToggle) this.els.reduceMotionToggle.checked = Boolean(this.state.prefs.reduceMotion);
    }

    cycleTheme() {
        const current = this.state.prefs.theme;
        const index = THEME_ORDER.indexOf(current);
        this.state.prefs.theme = THEME_ORDER[(index + 1) % THEME_ORDER.length];
        this.applyPrefs();
        this.updatePrefsAndSync();
    }

    async updatePrefsAndSync() {
        this.state.prefs.theme = this.els.themeSelect?.value || this.state.prefs.theme;
        this.state.prefs.focusTips = Boolean(this.els.focusTipsToggle?.checked);
        this.state.prefs.emailNotify = Boolean(this.els.emailNotifyToggle?.checked);
        this.state.prefs.weeklyDigest = Boolean(this.els.weeklyDigestToggle?.checked);
        this.state.prefs.chatSound = Boolean(this.els.chatSoundToggle?.checked);
        this.state.prefs.reduceMotion = Boolean(this.els.reduceMotionToggle?.checked);

        this.persistPrefs();
        this.applyPrefs();

        if (!this.state.authenticated) return;
        try {
            const data = await this.api("/prefs", {
                method: "PATCH",
                body: {
                    theme: this.state.prefs.theme,
                    gradient: this.state.prefs.gradient,
                    focusTips: this.state.prefs.focusTips,
                    emailNotify: this.state.prefs.emailNotify,
                    weeklyDigest: this.state.prefs.weeklyDigest,
                    chatSound: this.state.prefs.chatSound,
                    reduceMotion: this.state.prefs.reduceMotion,
                },
            });
            if (data?.prefs) {
                this.state.prefs = this.normalizePrefs(data.prefs);
                this.persistPrefs();
                this.applyPrefs();
            }
        } catch (error) {
            this.toast(error.message, "error", "Ayarlar");
        }
    }

    async restoreSession() {
        if (!this.state.token) {
            this.goTo("landing");
            return;
        }
        try {
            const me = await this.api("/auth/me");
            this.state.authenticated = true;
            this.state.user = me.user;
            this.state.profile = { ...DEFAULT_PROFILE, ...(me.profile || {}) };
            this.state.prefs = this.normalizePrefs(me.prefs || this.state.prefs);
            this.persistPrefs();
            this.applyPrefs();
            this.fillProfileForm();
            await this.refreshAllData({ silent: true });
            this.goTo("dashboard");
        } catch {
            this.clearSession();
            this.goTo("landing");
        }
    }

    clearSession() {
        this.state.token = "";
        this.state.authenticated = false;
        this.state.user = null;
        this.state.profile = { ...DEFAULT_PROFILE };
        this.state.tasks = [];
        this.state.notes = [];
        this.state.chatMessages = [];
        this.state.chatUsers = [];
        this.state.aiMessages = [];
        localStorage.removeItem(STORAGE_KEYS.token);
        this.stopChatPolling();
    }

    async api(path, options = {}) {
        const method = options.method || "GET";
        const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
        if (this.state.token && options.auth !== false) headers.Authorization = `Bearer ${this.state.token}`;

        const response = await fetch(`/api${path}`, {
            method,
            headers,
            body: options.body ? JSON.stringify(options.body) : undefined,
        });

        if (response.status === 204) return null;
        const data = (response.headers.get("content-type") || "").includes("application/json")
            ? await response.json()
            : null;
        if (!response.ok) throw new Error(data?.error || "Sunucu işlemi başarısız.");
        return data;
    }

    async handleLogin(formData) {
        const email = String(formData.get("email") || "").trim().toLowerCase();
        const password = String(formData.get("password") || "");
        if (!email || !password) {
            this.toast("E-posta ve şifre zorunlu.", "error", "Giriş");
            return;
        }
        try {
            const data = await this.api("/auth/login", {
                method: "POST",
                auth: false,
                body: { email, password },
            });
            this.state.token = data.token;
            localStorage.setItem(STORAGE_KEYS.token, data.token);
            this.state.authenticated = true;
            this.state.user = data.user;
            this.state.profile = { ...DEFAULT_PROFILE, ...(data.profile || {}) };
            this.state.prefs = this.normalizePrefs(data.prefs || this.state.prefs);
            this.persistPrefs();
            this.applyPrefs();
            this.fillProfileForm();
            await this.refreshAllData({ silent: true });
            this.goTo("dashboard");
            this.toast("Giriş başarılı.", "success", "Oturum");
        } catch (error) {
            this.toast(error.message, "error", "Giriş");
        }
    }

    async handleRegister(formData) {
        const name = String(formData.get("name") || "").trim();
        const email = String(formData.get("email") || "").trim().toLowerCase();
        const password = String(formData.get("password") || "");
        if (name.length < 2 || !email || password.length < 8) {
            this.toast("Formu doğru doldurun. Şifre en az 8 karakter olmalı.", "error", "Kayıt");
            return;
        }
        try {
            const data = await this.api("/auth/register", {
                method: "POST",
                auth: false,
                body: { name, email, password },
            });
            this.state.token = data.token;
            localStorage.setItem(STORAGE_KEYS.token, data.token);
            this.state.authenticated = true;
            this.state.user = data.user;
            this.state.profile = { ...DEFAULT_PROFILE, ...(data.profile || {}) };
            this.state.prefs = this.normalizePrefs(data.prefs || this.state.prefs);
            this.persistPrefs();
            this.applyPrefs();
            this.fillProfileForm();
            await this.refreshAllData({ silent: true });
            this.goTo("dashboard");
            this.toast("Kayıt tamamlandı.", "success", "Kayıt");
        } catch (error) {
            this.toast(error.message, "error", "Kayıt");
        }
    }

    logout() {
        this.clearSession();
        this.goTo("landing");
        this.renderAll();
        this.toast("Çıkış yapıldı.", "info", "Oturum");
    }

    setAuthTab(tab) {
        this.state.authTab = tab;
        this.els.authTabs.forEach((button) => {
            button.classList.toggle("is-active", button.dataset.authTab === tab);
        });
        this.els.loginForm?.classList.toggle("hidden", tab !== "login");
        this.els.registerForm?.classList.toggle("hidden", tab !== "register");
        if (this.els.authTitle) {
            this.els.authTitle.textContent = tab === "login" ? "FocusFlow Giriş" : "FocusFlow Kayıt";
        }
    }

    openAuthPortal(tab) {
        this.setAuthTab(tab);
        this.state.route = "landing";
        this.els.authPortal?.classList.remove("hidden");
        this.els.workspaceSection?.classList.add("hidden");
        this.els.landingSection?.classList.remove("hidden");
        this.els.featureSection?.classList.remove("hidden");
        this.updateNav("landing");
    }

    updateNav(route) {
        this.els.navButtons.forEach((button) => {
            button.classList.toggle("is-active", button.dataset.route === route);
        });
    }

    async goTo(route) {
        if (!ROUTES.includes(route)) return;
        if (PROTECTED_ROUTES.has(route) && !this.state.authenticated) {
            this.openAuthPortal("login");
            this.toast("Bu alan için giriş gerekli.", "info", "Yetki");
            return;
        }

        this.state.route = route;
        this.updateNav(route);

        const showLanding = route === "landing";
        this.els.landingSection?.classList.toggle("hidden", !showLanding);
        this.els.featureSection?.classList.toggle("hidden", !showLanding);
        this.els.workspaceSection?.classList.toggle("hidden", showLanding);
        this.els.authPortal?.classList.add("hidden");

        this.els.panels.forEach((panel) => {
            panel.classList.toggle("hidden", panel.dataset.panel !== route);
        });

        if (route === "chat") {
            await Promise.all([this.fetchChatMessages({ silent: true }), this.fetchChatUsers({ silent: true })]);
            this.scrollBottom(this.els.chatLog);
        }
        if (route === "ai") {
            this.renderAI();
            this.scrollBottom(this.els.aiLog);
        }

        this.renderAll();
    }

    async refreshAllData(options = {}) {
        if (!this.state.authenticated) return;
        const silent = Boolean(options.silent);
        try {
            const [tasksData, notesData, profileData, prefsData, chatData, usersData, aiData] = await Promise.all([
                this.api("/tasks"),
                this.api("/notes"),
                this.api("/profile"),
                this.api("/prefs").catch(() => ({ prefs: this.state.prefs })),
                this.api(`/chat/messages?room=${encodeURIComponent(this.state.chatRoom)}&limit=120`),
                this.api(`/chat/users?room=${encodeURIComponent(this.state.chatRoom)}`),
                this.api("/ai/history?limit=50").catch(() => ({ messages: [] })),
            ]);

            this.state.tasks = Array.isArray(tasksData?.tasks) ? tasksData.tasks : [];
            this.state.notes = Array.isArray(notesData?.notes) ? notesData.notes : [];
            this.state.chatMessages = Array.isArray(chatData?.messages) ? chatData.messages : [];
            this.state.chatUsers = Array.isArray(usersData?.users) ? usersData.users : [];
            this.state.aiMessages = Array.isArray(aiData?.messages) ? aiData.messages : [];

            if (profileData?.user) this.state.user = profileData.user;
            if (profileData?.profile) this.state.profile = { ...DEFAULT_PROFILE, ...profileData.profile };
            if (prefsData?.prefs) {
                this.state.prefs = this.normalizePrefs(prefsData.prefs);
                this.persistPrefs();
                this.applyPrefs();
            }

            this.fillProfileForm();
            this.renderAll();
            this.startChatPolling();
            if (!silent) this.toast("Veriler güncellendi.", "success", "Senkronizasyon");
        } catch (error) {
            if (!silent) this.toast(error.message, "error", "Yenileme");
        }
    }

    openTaskModal(task = null) {
        if (!this.state.authenticated) return this.openAuthPortal("login");
        if (task) {
            this.els.taskForm.elements.id.value = task.id;
            this.els.taskForm.elements.title.value = task.title || "";
            this.els.taskForm.elements.description.value = task.description || "";
            this.els.taskForm.elements.dueDate.value = task.dueDate || "";
            this.els.taskForm.elements.priority.value = task.priority || "medium";
            document.getElementById("taskModalTitle").textContent = "Görevi Düzenle";
        } else {
            this.els.taskForm.reset();
            this.els.taskForm.elements.id.value = "";
            document.getElementById("taskModalTitle").textContent = "Yeni Görev";
        }
        this.openModal("taskModal");
    }

    async upsertTask(formData) {
        const id = String(formData.get("id") || "");
        const payload = {
            title: String(formData.get("title") || "").trim(),
            description: String(formData.get("description") || "").trim(),
            dueDate: String(formData.get("dueDate") || ""),
            priority: String(formData.get("priority") || "medium"),
            horizon: "daily",
        };
        if (!payload.title) return this.toast("Görev başlığı zorunlu.", "error", "Görev");
        try {
            if (id) {
                const data = await this.api(`/tasks/${id}`, { method: "PATCH", body: payload });
                this.state.tasks = this.state.tasks.map((task) => (task.id === id ? data.task : task));
            } else {
                const data = await this.api("/tasks", { method: "POST", body: payload });
                this.state.tasks.unshift(data.task);
            }
            this.closeModal("taskModal");
            this.renderAll();
            this.toast("Görev kaydedildi.", "success", "Görev");
        } catch (error) {
            this.toast(error.message, "error", "Görev");
        }
    }

    async toggleTaskDone(id, done) {
        try {
            const data = await this.api(`/tasks/${id}`, { method: "PATCH", body: { done } });
            this.state.tasks = this.state.tasks.map((task) => (task.id === id ? data.task : task));
            this.renderAll();
        } catch (error) {
            this.toast(error.message, "error", "Görev");
        }
    }

    async removeTask(id) {
        try {
            await this.api(`/tasks/${id}`, { method: "DELETE" });
            this.state.tasks = this.state.tasks.filter((task) => task.id !== id);
            this.renderAll();
            this.toast("Görev silindi.", "success", "Görev");
        } catch (error) {
            this.toast(error.message, "error", "Görev");
        }
    }

    handleTaskListClick(event) {
        const editButton = event.target.closest("[data-task-edit]");
        if (editButton) {
            const task = this.state.tasks.find((item) => item.id === editButton.dataset.taskEdit);
            if (task) this.openTaskModal(task);
            return;
        }
        const deleteButton = event.target.closest("[data-task-delete]");
        if (deleteButton && window.confirm("Bu görevi silmek istiyor musun?")) {
            this.removeTask(deleteButton.dataset.taskDelete);
        }
    }

    handleTaskListChange(event) {
        const checkbox = event.target.closest("[data-task-check]");
        if (checkbox) this.toggleTaskDone(checkbox.dataset.taskCheck, checkbox.checked);
    }

    openNoteModal(note = null) {
        if (!this.state.authenticated) return this.openAuthPortal("login");
        if (note) {
            this.els.noteForm.elements.id.value = note.id;
            this.els.noteForm.elements.title.value = note.title || "";
            this.els.noteForm.elements.category.value = note.category || "";
            this.els.noteForm.elements.body.value = note.body || "";
            this.els.noteForm.elements.isPinned.checked = Boolean(note.isPinned);
            document.getElementById("noteModalTitle").textContent = "Notu Düzenle";
        } else {
            this.els.noteForm.reset();
            this.els.noteForm.elements.id.value = "";
            document.getElementById("noteModalTitle").textContent = "Yeni Not";
        }
        this.openModal("noteModal");
    }

    async upsertNote(formData) {
        const id = String(formData.get("id") || "");
        const payload = {
            title: String(formData.get("title") || "").trim(),
            category: String(formData.get("category") || "").trim() || "Genel",
            body: String(formData.get("body") || ""),
            isPinned: Boolean(formData.get("isPinned")),
        };
        if (!payload.title) return this.toast("Not başlığı zorunlu.", "error", "Not");
        try {
            if (id) {
                const data = await this.api(`/notes/${id}`, { method: "PATCH", body: payload });
                this.state.notes = this.state.notes.map((note) => (note.id === id ? data.note : note));
            } else {
                const data = await this.api("/notes", { method: "POST", body: payload });
                this.state.notes.unshift(data.note);
            }
            this.closeModal("noteModal");
            this.renderAll();
            this.toast("Not kaydedildi.", "success", "Not");
        } catch (error) {
            this.toast(error.message, "error", "Not");
        }
    }

    async removeNote(id) {
        try {
            await this.api(`/notes/${id}`, { method: "DELETE" });
            this.state.notes = this.state.notes.filter((note) => note.id !== id);
            this.renderAll();
            this.toast("Not silindi.", "success", "Not");
        } catch (error) {
            this.toast(error.message, "error", "Not");
        }
    }

    async toggleNotePin(id) {
        const note = this.state.notes.find((item) => item.id === id);
        if (!note) return;
        try {
            const data = await this.api(`/notes/${id}`, {
                method: "PATCH",
                body: { isPinned: !note.isPinned },
            });
            this.state.notes = this.state.notes.map((n) => (n.id === id ? data.note : n));
            this.renderAll();
        } catch (error) {
            this.toast(error.message, "error", "Not");
        }
    }

    handleNoteGridClick(event) {
        const editButton = event.target.closest("[data-note-edit]");
        if (editButton) {
            const note = this.state.notes.find((item) => item.id === editButton.dataset.noteEdit);
            if (note) this.openNoteModal(note);
            return;
        }
        const deleteButton = event.target.closest("[data-note-delete]");
        if (deleteButton && window.confirm("Bu notu silmek istiyor musun?")) {
            this.removeNote(deleteButton.dataset.noteDelete);
            return;
        }
        const pinButton = event.target.closest("[data-note-pin]");
        if (pinButton) this.toggleNotePin(pinButton.dataset.notePin);
    }

    async fetchChatMessages(options = {}) {
        if (!this.state.authenticated) return;
        const silent = Boolean(options.silent);
        try {
            const nearBottom = this.isNearBottom(this.els.chatLog);
            const data = await this.api(`/chat/messages?room=${encodeURIComponent(this.state.chatRoom)}&limit=120`);
            this.state.chatMessages = Array.isArray(data?.messages) ? data.messages : [];
            this.renderChat();
            if (nearBottom) this.scrollBottom(this.els.chatLog);
        } catch (error) {
            if (!silent) this.toast(error.message, "error", "Sohbet");
        }
    }

    async fetchChatUsers(options = {}) {
        if (!this.state.authenticated) return;
        const silent = Boolean(options.silent);
        try {
            const data = await this.api(`/chat/users?room=${encodeURIComponent(this.state.chatRoom)}`);
            this.state.chatUsers = Array.isArray(data?.users) ? data.users : [];
            this.renderChatUsers();
        } catch (error) {
            if (!silent) this.toast(error.message, "error", "Sohbet");
        }
    }

    startChatPolling() {
        this.stopChatPolling();
        if (!this.state.authenticated) return;
        this.chatInterval = window.setInterval(() => {
            Promise.all([this.fetchChatMessages({ silent: true }), this.fetchChatUsers({ silent: true })]);
        }, 5000);
    }

    stopChatPolling() {
        if (this.chatInterval) {
            clearInterval(this.chatInterval);
            this.chatInterval = null;
        }
    }

    async sendChatMessage(formData) {
        const content = String(formData.get("message") || "").trim();
        if (!content) return;
        try {
            const data = await this.api("/chat/messages", {
                method: "POST",
                body: { room: this.state.chatRoom, content },
            });
            if (data?.message) {
                this.state.chatMessages.push(data.message);
                this.renderChat();
                this.scrollBottom(this.els.chatLog);
                this.els.chatInput.value = "";
            }
            await this.fetchChatUsers({ silent: true });
            if (this.state.prefs.chatSound) this.playSendSound();
        } catch (error) {
            this.toast(error.message, "error", "Sohbet");
        }
    }

    async sendAiMessage(raw) {
        const message = String(raw || "").trim();
        if (!message) return;
        if (!this.state.authenticated) return this.openAuthPortal("login");
        this.els.aiInput.value = "";
        try {
            const data = await this.api("/ai/chat", { method: "POST", body: { message } });
            if (Array.isArray(data?.messages) && data.messages.length) {
                this.state.aiMessages.push(...data.messages);
            } else if (data?.reply) {
                this.state.aiMessages.push({
                    id: this.makeId(),
                    role: "assistant",
                    content: data.reply,
                    createdAt: new Date().toISOString(),
                });
            }
            this.renderAI();
            this.scrollBottom(this.els.aiLog);
        } catch (error) {
            this.toast(error.message, "error", "AI Modu");
        }
    }

    async saveProfile(formData) {
        if (!this.state.authenticated) return;
        const payload = {
            name: String(formData.get("name") || "").trim(),
            displayName: String(formData.get("displayName") || "").trim(),
            occupation: String(formData.get("occupation") || "").trim(),
            location: String(formData.get("location") || "").trim(),
            avatar: String(formData.get("avatar") || "").trim(),
            dashWidget: String(formData.get("dashWidget") || "tasks"),
            bio: String(formData.get("bio") || "").trim(),
            interests: String(formData.get("interests") || "").trim(),
            goalsShort: String(formData.get("goalsShort") || "").trim(),
            motivation: String(formData.get("motivation") || "").trim(),
            onboardingDone: true,
        };
        if (payload.name.length < 2) {
            this.toast("Ad alanı en az 2 karakter olmalı.", "error", "Profil");
            return;
        }
        try {
            const data = await this.api("/profile", { method: "PATCH", body: payload });
            if (data?.user) this.state.user = data.user;
            if (data?.profile) this.state.profile = { ...DEFAULT_PROFILE, ...data.profile };
            this.renderAll();
            this.toast("Profil güncellendi.", "success", "Profil");
        } catch (error) {
            this.toast(error.message, "error", "Profil");
        }
    }

    fillProfileForm() {
        if (!this.els.profileForm || !this.state.user) return;
        this.els.profileForm.elements.name.value = this.state.user.name || "";
        this.els.profileForm.elements.displayName.value = this.state.profile.displayName || "";
        this.els.profileForm.elements.occupation.value = this.state.profile.occupation || "";
        this.els.profileForm.elements.location.value = this.state.profile.location || "";
        this.els.profileForm.elements.avatar.value = this.state.profile.avatar || "";
        this.els.profileForm.elements.dashWidget.value = this.state.profile.dashWidget || "tasks";
        this.els.profileForm.elements.bio.value = this.state.profile.bio || "";
        this.els.profileForm.elements.interests.value = this.state.profile.interests || "";
        this.els.profileForm.elements.goalsShort.value = this.state.profile.goalsShort || "";
        this.els.profileForm.elements.motivation.value = this.state.profile.motivation || "";
    }

    toggleTimer() {
        if (this.state.timer.running) this.pauseTimer();
        else this.startTimer();
    }

    startTimer() {
        if (this.state.timer.running) return;
        this.state.timer.running = true;
        this.state.timer.intervalId = window.setInterval(() => {
            this.state.timer.remaining -= 1;
            if (this.state.timer.remaining <= 0) {
                this.state.timer.remaining = 0;
                this.pauseTimer();
                this.toast("Focus seansı tamamlandı.", "success", "Timer");
            }
            this.renderTimer();
        }, 1000);
        this.renderTimer();
    }

    pauseTimer() {
        this.state.timer.running = false;
        if (this.state.timer.intervalId) {
            clearInterval(this.state.timer.intervalId);
            this.state.timer.intervalId = null;
        }
        this.renderTimer();
    }

    resetTimer() {
        this.pauseTimer();
        this.state.timer.remaining = this.state.timer.duration;
        this.renderTimer();
    }

    renderAll() {
        this.applyPrefs();
        this.renderHeader();
        this.renderSidebar();
        this.renderHeroPreview();
        this.renderStats();
        this.renderDashboard();
        this.renderTasks();
        this.renderNotes();
        this.renderChat();
        this.renderChatUsers();
        this.renderAI();
        this.renderTimer();
    }

    renderHeader() {
        this.els.authSwitchBtn.textContent = this.state.authenticated ? "Hesabım" : "Giriş";
        this.els.ctaStartBtn.textContent = this.state.authenticated ? "Paneli Aç" : "Başla";
    }

    renderSidebar() {
        if (!this.state.user) {
            this.els.sidebarAvatar.textContent = "FF";
            this.els.sidebarName.textContent = "Misafir";
            this.els.sidebarEmail.textContent = "Lütfen giriş yapın";
            return;
        }
        this.els.sidebarAvatar.textContent = (this.state.profile.avatar || this.initials(this.displayName())).slice(0, 2);
        this.els.sidebarName.textContent = this.displayName();
        this.els.sidebarEmail.textContent = this.state.user.email || "";
    }

    renderHeroPreview() {
        const total = this.state.tasks.length;
        const done = this.state.tasks.filter((task) => task.done).length;
        const ratio = total ? Math.round((done / total) * 100) : 0;

        this.els.heroTaskCount.textContent = String(total);
        this.els.heroCompletionRate.textContent = `${ratio}%`;
        this.els.landingProgress.style.width = `${ratio}%`;
        this.els.landingProgressText.textContent = `${ratio}% tamamlandı`;

        const topTasks = this.state.tasks
            .filter((task) => !task.done)
            .sort((a, b) => this.sortByDate(a.dueDate, b.dueDate))
            .slice(0, 3);

        if (!topTasks.length) {
            this.els.landingPreviewList.innerHTML = `
        <li>Bugün için kritik görevi belirle.</li>
        <li>İlk 25 dakikalık bloğu başlat.</li>
        <li>AI modda plan özetini oluştur.</li>
      `;
            return;
        }

        this.els.landingPreviewList.innerHTML = topTasks
            .map((task) => `<li>${task.priority === "high" ? "HIGH" : "•"} ${this.escape(task.title)}</li>`)
            .join("");
    }

    renderStats() {
        const open = this.state.tasks.filter((task) => !task.done).length;
        const done = this.state.tasks.filter((task) => task.done).length;
        const total = this.state.tasks.length || 1;
        const completion = Math.round((done / total) * 100);
        const high = this.state.tasks.filter((task) => !task.done && task.priority === "high").length;
        const streak = this.calculateStreak(this.state.tasks);

        this.els.statOpenTasks.textContent = String(open);
        this.els.statDoneTasks.textContent = String(done);
        this.els.statNotes.textContent = String(this.state.notes.length);
        this.els.statChatMessages.textContent = String(this.state.chatMessages.length);

        this.els.kpiCompletion.textContent = `${completion}%`;
        this.els.kpiHighPriority.textContent = String(high);
        this.els.kpiStreak.textContent = `${streak} gün`;
        this.els.kpiActiveUsers.textContent = String(this.state.chatUsers.length);
    }

    renderDashboard() {
        const tasks = this.state.tasks
            .filter((task) => !task.done)
            .sort((a, b) => this.sortByDate(a.dueDate, b.dueDate))
            .slice(0, 5);

        this.els.upcomingTaskList.innerHTML = tasks.length
            ? tasks
                .map(
                    (task) => `
          <li>
            <strong>${this.escape(task.title)}</strong>
            <p>${task.dueDate ? this.formatDate(task.dueDate) : "Tarih yok"} · ${this.priorityLabel(task.priority)}</p>
          </li>
        `
                )
                .join("")
            : '<li class="empty-state">Henüz aktif görev yok.</li>';

        const notes = [...this.state.notes]
            .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
            .slice(0, 5);

        this.els.latestNoteList.innerHTML = notes.length
            ? notes
                .map(
                    (note) => `
          <li>
            <strong>${this.escape(note.title)}</strong>
            <p>${this.escape(note.category || "Genel")} · ${this.formatDate(note.updatedAt || note.createdAt)}</p>
          </li>
        `
                )
                .join("")
            : '<li class="empty-state">Henüz not yok.</li>';
    }

    setTaskFilter(filter) {
        this.state.taskFilter = filter;
        this.els.taskFilterButtons.forEach((button) => {
            button.classList.toggle("is-active", button.dataset.taskFilter === filter);
        });
        this.renderTasks();
    }

    getFilteredTasks() {
        const today = this.todayISO();
        return [...this.state.tasks]
            .sort((a, b) => {
                if (a.done !== b.done) return a.done ? 1 : -1;
                return this.sortByDate(a.dueDate, b.dueDate);
            })
            .filter((task) => {
                if (this.state.taskFilter === "today") return task.dueDate === today;
                if (this.state.taskFilter === "high") return !task.done && task.priority === "high";
                if (this.state.taskFilter === "done") return Boolean(task.done);
                return true;
            });
    }

    renderTasks() {
        const tasks = this.getFilteredTasks();
        if (!tasks.length) {
            this.els.taskList.innerHTML = '<li class="empty-state">Filtreye uygun görev bulunamadı.</li>';
            return;
        }
        this.els.taskList.innerHTML = tasks
            .map(
                (task) => `
        <li class="task-item">
          <input type="checkbox" data-task-check="${task.id}" ${task.done ? "checked" : ""} />
          <div class="task-main">
            <strong>${this.escape(task.title)}</strong>
            <p>${this.escape(task.description || "Açıklama eklenmedi.")}</p>
            <div class="task-meta">
              <span class="badge badge-${task.priority}">${this.priorityLabel(task.priority)}</span>
              ${task.done ? '<span class="badge badge-done">Tamamlandı</span>' : ""}
              <span class="badge">${task.dueDate ? this.formatDate(task.dueDate) : "Tarih yok"}</span>
            </div>
          </div>
          <div class="task-tools">
            <button class="tiny-btn" data-task-edit="${task.id}">Düzenle</button>
            <button class="tiny-btn" data-task-delete="${task.id}">Sil</button>
          </div>
        </li>
      `
            )
            .join("");
    }

    renderNotes() {
        const search = this.state.noteSearch;
        const notes = [...this.state.notes]
            .filter((note) => {
                if (!search) return true;
                return `${note.title} ${note.category} ${note.body}`.toLowerCase().includes(search);
            })
            .sort((a, b) => {
                if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
                return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
            });

        if (!notes.length) {
            this.els.noteGrid.innerHTML = '<article class="empty-state">Henüz not bulunamadı.</article>';
            return;
        }

        this.els.noteGrid.innerHTML = notes
            .map(
                (note) => `
        <article class="note-card">
          <h4>${this.escape(note.title)} ${note.isPinned ? "📌" : ""}</h4>
          <p>${this.escape(this.cut(note.body || "", 150))}</p>
          <div class="note-meta">
            <span>${this.escape(note.category || "Genel")}</span>
            <span>${this.formatDate(note.updatedAt || note.createdAt)}</span>
          </div>
          <div class="task-tools" style="justify-content:flex-end; margin-top:.25rem;">
            <button class="tiny-btn" data-note-pin="${note.id}">${note.isPinned ? "Sabiti Kaldır" : "Sabitle"}</button>
            <button class="tiny-btn" data-note-edit="${note.id}">Düzenle</button>
            <button class="tiny-btn" data-note-delete="${note.id}">Sil</button>
          </div>
        </article>
      `
            )
            .join("");
    }

    renderChat() {
        if (!this.state.chatMessages.length) {
            this.els.chatLog.innerHTML = '<article class="empty-state">Sohbet boş. İlk mesajı gönder.</article>';
            return;
        }
        this.els.chatLog.innerHTML = this.state.chatMessages
            .map((message) => {
                const self = message.user?.id === this.state.user?.id;
                const name = self ? "Sen" : message.user?.displayName || message.user?.name || "Kullanıcı";
                return `
          <article class="chat-bubble ${self ? "self" : "other"}">
            <small class="bubble-meta">${this.escape(name)} · ${this.formatTime(message.createdAt)}</small>
            <div>${this.escape(message.content)}</div>
          </article>
        `;
            })
            .join("");
    }

    renderChatUsers() {
        if (!this.state.chatUsers.length) {
            this.els.chatUsersList.innerHTML = '<li class="empty-state">Aktif kullanıcı yok.</li>';
            return;
        }
        this.els.chatUsersList.innerHTML = this.state.chatUsers
            .map((user) => `<li>${this.escape(user.displayName || user.name || "Kullanıcı")}</li>`)
            .join("");
    }

    renderAI() {
        if (!this.state.aiMessages.length) {
            this.els.aiLog.innerHTML = '<article class="empty-state">AI koç hazır. Bir soru ile başla.</article>';
            return;
        }
        this.els.aiLog.innerHTML = this.state.aiMessages
            .map(
                (message) => `
        <article class="ai-bubble ${message.role === "user" ? "user" : "assistant"}">
          <small class="bubble-meta">${message.role === "user" ? "Sen" : "FocusFlow AI"} · ${this.formatTime(message.createdAt)}</small>
          <div>${this.escape(message.content)}</div>
        </article>
      `
            )
            .join("");
    }

    renderTimer() {
        const minutes = Math.floor(this.state.timer.remaining / 60)
            .toString()
            .padStart(2, "0");
        const seconds = String(this.state.timer.remaining % 60).padStart(2, "0");
        this.els.timerText.textContent = `${minutes}:${seconds}`;
        this.els.timerStartBtn.textContent = this.state.timer.running ? "Duraklat" : "Başlat";
    }

    openModal(id) {
        document.getElementById(id)?.classList.remove("hidden");
    }

    closeModal(id) {
        document.getElementById(id)?.classList.add("hidden");
    }

    toast(message, type = "info", title = "Bilgi") {
        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `<strong>${this.escape(title)}</strong><span>${this.escape(message)}</span>`;
        this.els.toastStack.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transform = "translateY(6px)";
            setTimeout(() => toast.remove(), 220);
        }, 3500);
    }

    playSendSound() {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.setValueAtTime(860, audioCtx.currentTime);
            gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.1);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.1);
        } catch {
            // no-op
        }
    }

    todayISO() {
        const now = new Date();
        const offset = now.getTimezoneOffset() * 60000;
        return new Date(now.getTime() - offset).toISOString().slice(0, 10);
    }

    displayName() {
        return this.state.profile.displayName || this.state.user?.name || "FocusFlow User";
    }

    formatDate(value) {
        if (!value) return "Tarih yok";
        const date = new Date(value);
        if (!Number.isNaN(date.getTime())) {
            return new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "short", year: "numeric" }).format(date);
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
            const [year, month, day] = String(value).split("-");
            return `${day}.${month}.${year}`;
        }
        return String(value);
    }

    formatTime(value) {
        const date = new Date(value || 0);
        if (Number.isNaN(date.getTime())) return "--:--";
        return new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(date);
    }

    priorityLabel(priority) {
        if (priority === "high") return "Yüksek";
        if (priority === "low") return "Düşük";
        return "Orta";
    }

    calculateStreak(tasks) {
        const dates = tasks
            .filter((task) => task.done)
            .map((task) => String(task.dueDate || task.updatedAt || task.createdAt || "").slice(0, 10))
            .filter(Boolean)
            .sort()
            .reverse();
        if (!dates.length) return 0;
        const unique = [...new Set(dates)];
        let streak = 1;
        for (let i = 0; i < unique.length - 1; i += 1) {
            const current = new Date(`${unique[i]}T00:00:00`);
            const next = new Date(`${unique[i + 1]}T00:00:00`);
            const diff = Math.round((current - next) / (1000 * 60 * 60 * 24));
            if (diff === 1) streak += 1;
            else break;
        }
        return streak;
    }

    sortByDate(a, b) {
        if (!a && !b) return 0;
        if (!a) return 1;
        if (!b) return -1;
        const aTime = new Date(a).getTime();
        const bTime = new Date(b).getTime();
        if (Number.isNaN(aTime) || Number.isNaN(bTime)) return String(a).localeCompare(String(b));
        return aTime - bTime;
    }

    initials(text) {
        return String(text || "FF")
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0]?.toUpperCase())
            .join("");
    }

    cut(text, max) {
        const clean = String(text || "").trim();
        if (clean.length <= max) return clean;
        return `${clean.slice(0, max - 1)}...`;
    }

    isNearBottom(el) {
        if (!el) return true;
        return el.scrollHeight - el.scrollTop - el.clientHeight < 100;
    }

    scrollBottom(el) {
        if (el) el.scrollTop = el.scrollHeight;
    }

    makeId() {
        if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
        return `id-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    }

    escape(text) {
        return String(text || "")
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#39;");
    }
}

window.addEventListener("DOMContentLoaded", () => {
    new FocusFlowApp();
});