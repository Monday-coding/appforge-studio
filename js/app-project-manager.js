/**
 * AppProjectManager — Multi-project management for AppForge Studio
 * ---------------------------------------------------------------
 * Handles CRUD, import/export, and a dashboard overlay UI for
 * managing multiple Studio projects stored in localStorage.
 *
 * Storage layout:
 *   'appforge_projects'              → JSON array of project metadata
 *   'appforge_proj_data_<id>'        → JSON full project data per project
 *   (legacy) 'appforge_project'      → single-project data (auto-migrated)
 */
const AppProjectManager = {

    // ── State ──────────────────────────────────────────────────────────────
    projects: [],
    currentProjectId: null,
    STORAGE_KEY: 'appforge_projects',
    PROJECT_DATA_PREFIX: 'appforge_proj_data_',
    LEGACY_KEY: 'appforge_project',
    overlay: null,
    _searchQuery: '',
    _boundClick: null,
    _boundKey: null,

    // ── Init ───────────────────────────────────────────────────────────────
    init() {
        this._migrateLegacy();
        this._loadMeta();

        // If still no projects and a current Studio project is loaded, adopt it.
        if (this.projects.length === 0 && typeof Studio !== 'undefined' && Studio.project) {
            const id = this.createProject({
                name: Studio.project.name || 'Untitled Project',
                type: Studio.project.type || 'mobile-app',
                framework: Studio.project.framework || 'react',
                description: Studio.project.description || '',
            });
            this.currentProjectId = id; // MUST set before saveCurrentProjectData
            this.saveCurrentProjectData();
        }

        // If projects exist but no current id, pick the most recent.
        if (!this.currentProjectId && this.projects.length > 0) {
            this.currentProjectId = this.getAllProjects()[0].id;
        }

        this._setupOverlay();
        this._bindTopbar();
    },

    /**
     * Migrate legacy single-project key into the multi-project format.
     */
    _migrateLegacy() {
        try {
            const raw = localStorage.getItem(this.LEGACY_KEY);
            if (!raw) return;

            const legacyData = JSON.parse(raw);
            if (!legacyData || typeof legacyData !== 'object') return;

            const now = new Date().toISOString();
            const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

            const meta = {
                id,
                name: legacyData.name || 'Migrated Project',
                type: legacyData.type || 'mobile-app',
                description: legacyData.description || '',
                framework: legacyData.framework || 'react',
                createdAt: legacyData.createdAt || now,
                updatedAt: legacyData.updatedAt || now,
                githubRepo: legacyData.githubRepo || null,
                thumbnail: legacyData.thumbnail || null,
            };

            // Ensure a metadata list exists, then append.
            const existing = JSON.parse(localStorage.getItem(this.STORAGE_KEY) || '[]');
            existing.push(meta);
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(existing));

            // Save full data.
            this._saveData(id, legacyData);

            // Remove legacy key.
            localStorage.removeItem(this.LEGACY_KEY);

            console.log('[AppProjectManager] Migrated legacy project →', id);
        } catch (e) {
            console.error('[AppProjectManager] Legacy migration failed:', e);
        }
    },

    /**
     * Load project metadata list from localStorage into this.projects.
     */
    _loadMeta() {
        try {
            const raw = localStorage.getItem(this.STORAGE_KEY);
            this.projects = raw ? JSON.parse(raw) : [];
        } catch (e) {
            console.error('[AppProjectManager] Failed to load meta:', e);
            this.projects = [];
        }
    },

    /**
     * Create the overlay DOM element (once) and wire up delegated events.
     */
    _setupOverlay() {
        if (document.getElementById('projectDashboardOverlay')) {
            this.overlay = document.getElementById('projectDashboardOverlay');
            return;
        }

        const overlay = document.createElement('div');
        overlay.id = 'projectDashboardOverlay';
        overlay.className = 'project-dashboard-overlay';
        overlay.style.cssText = 'display:none;';
        document.body.appendChild(overlay);
        this.overlay = overlay;

        // Delegated click handler for all data-action elements.
        this._boundClick = (e) => this._handleClick(e);
        overlay.addEventListener('click', this._boundClick);

        // Keyboard: Escape closes, Enter in search filters.
        this._boundKey = (e) => {
            if (e.key === 'Escape' && overlay.style.display !== 'none') {
                this.closeDashboard();
            }
        };
        document.addEventListener('keydown', this._boundKey);

        // Live search (input event).
        overlay.addEventListener('input', (e) => {
            if (e.target && e.target.id === 'dashboardSearch') {
                this._searchQuery = e.target.value.toLowerCase().trim();
                const grid = overlay.querySelector('#dashboardGrid');
                if (grid) {
                    grid.innerHTML = this._renderGridInner();
                    this._attachCardListeners();
                }
            }
        });
    },

    /**
     * Bind topbar project name click → open dashboard.
     */
    _bindTopbar() {
        // Try common selectors for the project name in the topbar.
        const candidates = [
            '#projectName',
            '.topbar-project-name',
            '#topbarProjectName',
            '[data-action="open-dashboard"]',
        ];
        for (const sel of candidates) {
            const el = document.querySelector(sel);
            if (el) {
                el.style.cursor = 'pointer';
                el.addEventListener('click', () => this.openDashboard());
                return;
            }
        }
        // Fallback: listen for any element with data-action="open-dashboard" added later.
        document.addEventListener('click', (e) => {
            const target = e.target.closest('[data-action="open-dashboard"]');
            if (target) this.openDashboard();
        });
    },

    // ── Getters ────────────────────────────────────────────────────────────

    /**
     * Return all projects sorted by updatedAt descending.
     */
    getAllProjects() {
        return [...this.projects].sort((a, b) => {
            return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
        });
    },

    /**
     * Get project metadata by id.
     */
    getProject(id) {
        return this.projects.find(p => p.id === id) || null;
    },

    /**
     * Get current project metadata.
     */
    getCurrentProject() {
        return this.currentProjectId ? this.getProject(this.currentProjectId) : null;
    },

    /**
     * Get full project data (screens, components, theme) for a project.
     */
    getProjectData(id) {
        try {
            const raw = localStorage.getItem(this.PROJECT_DATA_PREFIX + id);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            console.error('[AppProjectManager] Failed to load data for', id, e);
            return null;
        }
    },

    // ── Mutations ──────────────────────────────────────────────────────────

    /**
     * Create a new project. Adds to list, creates empty data store.
     * @param {Object} metadata - { name, type, framework, description }
     * @returns {string} project id
     */
    createProject(metadata) {
        const now = new Date().toISOString();
        const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

        const project = {
            id,
            name: metadata.name || 'Untitled Project',
            type: metadata.type || 'mobile-app',
            description: metadata.description || '',
            framework: metadata.framework || 'react',
            createdAt: now,
            updatedAt: now,
            githubRepo: metadata.githubRepo || null,
            thumbnail: metadata.thumbnail || null,
        };

        this.projects.push(project);
        this._saveMeta();

        // Create default empty data store.
        const defaultData = this._createDefaultProjectData(project);
        this._saveData(id, defaultData);

        return id;
    },

    /**
     * Build a default data object for a new project.
     * Uses Studio.createDefaultProject if available, otherwise falls back.
     */
    _createDefaultProjectData(meta) {
        if (typeof Studio !== 'undefined' && typeof Studio.createDefaultProject === 'function') {
            const data = Studio.createDefaultProject();
            data.name = meta.name;
            data.type = meta.type;
            data.framework = meta.framework;
            data.description = meta.description;
            data.id = meta.id;
            return data;
        }

        // Fallback structure.
        return {
            id: meta.id,
            name: meta.name,
            type: meta.type,
            description: meta.description || '',
            framework: meta.framework || 'react',
            screens: [],
            components: {},
            theme: {
                primaryColor: '#6366f1',
                backgroundColor: '#0f0f0f',
                textColor: '#ffffff',
            },
            createdAt: meta.createdAt,
            updatedAt: meta.updatedAt,
        };
    },

    /**
     * Save the current Studio.project data to the current project's data slot.
     */
    saveCurrentProjectData() {
        if (!this.currentProjectId) {
            console.warn('[AppProjectManager] No current project to save.');
            return;
        }
        if (typeof Studio === 'undefined' || !Studio.project) {
            console.warn('[AppProjectManager] Studio.project not available.');
            return;
        }

        const data = {
            ...Studio.project,
            id: this.currentProjectId,
            updatedAt: new Date().toISOString(),
        };

        this._saveData(this.currentProjectId, data);

        // Update metadata.
        this.updateProjectMeta(this.currentProjectId, {
            updatedAt: data.updatedAt,
            name: Studio.project.name,
            type: Studio.project.type,
            framework: Studio.project.framework,
            description: Studio.project.description || '',
        });
    },

    /**
     * Load project data into Studio.project and re-render.
     */
    loadProjectData(id) {
        const data = this.getProjectData(id);
        const meta = this.getProject(id);
        if (!data) {
            console.error('[AppProjectManager] No data for project', id);
            return;
        }

        this.currentProjectId = id;

        if (typeof Studio !== 'undefined') {
            // Merge data into Studio.project.
            Studio.project = data;
            Studio.project.currentScreenId = Studio.project.screens[0].id;
            Studio.switchProjectType(meta.type || 'mobile-app');
            const nameInput = document.getElementById('projectName') ||
                              document.getElementById('projectNameInput');
            if (nameInput) nameInput.value = data.name || (meta ? meta.name : '');
            const nameLabel = document.getElementById('projectNameLabel');
            if (nameLabel) nameLabel.textContent = data.name || (meta ? meta.name : '');

            // Re-render everything.
            // Re-render Studio UI
            Studio.renderScreenTabs();
            Studio.renderCanvas();
            Studio.renderLayers();
            Studio.renderTheme();
            Studio.renderAll();
        }

        this.closeDashboard();
    },

    /**
     * Update project metadata fields.
     */
    updateProjectMeta(id, updates) {
        const project = this.getProject(id);
        if (!project) {
            console.warn('[AppProjectManager] Project not found:', id);
            return;
        }
        Object.assign(project, updates);
        project.updatedAt = new Date().toISOString();
        this._saveMeta();
    },

    /**
     * Delete a project after confirmation.
     */
    deleteProject(id) {
        const project = this.getProject(id);
        if (!project) return;

        const confirmed = confirm(`確定要刪除「${project.name}」嗎？此操作無法復原。`);
        if (!confirmed) return;

        this.projects = this.projects.filter(p => p.id !== id);
        this._saveMeta();
        this._deleteData(id);

        // If we deleted the current project, load the next available.
        if (this.currentProjectId === id) {
            const next = this.getAllProjects()[0];
            if (next) {
                this.loadProjectData(next.id);
            } else {
                this.currentProjectId = null;
            }
        }

        // Re-render dashboard if open.
        if (this.overlay && this.overlay.style.display !== 'none') {
            this._renderDashboardBody();
        }
    },

    /**
     * Duplicate a project (deep clone data + new id/name).
     */
    duplicateProject(id) {
        const meta = this.getProject(id);
        if (!meta) return;

        const data = this.getProjectData(id);
        if (!data) return;

        const now = new Date().toISOString();
        const newId = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

        const newMeta = {
            ...meta,
            id: newId,
            name: `${meta.name} (副本)`,
            createdAt: now,
            updatedAt: now,
            githubRepo: null, // Don't clone repo binding.
        };

        this.projects.push(newMeta);
        this._saveMeta();

        // Deep clone data.
        const clonedData = JSON.parse(JSON.stringify(data));
        clonedData.id = newId;
        clonedData.name = newMeta.name;
        clonedData.createdAt = now;
        clonedData.updatedAt = now;
        this._saveData(newId, clonedData);

        // Re-render dashboard if open.
        if (this.overlay && this.overlay.style.display !== 'none') {
            this._renderDashboardBody();
        }

        return newId;
    },

    /**
     * Rename a project.
     */
    renameProject(id, newName) {
        newName = (newName || '').trim();
        if (!newName) return;
        this.updateProjectMeta(id, { name: newName });

        // If this is current project, update Studio.
        if (this.currentProjectId === id && typeof Studio !== 'undefined' && Studio.project) {
            Studio.project.name = newName;
        }
    },

    /**
     * Import a project from a JSON string.
     * Validates the presence of a screens array.
     * @returns {string|null} new project id, or null on failure
     */
    importProject(jsonString) {
        let data;
        try {
            data = JSON.parse(jsonString);
        } catch (e) {
            alert('匯入失敗：JSON 格式錯誤。');
            console.error('[AppProjectManager] Import parse error:', e);
            return null;
        }

        if (!data || typeof data !== 'object' || !Array.isArray(data.screens)) {
            alert('匯入失敗：專案資料缺少 screens 陣列。');
            return null;
        }

        const now = new Date().toISOString();
        const id = `proj-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

        const meta = {
            id,
            name: data.name || 'Imported Project',
            type: data.type || 'mobile-app',
            description: data.description || '',
            framework: data.framework || 'react',
            createdAt: data.createdAt || now,
            updatedAt: now,
            githubRepo: data.githubRepo || null,
            thumbnail: data.thumbnail || null,
        };

        this.projects.push(meta);
        this._saveMeta();

        data.id = id;
        data.updatedAt = now;
        this._saveData(id, data);

        // Re-render dashboard if open.
        if (this.overlay && this.overlay.style.display !== 'none') {
            this._renderDashboardBody();
        }

        return id;
    },

    /**
     * Export a project as a JSON string and trigger a download.
     * @returns {string} JSON string
     */
    exportProject(id) {
        const meta = this.getProject(id);
        const data = this.getProjectData(id);
        if (!meta || !data) {
            console.error('[AppProjectManager] Cannot export — project not found:', id);
            return null;
        }

        // Merge metadata + full data.
        const exportObj = {
            ...meta,
            ...data,
            id, // ensure consistency
        };

        const json = JSON.stringify(exportObj, null, 2);

        // Trigger download.
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const safeName = (meta.name || 'project').replace(/[^\w\-]/g, '_');
        a.download = `${safeName}.appforge`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        return json;
    },

    // ── Overlay UI ─────────────────────────────────────────────────────────

    /**
     * Show the project management dashboard overlay.
     */
    openDashboard() {
        if (!this.overlay) this._setupOverlay();
        this._renderDashboardBody();
        this.overlay.style.display = '';
        this.overlay.classList.add('active');
    },

    /**
     * Hide the overlay.
     */
    closeDashboard() {
        if (this.overlay) {
            this.overlay.classList.remove('active');
            setTimeout(() => { this.overlay.style.display = 'none'; }, 300);
        }
    },

    /**
     * Render the full dashboard body inside the overlay.
     */
    _renderDashboardBody() {
        if (!this.overlay) return;
        this.overlay.innerHTML = this.renderDashboard();
        this._attachCardListeners();
    },

    /**
     * Return full HTML for the overlay body.
     */
    renderDashboard() {
        const projects = this.getAllProjects();
        const count = projects.length;

        return `
        <div style="
            max-width:1200px;margin:0 auto;background:var(--bg-surface,#1a1a2e);
            border-radius:16px;border:1px solid var(--border-color,#2a2a3e);
            overflow:hidden;box-shadow:0 24px 80px rgba(0,0,0,0.6);
        ">
            <!-- Header -->
            <div style="
                padding:24px 28px;border-bottom:1px solid var(--border-color,#2a2a3e);
                display:flex;align-items:center;justify-content:space-between;
                flex-wrap:wrap;gap:16px;background:var(--bg-primary,#0f0f0f);
            ">
                <div style="display:flex;align-items:center;gap:12px;">
                    <h2 style="margin:0;font-size:22px;font-weight:700;color:var(--text-primary,#fff);">
                        我的專案
                    </h2>
                    <span style="
                        background:var(--accent,#6366f1);color:#fff;font-size:12px;
                        padding:2px 10px;border-radius:20px;font-weight:600;
                    ">${count}</span>
                </div>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                    <input type="text" id="dashboardSearch" placeholder="搜尋專案..."
                        value="${this._searchQuery}"
                        style="
                            background:var(--bg-elevated,#252535);border:1px solid var(--border-color,#2a2a3e);
                            color:var(--text-primary,#fff);padding:8px 14px;border-radius:8px;
                            font-size:14px;width:200px;outline:none;font-family:Inter,sans-serif;
                        " />
                    <button data-action="new-project" style="
                        background:var(--accent,#6366f1);color:#fff;border:none;padding:8px 18px;
                        border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;
                        font-family:Inter,sans-serif;transition:background .2s;
                    " onmouseover="this.style.background='var(--accent-hover,#4f46e5)'"
                      onmouseout="this.style.background='var(--accent,#6366f1)'"
                      onclick="AppProjectManager._handleNewProject()">
                        + 新建專案
                    </button>
                    <button data-action="import-project" style="
                        background:var(--bg-elevated,#252535);color:var(--text-primary,#fff);
                        border:1px solid var(--border-color,#2a2a3e);padding:8px 18px;
                        border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;
                        font-family:Inter,sans-serif;
                    " onclick="AppProjectManager._handleImport()">
                        匯入
                    </button>
                    <button data-action="close-dashboard" style="
                        background:transparent;color:var(--text-secondary,#aaa);border:none;
                        padding:8px 12px;font-size:18px;cursor:pointer;
                    " title="關閉" onclick="AppProjectManager.closeDashboard()">✕</button>
                </div>
            </div>

            <!-- Grid / Empty state -->
            <div id="dashboardGrid" style="padding:28px;">
                ${this._renderGridInner()}
            </div>
        </div>`;
    },

    /**
     * Render the inner grid content (used on initial render + search refresh).
     */
    _renderGridInner() {
        let projects = this.getAllProjects();

        // Filter by search query.
        if (this._searchQuery) {
            const q = this._searchQuery;
            projects = projects.filter(p =>
                (p.name || '').toLowerCase().includes(q) ||
                (p.description || '').toLowerCase().includes(q) ||
                (p.framework || '').toLowerCase().includes(q) ||
                (p.type || '').toLowerCase().includes(q)
            );
        }

        if (projects.length === 0 && !this._searchQuery) {
            return this.getEmptyStateHtml();
        }

        if (projects.length === 0) {
            return `<p style="text-align:center;color:var(--text-muted,#666);padding:48px 0;font-size:14px;">
                沒有符合的專案。
            </p>`;
        }

        const cards = projects.map(p => this.renderProjectCard(p)).join('');

        return `<div style="
            display:grid;
            grid-template-columns:repeat(auto-fill,minmax(320px,1fr));
            gap:20px;
        ">${cards}</div>`;
    },

    /**
     * Render a single project card.
     */
    renderProjectCard(project) {
        const isCurrent = project.id === this.currentProjectId;
        const typeColor = this.getTypeColor(project.type);
        const typeLabel = this.getTypeLabel(project.type);

        let githubBadge = '';
        if (project.githubRepo && project.githubRepo.url) {
            githubBadge = `
                <span style="
                    display:inline-flex;align-items:center;gap:4px;
                    background:rgba(110,118,129,0.2);color:#7ee787;
                    font-size:11px;padding:2px 8px;border-radius:4px;margin-left:6px;
                ">🔗 ${project.githubRepo.repo || 'GitHub'}</span>`;
        }

        const descHtml = project.description
            ? `<p style="
                margin:6px 0 0;font-size:13px;color:var(--text-secondary,#aaa);
                line-height:1.5;overflow:hidden;text-overflow:ellipsis;
                display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;
            ">${this._escapeHtml(project.description)}</p>`
            : `<p style="margin:6px 0 0;font-size:13px;color:var(--text-muted,#555);font-style:italic;">
                沒有描述
              </p>`;

        return `
        <div class="project-card" data-project-id="${project.id}" style="
            background:var(--bg-elevated,#252535);border-radius:12px;
            border:1px solid ${isCurrent ? 'var(--accent,#6366f1)' : 'var(--border-color,#2a2a3e)'};
            padding:20px;display:flex;flex-direction:column;gap:8px;
            transition:border-color .2s,transform .2s;cursor:default;position:relative;
        " onmouseover="this.style.transform='translateY(-2px)';this.style.borderColor='var(--accent,#6366f1)'"
          onmouseout="this.style.transform='none';this.style.borderColor='${isCurrent ? 'var(--accent,#6366f1)' : 'var(--border-color,#2a2a3e)'}'">

            ${isCurrent ? `<div style="
                position:absolute;top:12px;right:12px;background:var(--accent,#6366f1);
                color:#fff;font-size:10px;padding:2px 8px;border-radius:4px;font-weight:600;
            ">當前</div>` : ''}

            <!-- Type badge -->
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="
                    background:${typeColor}22;color:${typeColor};font-size:12px;
                    padding:3px 10px;border-radius:6px;font-weight:600;
                ">${typeLabel}</span>
                <span style="
                    background:rgba(255,255,255,0.06);color:var(--text-secondary,#aaa);
                    font-size:11px;padding:2px 8px;border-radius:4px;
                ">${this._escapeHtml(project.framework || 'unknown')}</span>
                ${githubBadge}
            </div>

            <!-- Name (double-click to edit) -->
            <h3 class="project-card-name" data-project-id="${project.id}"
                style="margin:0;font-size:17px;font-weight:700;color:var(--text-primary,#fff);
                       cursor:text;padding:2px 0;"
                title="雙擊重新命名"
                ondblclick="AppProjectManager._startInlineRename('${project.id}', this)">
                ${this._escapeHtml(project.name)}
            </h3>

            ${descHtml}

            <!-- Times -->
            <div style="display:flex;gap:16px;font-size:11px;color:var(--text-muted,#666);margin-top:auto;padding-top:8px;">
                <span title="${project.createdAt}">建立：${this.timeAgo(project.createdAt)}</span>
                <span title="${project.updatedAt}">更新：${this.timeAgo(project.updatedAt)}</span>
            </div>

            <!-- Actions -->
            <div style="display:flex;gap:8px;padding-top:12px;border-top:1px solid var(--border-color,#2a2a3e);margin-top:4px;">
                <button data-action="open-project" data-id="${project.id}" style="
                    flex:1;background:var(--accent,#6366f1);color:#fff;border:none;
                    padding:8px 12px;border-radius:6px;font-size:13px;font-weight:600;
                    cursor:pointer;font-family:Inter,sans-serif;
                " onclick="AppProjectManager.loadProjectData('${project.id}')">開啟</button>
                <button data-action="duplicate-project" data-id="${project.id}" style="
                    background:var(--bg-primary,#0f0f0f);color:var(--text-secondary,#aaa);
                    border:1px solid var(--border-color,#2a2a3e);padding:8px 12px;
                    border-radius:6px;font-size:13px;cursor:pointer;font-family:Inter,sans-serif;
                " title="複製" onclick="AppProjectManager.duplicateProject('${project.id}')">📋</button>
                <button data-action="export-project" data-id="${project.id}" style="
                    background:var(--bg-primary,#0f0f0f);color:var(--text-secondary,#aaa);
                    border:1px solid var(--border-color,#2a2a3e);padding:8px 12px;
                    border-radius:6px;font-size:13px;cursor:pointer;font-family:Inter,sans-serif;
                " title="匯出" onclick="AppProjectManager.exportProject('${project.id}')">💾</button>
                <button data-action="delete-project" data-id="${project.id}" style="
                    background:rgba(239,68,68,0.1);color:#ef4444;border:1px solid rgba(239,68,68,0.3);
                    padding:8px 12px;border-radius:6px;font-size:13px;cursor:pointer;
                    font-family:Inter,sans-serif;
                " title="刪除" onclick="AppProjectManager.deleteProject('${project.id}')">🗑</button>
            </div>
        </div>`;
    },

    /**
     * Inline rename: replace name text with an input field.
     */
    _startInlineRename(projectId, nameEl) {
        const project = this.getProject(projectId);
        if (!project) return;

        const input = document.createElement('input');
        input.type = 'text';
        input.value = project.name;
        input.style.cssText = `
            font-size:17px;font-weight:700;color:var(--text-primary,#fff);
            background:var(--bg-primary,#0f0f0f);border:1px solid var(--accent,#6366f1);
            border-radius:4px;padding:2px 6px;width:100%;outline:none;
            font-family:Inter,sans-serif;
        `;

        nameEl.replaceWith(input);
        input.focus();
        input.select();

        const commit = () => {
            const newName = input.value.trim();
            if (newName && newName !== project.name) {
                this.renameProject(projectId, newName);
            }
            // Re-render dashboard.
            this._renderDashboardBody();
        };

        input.addEventListener('blur', commit);
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
            if (e.key === 'Escape') { this._renderDashboardBody(); }
        });
    },

    /**
     * Empty state when no projects exist.
     */
    getEmptyStateHtml() {
        return `
        <div style="text-align:center;padding:60px 20px;">
            <div style="font-size:64px;margin-bottom:16px;">📦</div>
            <h3 style="color:var(--text-primary,#fff);font-size:20px;margin:0 0 8px;">
                還沒有任何專案
            </h3>
            <p style="color:var(--text-secondary,#aaa);font-size:14px;margin:0 0 24px;">
                建立你的第一個專案，開始使用 AppForge Studio
            </p>
            <button data-action="new-project" style="
                background:var(--accent,#6366f1);color:#fff;border:none;
                padding:12px 32px;border-radius:8px;font-size:15px;font-weight:600;
                cursor:pointer;font-family:Inter,sans-serif;
            " onclick="AppProjectManager._handleNewProject()">+ 新建專案</button>
        </div>`;
    },

    // ── Type helpers ───────────────────────────────────────────────────────

    /**
     * Get a human-readable label with icon for a project type.
     */
    getTypeLabel(type) {
        const labels = {
            'mobile-app': '📱 行動應用',
            'web-app': '🌐 網頁應用',
            'full-stack': '⚡ 全棧應用',
            'api-server': '🔌 API 服務',
            'dashboard': '📊 儀表板',
        };
        return labels[type] || '📦 專案';
    },

    /**
     * Get a color for a project type badge.
     */
    getTypeColor(type) {
        const colors = {
            'mobile-app': '#6366f1',
            'web-app': '#10b981',
            'full-stack': '#f59e0b',
            'api-server': '#06b6d4',
            'dashboard': '#ec4899',
        };
        return colors[type] || '#6b7280';
    },

    /**
     * Relative time display (e.g., "3 分鐘前").
     */
    timeAgo(dateString) {
        if (!dateString) return '未知';
        const date = new Date(dateString);
        const now = new Date();
        const seconds = Math.floor((now - date) / 1000);

        if (seconds < 0) return '剛剛';
        if (seconds < 60) return '剛剛';
        if (seconds < 3600) {
            const m = Math.floor(seconds / 60);
            return `${m} 分鐘前`;
        }
        if (seconds < 86400) {
            const h = Math.floor(seconds / 3600);
            return `${h} 小時前`;
        }
        if (seconds < 604800) {
            const d = Math.floor(seconds / 86400);
            return `${d} 天前`;
        }
        if (seconds < 2592000) {
            const w = Math.floor(seconds / 604800);
            return `${w} 週前`;
        }
        // Fall back to date string.
        return date.toLocaleDateString('zh-TW', { year: 'numeric', month: 'short', day: 'numeric' });
    },

    // ── Persistence ────────────────────────────────────────────────────────

    /**
     * Persist projects metadata array to localStorage.
     */
    _saveMeta() {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.projects));
        } catch (e) {
            console.error('[AppProjectManager] Failed to save meta:', e);
        }
    },

    /**
     * Save full project data to localStorage.
     */
    _saveData(id, data) {
        try {
            localStorage.setItem(this.PROJECT_DATA_PREFIX + id, JSON.stringify(data));
        } catch (e) {
            console.error('[AppProjectManager] Failed to save data for', id, e);
        }
    },

    /**
     * Remove project data from localStorage.
     */
    _deleteData(id) {
        try {
            localStorage.removeItem(this.PROJECT_DATA_PREFIX + id);
        } catch (e) {
            console.error('[AppProjectManager] Failed to delete data for', id, e);
        }
    },

    // ── Event handling ─────────────────────────────────────────────────────

    /**
     * Delegated click handler for overlay action buttons.
     */
    _handleClick(e) {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;

        const action = btn.dataset.action;
        const id = btn.dataset.id;

        switch (action) {
            case 'close-dashboard':
                this.closeDashboard();
                break;
            case 'new-project':
                this._handleNewProject();
                break;
            case 'import-project':
                this._handleImport();
                break;
            case 'open-project':
                if (id) this.loadProjectData(id);
                break;
            case 'duplicate-project':
                if (id) this.duplicateProject(id);
                break;
            case 'export-project':
                if (id) this.exportProject(id);
                break;
            case 'delete-project':
                if (id) this.deleteProject(id);
                break;
        }
    },

    /**
     * Handle "New Project" — delegate to ProjectWizard if available.
     */
    _handleNewProject() {
        this.closeDashboard();
        if (typeof ProjectWizard !== 'undefined' && typeof ProjectWizard.open === 'function') {
            ProjectWizard.open();
        } else if (typeof Studio !== 'undefined' && typeof Studio.openNewProjectWizard === 'function') {
            Studio.openNewProjectWizard();
        } else {
            // Direct create as fallback.
            const id = this.createProject({
                name: 'New Project',
                type: 'mobile-app',
                framework: 'react',
                description: '',
            });
            this.loadProjectData(id);
        }
    },

    /**
     * Handle import — open a file picker for .appforge / .json files.
     */
    _handleImport() {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.appforge,.json,application/json';
        input.style.display = 'none';

        input.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                const result = this.importProject(ev.target.result);
                if (result) {
                    alert('專案匯入成功！');
                }
            };
            reader.readAsText(file);
            document.body.removeChild(input);
        });

        document.body.appendChild(input);
        input.click();
    },

    /**
     * Attach card-level listeners (currently handled via delegation, but
     * kept for future expansion like drag-to-reorder).
     */
    _attachCardListeners() {
        // Card body double-click → open project.
        this.overlay.querySelectorAll('.project-card').forEach(card => {
            card.addEventListener('dblclick', (e) => {
                if (e.target.classList.contains('project-card-name')) return;
                const id = card.dataset.projectId;
                if (id) this.loadProjectData(id);
            });
        });
    },

    // ── Utilities ──────────────────────────────────────────────────────────

    /**
     * Escape HTML special characters to prevent injection.
     */
    _escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },
};

// Expose globally.
if (typeof window !== 'undefined') {
    window.AppProjectManager = AppProjectManager;
}
