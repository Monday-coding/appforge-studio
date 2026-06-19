/* ═══════════════════════════════════════════════════════════════
   AppForge Studio — Project Wizard Module
   Guided multi-step wizard for creating new projects
   ═══════════════════════════════════════════════════════════════ */

/* global Studio, SDLCGitHub */

const ProjectWizard = {
    currentStep: 0,
    totalSteps: 6,
    config: {},
    requirementState: { questionIndex: 0, responses: [], features: [], done: false },

    steps: [
        { id: 'welcome',       title: '歡迎',       subtitle: '開始建立你的新專案' },
        { id: 'type',          title: '專案類型',    subtitle: '選擇你要開發的應用類型' },
        { id: 'basics',        title: '基本資訊',    subtitle: '專案名稱和描述' },
        { id: 'requirements',  title: '需求收集',    subtitle: '告訴我們你的專案需求' },
        { id: 'scope',         title: '範圍設定',    subtitle: '確認技術棧和平台' },
        { id: 'github',        title: 'GitHub 整合', subtitle: '自動建立 Repository 和 Issues' },
    ],

    projectTypes: {
        'mobile-app': { icon: '📱', label: 'Mobile App',  desc: 'iOS / Android 原生或跨平台應用' },
        'web-app':    { icon: '🌐', label: 'Web App',     desc: '現代化的網頁應用程式' },
        'full-stack': { icon: '🚀', label: 'Full Stack',  desc: '前後端一體的全端方案' },
        'api-server': { icon: '🔗', label: 'API Server',  desc: 'RESTful / GraphQL 後端服務' },
        'dashboard':  { icon: '📊', label: 'Dashboard',   desc: '數據視覺化儀表板' },
    },

    frameworksByType: {
        'mobile-app': ['React Native', 'Flutter', 'HTML/CSS', 'SwiftUI'],
        'web-app':    ['React', 'Vue', 'HTML/CSS', 'Next.js'],
        'full-stack': ['React+Node', 'Vue+Python', 'Next.js', 'FastAPI'],
        'api-server': ['FastAPI', 'Express', 'Django', 'Flask'],
        'dashboard':  ['React', 'Vue', 'HTML/CSS', 'Streamlit'],
    },

    requirementQuestions: {
        'mobile-app': ['這個 App 的主要功能是什麼？', '目標使用者是誰？', '需要離線功能嗎？', '需要使用者認證嗎？'],
        'web-app':    ['這個網站的主要用途是什麼？', '預期的頁面有哪些？', '需要後端 API 嗎？', '需要使用者登入嗎？'],
        'full-stack': ['前端需要哪些主要畫面？', '後端需要提供哪些 API？', '使用什麼資料庫？', '需要即時功能嗎？'],
        'api-server': ['API 需要提供哪些資源？', '使用什麼認證方式？', '需要哪些第三方整合？', '預期的流量規模？'],
        'dashboard':  ['需要展示哪些數據指標？', '數據來源是什麼？', '需要即時更新嗎？', '需要哪些篩選功能？'],
        '_default':   ['這個專案的主要功能是什麼？', '目標使用者是誰？', '有哪些核心需求？', '有任何特殊技術需求嗎？'],
    },

    sdlcPhases: [
        { name: '需求分析',   icon: '📋', issues: 3 },
        { name: '架構設計',   icon: '🏗️', issues: 4 },
        { name: '開發實作',   icon: '💻', issues: 8 },
        { name: '測試驗證',   icon: '🧪', issues: 5 },
        { name: '部署上線',   icon: '🚀', issues: 3 },
        { name: '維護監控',   icon: '🔧', issues: 2 },
    ],

    /* ── Lifecycle ── */

    open() {
        this.reset();
        const overlay = document.getElementById('projectWizard');
        overlay.style.display = 'flex';
        requestAnimationFrame(() => overlay.classList.add('active'));
        this.renderStep(0);
        this.bindGlobal();
    },

    close() {
        const overlay = document.getElementById('projectWizard');
        overlay.classList.remove('active');
        setTimeout(() => { overlay.style.display = 'none'; }, 300);
    },

    reset() {
        this.currentStep = 0;
        this.config = { type: null, name: '', description: '', framework: '', platforms: [], features: [], complexity: 'medium', timeline: '2w', github: {} };
        this.requirementState = { questionIndex: 0, responses: [], features: [], done: false };
    },

    bindGlobal() {
        if (this._bound) return;
        this._bound = true;
        document.getElementById('wizardNextBtn').onclick = () => this.nextStep();
        document.getElementById('wizardBackBtn').onclick = () => this.prevStep();
        document.getElementById('wizardFinishBtn').onclick = () => this.finish();
        document.getElementById('wizardSkipBtn').onclick = () => this.close();
    },

    /* ── Navigation ── */

    nextStep() {
        if (this.currentStep === 0 && this.config.type) {
            this.currentStep = 2; // skip type selection if already chosen on welcome
        } else if (this.currentStep < this.totalSteps - 1) {
            this.currentStep++;
        }
        this.renderStep(this.currentStep);
    },

    prevStep() {
        if (this.currentStep > 0) {
            this.currentStep--;
            this.renderStep(this.currentStep);
        }
    },

    goToStep(idx) {
        this.currentStep = idx;
        this.renderStep(this.currentStep);
    },

    /* ── Rendering ── */

    renderStep(stepIndex) {
        const step = this.steps[stepIndex];
        if (!step) return;

        document.getElementById('wizardTitle').textContent = step.title;
        document.getElementById('wizardSubtitle').textContent = step.subtitle;

        // progress bar
        const pct = ((stepIndex + 1) / this.totalSteps) * 100;
        document.getElementById('wizardProgressBar').style.width = pct + '%';

        // step dots
        const dots = this.steps.map((s, i) =>
            `<div class="wizard-step-dot ${i === stepIndex ? 'active' : ''} ${i < stepIndex ? 'done' : ''}">${i + 1}</div>`
        ).join('');
        document.getElementById('wizardSteps').innerHTML = dots;

        // body
        const body = document.getElementById('wizardBody');
        const renderers = {
            0: () => this.renderWelcome(),
            1: () => this.renderType(),
            2: () => this.renderBasics(),
            3: () => this.renderRequirements(),
            4: () => this.renderScope(),
            5: () => this.renderGithub(),
        };
        body.innerHTML = (renderers[stepIndex] || renderers[0])();
        this.bindStepEvents();

        // footer buttons
        document.getElementById('wizardBackBtn').style.display = stepIndex > 0 ? '' : 'none';
        document.getElementById('wizardNextBtn').style.display = stepIndex < this.totalSteps - 1 ? '' : 'none';
        document.getElementById('wizardFinishBtn').style.display = stepIndex === this.totalSteps - 1 ? '' : 'none';
    },

    /* ── Step 0: Welcome ── */

    renderWelcome() {
        const cards = Object.entries(this.projectTypes).map(([id, t]) =>
            `<div class="wizard-type-card" data-type="${id}">
                <div class="wizard-type-icon">${t.icon}</div>
                <div class="wizard-type-label">${t.label}</div>
            </div>`
        ).join('');

        return `
            <div class="wizard-welcome-hero">
                <h3>👋 歡迎使用 AppForge Studio</h3>
                <p>選擇一種專案類型，我們將引導你完成設定</p>
            </div>
            <div class="wizard-type-grid">${cards}</div>`;
    },

    /* ── Step 1: Type ── */

    renderType() {
        const cards = Object.entries(this.projectTypes).map(([id, t]) => {
            const sel = this.config.type === id ? 'selected' : '';
            return `<div class="wizard-type-card-lg ${sel}" data-type="${id}">
                <div class="wizard-type-icon-lg">${t.icon}</div>
                <div class="wizard-type-info">
                    <div class="wizard-type-label-lg">${t.label}</div>
                    <div class="wizard-type-desc">${t.desc}</div>
                </div>
            </div>`;
        }).join('');
        return `<div class="wizard-type-grid-lg">${cards}</div>`;
    },

    /* ── Step 2: Basics ── */

    renderBasics() {
        const frameworks = this.frameworksByType[this.config.type] || [];
        const fwOptions = frameworks.map(f =>
            `<label class="wizard-radio-chip ${this.config.framework === f ? 'selected' : ''}" data-framework="${f}">${f}</label>`
        ).join('');

        const typeLabel = this.config.type ? this.projectTypes[this.config.type].label : '';

        return `
            <div class="wizard-field-group">
                <label class="wizard-label">專案名稱</label>
                <input type="text" class="wizard-input" id="wizardName" value="${this.config.name || ''}" placeholder="例如：My Awesome App" />
            </div>
            <div class="wizard-field-group">
                <label class="wizard-label">專案描述</label>
                <textarea class="wizard-textarea" id="wizardDesc" rows="3" placeholder="簡述你的專案目標...">${this.config.description || ''}</textarea>
            </div>
            <div class="wizard-field-group">
                <label class="wizard-label">框架選擇 <span class="wizard-badge">${typeLabel}</span></label>
                <div class="wizard-chip-row">${fwOptions}</div>
            </div>`;
    },

    /* ── Step 3: Requirements (chat-style) ── */

    renderRequirements() {
        // restore previously rendered chat if it exists
        const chatHtml = (this.requirementState.responses.length > 0 || this.requirementState.done)
            ? this.buildChatLogHtml()
            : `<div class="wizard-chat-area" id="wizardChatArea"></div>`;

        const featureHtml = this.requirementState.done ? this.renderFeatureList() : '';

        const done = this.requirementState.done;
        const showInput = !done;

        return `
            <div class="wizard-chat-wrap" id="wizardChatWrap">
                ${done
                    ? `<div class="wizard-chat-area-static" id="wizardChatArea">${this.buildChatLogHtml(true)}</div>`
                    : chatHtml}
            </div>
            ${showInput ? `<div class="wizard-chat-input-row">
                <input type="text" class="wizard-input" id="wizardChatInput" placeholder="輸入你的回答..." />
                <button class="btn btn-primary" id="wizardChatSend">送出</button>
            </div>` : ''}
            ${featureHtml}
            ${done ? `<div class="wizard-feature-add-row">
                <input type="text" class="wizard-input" id="wizardNewFeature" placeholder="新增功能..." />
                <button class="btn btn-ghost" id="wizardAddFeatureBtn">＋ 新增</button>
            </div>` : ''}`;
    },

    buildChatLogHtml(staticMode) {
        const questions = this.getQuestions();
        let html = '';
        for (let i = 0; i < this.requirementState.responses.length; i++) {
            html += `<div class="wizard-chat-msg bot">🤖 ${questions[i]}</div>`;
            html += `<div class="wizard-chat-msg user">👤 ${this.escapeHtml(this.requirementState.responses[i])}</div>`;
        }
        if (staticMode && this.requirementState.responses.length < questions.length) {
            // shouldn't happen if done, but safety
        }
        if (this.requirementState.done && this.requirementState.responses.length < questions.length) {
            // partial - skip
        }
        return html;
    },

    renderFeatureList() {
        const items = this.requirementState.features.map((f, i) =>
            `<div class="wizard-feature-item">
                <label class="wizard-feature-toggle">
                    <input type="checkbox" ${f.enabled !== false ? 'checked' : ''} data-feature-idx="${i}" />
                    <span>${this.escapeHtml(f.name)}</span>
                </label>
                <button class="btn btn-icon btn-ghost wizard-feature-remove" data-feature-rm="${i}">✕</button>
            </div>`
        ).join('');
        return `<div class="wizard-features-box">
            <div class="wizard-features-title">✅ 提取到的功能 (${this.requirementState.features.length})</div>
            ${items || '<div class="wizard-empty">沒有偵測到功能，請手動新增</div>'}
        </div>`;
    },

    /* ── Step 4: Scope ── */

    renderScope() {
        const platforms = ['iOS', 'Android', 'Web', 'Desktop'];
        const platformChecks = platforms.map(p => {
            const checked = this.config.platforms.includes(p) ? 'checked' : '';
            return `<label class="wizard-check-chip" data-platform="${p}">
                <input type="checkbox" ${checked} /> ${p}
            </label>`;
        }).join('');

        // priority features (from requirements)
        const features = (this.requirementState.features.length > 0 ? this.requirementState.features : []);
        const featureRank = features.map((f, i) =>
            `<div class="wizard-rank-item" data-rank-idx="${i}">
                <span class="wizard-rank-num">${i + 1}</span>
                <span class="wizard-rank-name">${this.escapeHtml(f.name)}</span>
                <div class="wizard-rank-btns">
                    <button class="btn btn-icon btn-ghost btn-sm" data-rank-up="${i}" ${i === 0 ? 'disabled' : ''}>▲</button>
                    <button class="btn btn-icon btn-ghost btn-sm" data-rank-down="${i}" ${i === features.length - 1 ? 'disabled' : ''}>▼</button>
                </div>
            </div>`
        ).join('');

        const complexities = [
            { id: 'simple',   label: 'Simple',   icon: '🟢' },
            { id: 'medium',   label: 'Medium',   icon: '🟡' },
            { id: 'complex',  label: 'Complex',  icon: '🔴' },
        ];
        const complexityOpts = complexities.map(c =>
            `<label class="wizard-radio-chip ${this.config.complexity === c.id ? 'selected' : ''}" data-complexity="${c.id}">${c.icon} ${c.label}</label>`
        ).join('');

        const timelines = [
            { id: '1w',  label: '1 週' },
            { id: '2w',  label: '2 週' },
            { id: '1m',  label: '1 個月' },
            { id: '3m',  label: '3 個月' },
        ];
        const timelineOpts = timelines.map(t =>
            `<label class="wizard-radio-chip ${this.config.timeline === t.id ? 'selected' : ''}" data-timeline="${t.id}">${t.label}</label>`
        ).join('');

        return `
            <div class="wizard-field-group">
                <label class="wizard-label">目標平台</label>
                <div class="wizard-chip-row">${platformChecks}</div>
            </div>
            <div class="wizard-field-group">
                <label class="wizard-label">功能優先級排序</label>
                <div class="wizard-rank-list">${featureRank || '<div class="wizard-empty">尚無功能，請回到需求步驟新增</div>'}</div>
            </div>
            <div class="wizard-field-group">
                <label class="wizard-label">預估複雜度</label>
                <div class="wizard-chip-row">${complexityOpts}</div>
            </div>
            <div class="wizard-field-group">
                <label class="wizard-label">開發時程</label>
                <div class="wizard-chip-row">${timelineOpts}</div>
            </div>`;
    },

    /* ── Step 5: GitHub ── */

    renderGithub() {
        const cfg = this.config.github;
        cfg.createRepo = cfg.createRepo !== false;
        cfg.createIssues = cfg.createIssues !== false;
        cfg.autoFix = cfg.autoFix !== false;
        cfg.visibility = cfg.visibility || 'private';
        cfg.repoName = cfg.repoName || this.toKebabCase(this.config.name || 'my-project');

        const phasesHtml = this.sdlcPhases.map(p =>
            `<div class="wizard-sdlc-phase">
                <span class="wizard-sdlc-icon">${p.icon}</span>
                <span class="wizard-sdlc-name">${p.name}</span>
                <span class="wizard-sdlc-count">~${p.issues} issues</span>
            </div>`
        ).join('');
        const totalIssues = this.sdlcPhases.reduce((s, p) => s + p.issues, 0);

        const featureCount = this.requirementState.features.filter(f => f.enabled !== false).length;
        const platformsStr = this.config.platforms.length > 0 ? this.config.platforms.join(', ') : '未指定';
        const repoUrl = `github.com/${cfg.repoName}`;

        return `
            <div class="wizard-toggle-row">
                <label class="wizard-toggle">
                    <input type="checkbox" id="ghToggleRepo" ${cfg.createRepo ? 'checked' : ''} />
                    <span class="wizard-toggle-slider"></span>
                    <span class="wizard-toggle-label">自動建立 GitHub Repository</span>
                </label>
            </div>
            <div class="wizard-field-group" id="ghRepoFields">
                <label class="wizard-label">Repository 名稱</label>
                <input type="text" class="wizard-input" id="ghRepoName" value="${cfg.repoName}" />
                <div class="wizard-chip-row" style="margin-top:8px;">
                    <label class="wizard-radio-chip ${cfg.visibility === 'public' ? 'selected' : ''}" data-visibility="public">🌐 Public</label>
                    <label class="wizard-radio-chip ${cfg.visibility === 'private' ? 'selected' : ''}" data-visibility="private">🔒 Private</label>
                </div>
            </div>
            <div class="wizard-toggle-row">
                <label class="wizard-toggle">
                    <input type="checkbox" id="ghToggleIssues" ${cfg.createIssues ? 'checked' : ''} />
                    <span class="wizard-toggle-slider"></span>
                    <span class="wizard-toggle-label">自動建立 SDLC Issues</span>
                </label>
            </div>
            <div id="ghSdlcPreview" class="wizard-sdlc-preview">
                <div class="wizard-sdlc-phases">${phasesHtml}</div>
                <div class="wizard-sdlc-total">總計 ~${totalIssues} 個 Issues</div>
            </div>
            <div class="wizard-toggle-row">
                <label class="wizard-toggle">
                    <input type="checkbox" id="ghToggleAutoFix" ${cfg.autoFix ? 'checked' : ''} />
                    <span class="wizard-toggle-slider"></span>
                    <span class="wizard-toggle-label">啟用 Auto-Fix Issues</span>
                </label>
            </div>
            <div class="wizard-summary-card">
                <div class="wizard-summary-title">📋 專案摘要</div>
                <div class="wizard-summary-row"><span>名稱</span><strong>${this.config.name || '未命名'}</strong></div>
                <div class="wizard-summary-row"><span>類型</span><strong>${this.config.type ? this.projectTypes[this.config.type].label : '-'}</strong></div>
                <div class="wizard-summary-row"><span>框架</span><strong>${this.config.framework || '-'}</strong></div>
                <div class="wizard-summary-row"><span>功能數</span><strong>${featureCount}</strong></div>
                <div class="wizard-summary-row"><span>平台</span><strong>${platformsStr}</strong></div>
                <div class="wizard-summary-row"><span>Repo</span><strong>${repoUrl}</strong></div>
            </div>`;
    },

    /* ── Event binding per step ── */

    bindStepEvents() {
        const stepId = this.steps[this.currentStep].id;

        if (stepId === 'welcome' || stepId === 'type') {
            document.querySelectorAll('.wizard-type-card, .wizard-type-card-lg').forEach(card => {
                card.onclick = () => {
                    this.config.type = card.dataset.type;
                    if (stepId === 'welcome') {
                        this.nextStep(); // welcome click auto-advances
                    } else {
                        this.renderStep(this.currentStep); // re-render to show selection
                    }
                };
            });
        }

        if (stepId === 'basics') {
            const nameInput = document.getElementById('wizardName');
            const descInput = document.getElementById('wizardDesc');
            if (nameInput) nameInput.oninput = () => this.config.name = nameInput.value.trim();
            if (descInput) descInput.oninput = () => this.config.description = descInput.value;
            document.querySelectorAll('[data-framework]').forEach(chip => {
                chip.onclick = () => {
                    this.config.framework = chip.dataset.framework;
                    document.querySelectorAll('[data-framework]').forEach(c => c.classList.remove('selected'));
                    chip.classList.add('selected');
                };
            });
        }

        if (stepId === 'requirements') {
            this.initRequirementChat();
        }

        if (stepId === 'scope') {
            document.querySelectorAll('[data-platform]').forEach(chip => {
                const cb = chip.querySelector('input');
                cb.onchange = () => {
                    const p = chip.dataset.platform;
                    if (cb.checked && !this.config.platforms.includes(p)) {
                        this.config.platforms.push(p);
                    } else if (!cb.checked) {
                        this.config.platforms = this.config.platforms.filter(x => x !== p);
                    }
                };
            });
            document.querySelectorAll('[data-complexity]').forEach(chip => {
                chip.onclick = () => {
                    this.config.complexity = chip.dataset.complexity;
                    document.querySelectorAll('[data-complexity]').forEach(c => c.classList.remove('selected'));
                    chip.classList.add('selected');
                };
            });
            document.querySelectorAll('[data-timeline]').forEach(chip => {
                chip.onclick = () => {
                    this.config.timeline = chip.dataset.timeline;
                    document.querySelectorAll('[data-timeline]').forEach(c => c.classList.remove('selected'));
                    chip.classList.add('selected');
                };
            });
            document.querySelectorAll('[data-rank-up]').forEach(btn => {
                btn.onclick = () => this.moveFeature(parseInt(btn.dataset.rankUp), -1);
            });
            document.querySelectorAll('[data-rank-down]').forEach(btn => {
                btn.onclick = () => this.moveFeature(parseInt(btn.dataset.rankDown), 1);
            });
        }

        if (stepId === 'github') {
            const repoToggle = document.getElementById('ghToggleRepo');
            const issuesToggle = document.getElementById('ghToggleIssues');
            const autoFixToggle = document.getElementById('ghToggleAutoFix');
            const repoNameInput = document.getElementById('ghRepoName');

            if (repoToggle) repoToggle.onchange = () => {
                this.config.github.createRepo = repoToggle.checked;
                document.getElementById('ghRepoFields').style.opacity = repoToggle.checked ? '1' : '0.4';
                document.getElementById('ghRepoFields').style.pointerEvents = repoToggle.checked ? '' : 'none';
            };
            if (issuesToggle) issuesToggle.onchange = () => {
                this.config.github.createIssues = issuesToggle.checked;
                document.getElementById('ghSdlcPreview').style.opacity = issuesToggle.checked ? '1' : '0.4';
            };
            if (autoFixToggle) autoFixToggle.onchange = () => this.config.github.autoFix = autoFixToggle.checked;
            if (repoNameInput) repoNameInput.oninput = () => this.config.github.repoName = repoNameInput.value;

            document.querySelectorAll('[data-visibility]').forEach(chip => {
                chip.onclick = () => {
                    this.config.github.visibility = chip.dataset.visibility;
                    document.querySelectorAll('[data-visibility]').forEach(c => c.classList.remove('selected'));
                    chip.classList.add('selected');
                };
            });
        }
    },

    /* ── Requirement chat logic ── */

    getQuestions() {
        const type = this.config.type || '_default';
        return this.requirementQuestions[type] || this.requirementQuestions._default;
    },

    initRequirementChat() {
        if (this.requirementState.done) return; // already completed

        const chatArea = document.getElementById('wizardChatArea');
        const input = document.getElementById('wizardChatInput');
        const sendBtn = document.getElementById('wizardChatSend');
        if (!chatArea || !input || !sendBtn) return;

        // Ask first question if none asked yet
        if (this.requirementState.questionIndex === 0 && this.requirementState.responses.length === 0) {
            this.askRequirementQuestion(0);
        }

        const submit = () => {
            const val = input.value.trim();
            if (!val) return;
            input.value = '';
            this.requirementState.responses.push(val);
            this.appendChatMsg('user', val);

            const questions = this.getQuestions();
            const nextIdx = this.requirementState.responses.length;

            if (nextIdx < questions.length) {
                this.askRequirementQuestion(nextIdx);
            } else {
                this.completeRequirements();
            }
        };

        sendBtn.onclick = submit;
        input.onkeydown = (e) => { if (e.key === 'Enter') submit(); };
        input.focus();
    },

    askRequirementQuestion(questionIndex) {
        const questions = this.getQuestions();
        if (questionIndex >= questions.length) {
            this.completeRequirements();
            return;
        }
        this.requirementState.questionIndex = questionIndex;
        this.appendChatMsg('bot', questions[questionIndex]);
    },

    appendChatMsg(role, text) {
        const chatArea = document.getElementById('wizardChatArea');
        if (!chatArea) return;
        const icon = role === 'bot' ? '🤖' : '👤';
        const div = document.createElement('div');
        div.className = `wizard-chat-msg ${role}`;
        div.textContent = `${icon} ${text}`;
        chatArea.appendChild(div);
        chatArea.scrollTop = chatArea.scrollHeight;
    },

    completeRequirements() {
        this.requirementState.done = true;
        this.requirementState.features = this.extractFeatures(this.requirementState.responses);
        this.appendChatMsg('bot', '✅ 感謝你的回答！我已從你的回覆中提取了以下功能，你可以編輯它們。');
        // re-render to show feature list
        this.renderStep(this.currentStep);
    },

    extractFeatures(responses) {
        const keywords = {
            '登入': '使用者登入', '認證': '使用者認證', 'auth': '使用者認證',
            '註冊': '使用者註冊', 'signup': '使用者註冊',
            '聊天': '即時聊天', 'chat': '即時聊天', '訊息': '訊息功能',
            '推播': '推播通知', 'notification': '推播通知', '通知': '通知系統',
            '支付': '支付系統', 'payment': '支付系統', '結帳': '結帳功能',
            '地圖': '地圖功能', 'map': '地圖功能', '定位': '定位服務',
            '相機': '相機功能', '拍照': '拍照功能', '上傳': '檔案上傳',
            '搜尋': '搜尋功能', 'search': '搜尋功能',
            '收藏': '收藏功能', '最愛': '收藏功能', 'favorite': '收藏功能',
            '分享': '分享功能', 'share': '分享功能',
            '評論': '評論系統', '評分': '評分系統',
            '離線': '離線模式', 'offline': '離線模式',
            '儀表板': '儀表板', 'dashboard': '儀表板',
            '圖表': '圖表視覺化', 'chart': '圖表視覺化',
            '匯出': '資料匯出', '匯入': '資料匯入',
            '多語': '多語系', '語言': '多語系', 'i18n': '多語系',
            '深色': '深色模式', 'dark mode': '深色模式',
            '權限': '角色權限', 'role': '角色權限',
            'API': 'API 串接', 'api': 'API 串接',
            '資料庫': '資料庫設計', 'database': '資料庫設計',
            '即時': '即時更新', 'real-time': '即時更新', 'realtime': '即時更新',
        };

        const features = [];
        const seen = new Set();
        const allText = responses.join(' ').toLowerCase();

        for (const [kw, feature] of Object.entries(keywords)) {
            if (allText.includes(kw.toLowerCase()) && !seen.has(feature)) {
                seen.add(feature);
                features.push({ name: feature, enabled: true });
            }
        }

        // If nothing matched, add generic features based on type
        if (features.length === 0) {
            const defaults = {
                'mobile-app': ['首頁畫面', '設定頁面', '使用者資料'],
                'web-app':    ['首頁', '關於頁面', '聯絡表單'],
                'full-stack': ['前端介面', '後端 API', '資料庫'],
                'api-server': ['CRUD 端點', '認證中介層', '錯誤處理'],
                'dashboard':  ['數據卡片', '圖表區', '篩選面板'],
            };
            const defs = defaults[this.config.type] || ['核心功能'];
            defs.forEach(d => features.push({ name: d, enabled: true }));
        }

        return features;
    },

    /* ── Feature editing (requirements step) ── */

    bindFeatureEvents() {
        // toggles
        document.querySelectorAll('[data-feature-idx]').forEach(cb => {
            cb.onchange = () => {
                const idx = parseInt(cb.dataset.featureIdx);
                this.requirementState.features[idx].enabled = cb.checked;
            };
        });
        // remove
        document.querySelectorAll('[data-feature-rm]').forEach(btn => {
            btn.onclick = () => {
                const idx = parseInt(btn.dataset.featureRm);
                this.requirementState.features.splice(idx, 1);
                this.renderStep(this.currentStep);
            };
        });
        // add
        const addBtn = document.getElementById('wizardAddFeatureBtn');
        const newFeatureInput = document.getElementById('wizardNewFeature');
        if (addBtn && newFeatureInput) {
            addBtn.onclick = () => {
                const val = newFeatureInput.value.trim();
                if (!val) return;
                this.requirementState.features.push({ name: val, enabled: true });
                this.renderStep(this.currentStep);
            };
            newFeatureInput.onkeydown = (e) => {
                if (e.key === 'Enter') { e.preventDefault(); addBtn.click(); }
            };
        }
    },

    moveFeature(idx, dir) {
        const features = this.requirementState.features;
        const newIdx = idx + dir;
        if (newIdx < 0 || newIdx >= features.length) return;
        [features[idx], features[newIdx]] = [features[newIdx], features[idx]];
        this.renderStep(this.currentStep);
    },

    /* ── Config collection & finish ── */

    collectConfig() {
        // sync basics if not done via events
        const nameEl = document.getElementById('wizardName');
        const descEl = document.getElementById('wizardDesc');
        if (nameEl) this.config.name = nameEl.value.trim();
        if (descEl) this.config.description = descEl.value;

        this.config.features = this.requirementState.features
            .filter(f => f.enabled !== false)
            .map(f => f.name);

        // github config
        const ghRepoName = document.getElementById('ghRepoName');
        if (ghRepoName) this.config.github.repoName = ghRepoName.value || this.toKebabCase(this.config.name);

        return this.config;
    },

    finish() {
        const config = this.collectConfig();

        // Notify SDLCGitHub if available
        if (typeof SDLCGitHub !== 'undefined' && SDLCGitHub.initFromWizard) {
            SDLCGitHub.initFromWizard(config);
        }

        // Notify Studio if available
        if (typeof Studio !== 'undefined') {
            if (Studio.onProjectCreated) {
                Studio.onProjectCreated(config);
            } else if (Studio.showToast) {
                Studio.showToast(`✅ 專案「${config.name}」已建立！`, 'success');
            }
        }

        this.close();
    },

    /* ── Helpers ── */

    toKebabCase(str) {
        return (str || 'my-project')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .substring(0, 40) || 'my-project';
    },

    escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str || '';
        return div.innerHTML;
    },

    /* Override bindStepEvents to also handle feature editing when requirements are done */
};

// Extend bindStepEvents to handle feature editing post-completion
const _origBindStepEvents = ProjectWizard.bindStepEvents.bind(ProjectWizard);
ProjectWizard.bindStepEvents = function() {
    _origBindStepEvents();
    const stepId = this.steps[this.currentStep].id;
    if (stepId === 'requirements' && this.requirementState.done) {
        this.bindFeatureEvents();
    }
};

// Auto-expose globally
window.ProjectWizard = ProjectWizard;
