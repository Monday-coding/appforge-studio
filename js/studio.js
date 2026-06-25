/* ═══════════════════════════════════════════════════════════════
   AppForge Studio — Main Application Logic
   Drag & drop, properties, screens, theme, export, undo/redo
   ═══════════════════════════════════════════════════════════════ */

const Studio = {
    // ── State ──
    project: null,
    selectedComponentId: null,
    currentView: 'edit',
    currentProjectType: 'mobile-app',
    currentFramework: 'react',
    zoom: 1,
    device: 'iphone15',
    orientation: 'portrait',
    history: [],
    historyIndex: -1,
    maxHistory: 50,
    draggedType: null,
    componentIdCounter: 0,
    screenIdCounter: 0,

    // ── Init ──
    init() {
        // Multi-project: load via AppProjectManager if available
        if (typeof AppProjectManager !== 'undefined') {
            AppProjectManager.init();
            if (AppProjectManager.currentProjectId) {
                this.loadProjectData(AppProjectManager.currentProjectId);
            } else {
                this.project = this.createDefaultProject();
            }
        } else {
            this.loadProject(); // legacy single-project mode
        }
        this.renderPalette();
        this.renderScreenTabs();
        this.renderCanvas();
        this.renderLayers();
        this.renderTheme();
        this.bindEvents();
        this.saveHistory();
        this.updateStatus('就緒');
    },

    // ── Default Project ──
    createDefaultProject() {
        return {
            name: 'My Mobile App',
            theme: {
                primary: '#6366f1',
                secondary: '#818cf8',
                bg: '#ffffff',
                surface: '#f3f4f6',
                text: '#1f2937',
                textSecondary: '#6b7280',
                border: '#e5e7eb',
            },
            screens: [
                {
                    id: 'screen-' + Date.now(),
                    name: 'Home',
                    components: [],
                }
            ],
            currentScreenId: null,
            createdAt: new Date().toISOString(),
        };
    },

    // ── Persistence ──
    loadProject() {
        const saved = localStorage.getItem('appforge_project');
        if (saved) {
            try {
                this.project = JSON.parse(saved);
                if (!this.project.screens || this.project.screens.length === 0) {
                    this.project = this.createDefaultProject();
                }
            } catch (e) {
                this.project = this.createDefaultProject();
            }
        } else {
            this.project = this.createDefaultProject();
        }
        this.project.currentScreenId = this.project.screens[0].id;
    },

    loadProjectData(id) {
        if (typeof AppProjectManager !== 'undefined') {
            const data = AppProjectManager.getProjectData(id);
            if (data) {
                this.project = data;
                this.project.currentScreenId = this.project.screens[0].id;
                // Update UI
                const meta = AppProjectManager.getProject(id);
                if (meta) {
                    const label = document.getElementById('projectNameLabel');
                    if (label) label.textContent = meta.name;
                    const nameInput = document.getElementById('projectName');
                    if (nameInput) nameInput.value = meta.name;
                    const typeSelect = document.getElementById('projectTypeSelect');
                    if (typeSelect) typeSelect.value = meta.type || 'mobile-app';
                }
                return;
            }
        }
        // Fallback
        this.loadProject();
    },

    saveProject() {
        try {
            localStorage.setItem('appforge_project', JSON.stringify(this.project));
            // Also save to multi-project manager
            if (typeof AppProjectManager !== 'undefined' && AppProjectManager.currentProjectId) {
                AppProjectManager.saveCurrentProjectData();
                // Update name label
                const label = document.getElementById('projectNameLabel');
                if (label) label.textContent = this.project.name;
            }
        } catch (e) {
            console.error('Save failed:', e);
        }
    },

    // ── Current Screen Helpers ──
    getCurrentScreen() {
        return this.project.screens.find(s => s.id === this.project.currentScreenId) || this.project.screens[0];
    },

    getComponent(id) {
        const screen = this.getCurrentScreen();
        return screen.components.find(c => c.id === id);
    },

    // ── Unique ID ──
    genId(prefix = 'comp') {
        return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    },

    // ── Render Component Palette ──
    renderPalette() {
        const categories = ['basic', 'layout', 'form', 'media', 'navigation'];
        const catNames = { basic: 'category-basic', layout: 'category-layout', form: 'category-form', media: 'category-media', navigation: 'category-navigation' };

        categories.forEach(cat => {
            const container = document.getElementById(catNames[cat]);
            if (!container) return;
            const comps = getComponentsByCategory(cat);
            container.innerHTML = comps.map(comp => `
                <div class="palette-item" draggable="true" data-type="${comp.type}" title="${comp.description}">
                    <div class="palette-icon">${comp.icon}</div>
                    <div>
                        <div class="palette-label">${comp.label}</div>
                    </div>
                </div>
            `).join('');
        });
    },

    // ── Render Screen Tabs ──
    renderScreenTabs() {
        const container = document.getElementById('screenTabs');
        container.innerHTML = this.project.screens.map(screen => `
            <div class="screen-tab ${screen.id === this.project.currentScreenId ? 'active' : ''}" data-screen-id="${screen.id}">
                <span>${screen.name}</span>
                ${this.project.screens.length > 1 ? `<button class="tab-close" data-action="close-screen" data-screen-id="${screen.id}" title="刪除">✕</button>` : ''}
            </div>
        `).join('');
    },

    // ── Render Canvas (Phone Screen) ──
    renderCanvas() {
        const screen = this.getCurrentScreen();
        const content = document.getElementById('screenContent');
        const frame = document.getElementById('phoneFrame');

        // Device + orientation
        frame.setAttribute('data-device', this.device);
        frame.classList.toggle('landscape', this.orientation === 'landscape');

        // Apply zoom
        const wrapper = document.getElementById('phoneFrameWrapper');
        wrapper.style.transform = `scale(${this.zoom})`;

        // Apply theme
        const phoneScreen = document.getElementById('phoneScreen');
        phoneScreen.style.setProperty('--theme-bg', this.project.theme.bg);
        phoneScreen.style.setProperty('--theme-text', this.project.theme.text);

        // Render components
        if (screen.components.length === 0) {
            content.innerHTML = `
                <div class="empty-state" id="emptyState">
                    <div class="empty-icon">📱</div>
                    <p>從左側拖拽元件到此處開始設計</p>
                    <p class="empty-hint">或點擊元件快速添加</p>
                </div>
            `;
        } else {
            content.innerHTML = screen.components.map(comp => this.renderComponentOnCanvas(comp)).join('');
        }

        // Update status
        document.getElementById('componentCount').textContent = `${screen.components.length} 個元件`;
        document.getElementById('screenInfo').textContent = `畫面: ${screen.name}`;
        document.getElementById('layerCount').textContent = `${screen.components.length} 個元件`;
    },

    renderComponentOnCanvas(comp) {
        const def = getComponent(comp.type);
        if (!def) return '';
        const innerHtml = def.render(comp.props);
        const isSelected = comp.id === this.selectedComponentId;
        return `
            <div class="canvas-component ${isSelected ? 'selected' : ''}" data-id="${comp.id}" data-type="${comp.type}" data-label="${def.label}">
                ${isSelected ? `
                <div class="component-actions">
                    <button data-action="duplicate" data-id="${comp.id}" title="複製">📋</button>
                    <button data-action="move-up" data-id="${comp.id}" title="上移">↑</button>
                    <button data-action="move-down" data-id="${comp.id}" title="下移">↓</button>
                    <button class="danger" data-action="delete" data-id="${comp.id}" title="刪除">🗑</button>
                </div>` : ''}
                ${innerHtml}
            </div>
        `;
    },

    // ── Render Preview ──
    renderPreview() {
        const screen = this.getCurrentScreen();
        const frame = document.getElementById('previewPhoneFrame');
        frame.setAttribute('data-device', this.device);
        frame.classList.toggle('landscape', this.orientation === 'landscape');

        const content = document.getElementById('previewContent');
        content.innerHTML = screen.components.map(comp => {
            const def = getComponent(comp.type);
            return def ? def.render(comp.props) : '';
        }).join('');
    },

    // ── Render Code View ──
    renderCode() {
        const code = CodeGen.generate(this.project, this.currentFramework);
        const highlighted = CodeGen.highlight(code, this.currentFramework);
        document.getElementById('generatedCode').innerHTML = highlighted;
    },

    // ── Render Layers ──
    renderLayers() {
        const screen = this.getCurrentScreen();
        const container = document.getElementById('layersList');

        if (screen.components.length === 0) {
            container.innerHTML = '<div class="no-selection"><p>目前畫面沒有元件</p></div>';
            return;
        }

        container.innerHTML = screen.components.map((comp, idx) => {
            const def = getComponent(comp.type);
            const name = comp.props.title || comp.props.text || comp.props.label || def?.label || comp.type;
            const isSelected = comp.id === this.selectedComponentId;
            return `
                <div class="layer-item ${isSelected ? 'active' : ''}" data-id="${comp.id}">
                    <span class="layer-icon">${def?.icon || '📦'}</span>
                    <span class="layer-name">${this.escapeHtml(name)}</span>
                    <div class="layer-actions">
                        <button data-action="move-up" data-id="${comp.id}" title="上移">↑</button>
                        <button data-action="move-down" data-id="${comp.id}" title="下移">↓</button>
                        <button data-action="duplicate" data-id="${comp.id}" title="複製">📋</button>
                        <button class="danger" data-action="delete" data-id="${comp.id}" title="刪除">🗑</button>
                    </div>
                </div>
            `;
        }).reverse().join('');
    },

    // ── Render Properties Panel ──
    renderProperties() {
        const container = document.getElementById('propertiesContent');
        const nameLabel = document.getElementById('selectedComponentName');

        if (!this.selectedComponentId) {
            container.innerHTML = '<div class="no-selection"><p>選擇一個元件以編輯其屬性</p></div>';
            nameLabel.textContent = '未選取';
            return;
        }

        const comp = this.getComponent(this.selectedComponentId);
        if (!comp) {
            this.selectedComponentId = null;
            this.renderProperties();
            return;
        }

        const def = getComponent(comp.type);
        nameLabel.textContent = `${def.icon} ${def.label}`;

        let html = '';
        for (const group of def.propsSchema) {
            if (group.type === 'spacing') {
                html += this.renderSpacingGroup(comp);
            } else if (group.type === 'margin') {
                html += this.renderMarginGroup(comp);
            } else if (group.props) {
                html += `<div class="prop-group"><div class="prop-group-title">${group.group}</div>`;
                for (const prop of group.props) {
                    html += this.renderPropRow(comp, prop);
                }
                html += `</div>`;
            }
        }

        // Component-level actions
        html += `
            <div class="prop-group">
                <div class="prop-group-title">操作</div>
                <div style="display:flex;gap:6px;">
                    <button class="btn btn-ghost btn-sm" style="flex:1;" data-action="duplicate" data-id="${comp.id}">📋 複製</button>
                    <button class="btn btn-ghost btn-sm" style="flex:1;color:var(--danger);" data-action="delete" data-id="${comp.id}">🗑 刪除</button>
                </div>
            </div>
        `;

        container.innerHTML = html;
    },

    renderPropRow(comp, prop) {
        const value = comp.props[prop.key];
        let input = '';

        switch (prop.type) {
            case 'text':
                input = `<input type="text" class="prop-input" data-prop="${prop.key}" value="${this.escapeAttr(value)}" ${prop.placeholder ? `placeholder="${prop.placeholder}"` : ''}>`;
                break;
            case 'textarea':
                input = `<textarea class="prop-input" data-prop="${prop.key}">${this.escapeHtml(value)}</textarea>`;
                break;
            case 'range':
                input = `<div class="prop-range">
                    <input type="range" min="${prop.min || 0}" max="${prop.max || 100}" step="${prop.step || 1}" value="${value}" data-prop="${prop.key}" class="prop-range-input">
                    <span class="range-value">${value}${prop.unit || ''}</span>
                </div>`;
                break;
            case 'color':
                input = `<div class="prop-color">
                    <input type="color" value="${value}" data-prop="${prop.key}" data-color="true">
                    <input type="text" value="${value}" data-prop="${prop.key}" data-color-text="true">
                </div>`;
                break;
            case 'select':
                input = `<select class="prop-select" data-prop="${prop.key}">
                    ${prop.options.map(o => `<option value="${o.v}" ${o.v === value ? 'selected' : ''}>${o.l}</option>`).join('')}
                </select>`;
                break;
            case 'toggle':
                input = `<label class="toggle-switch" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
                    <input type="checkbox" data-prop="${prop.key}" ${value ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--accent);">
                    <span style="font-size:11px;color:var(--text-secondary);">${value ? '開啟' : '關閉'}</span>
                </label>`;
                break;
            default:
                input = `<input type="text" class="prop-input" data-prop="${prop.key}" value="${this.escapeAttr(value)}">`;
        }

        return `<div class="prop-row"><label>${prop.label}</label>${input}</div>`;
    },

    renderSpacingGroup(comp) {
        const p = comp.props;
        return `
            <div class="prop-group">
                <div class="prop-group-title">間距</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                    <div class="prop-row"><label>上</label><input type="number" class="prop-input" data-prop-path="padding.top" value="${p.padding?.top || 0}"></div>
                    <div class="prop-row"><label>右</label><input type="number" class="prop-input" data-prop-path="padding.right" value="${p.padding?.right || 0}"></div>
                    <div class="prop-row"><label>下</label><input type="number" class="prop-input" data-prop-path="padding.bottom" value="${p.padding?.bottom || 0}"></div>
                    <div class="prop-row"><label>左</label><input type="number" class="prop-input" data-prop-path="padding.left" value="${p.padding?.left || 0}"></div>
                </div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px;">
                    <div class="prop-row"><label>外↑</label><input type="number" class="prop-input" data-prop-path="margin.top" value="${p.margin?.top || 0}"></div>
                    <div class="prop-row"><label>外→</label><input type="number" class="prop-input" data-prop-path="margin.right" value="${p.margin?.right || 0}"></div>
                    <div class="prop-row"><label>外↓</label><input type="number" class="prop-input" data-prop-path="margin.bottom" value="${p.margin?.bottom || 0}"></div>
                    <div class="prop-row"><label>外←</label><input type="number" class="prop-input" data-prop-path="margin.left" value="${p.margin?.left || 0}"></div>
                </div>
            </div>
        `;
    },

    renderMarginGroup(comp) {
        const p = comp.props;
        return `
            <div class="prop-group">
                <div class="prop-group-title">外距</div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
                    <div class="prop-row"><label>上</label><input type="number" class="prop-input" data-prop-path="margin.top" value="${p.margin?.top || 0}"></div>
                    <div class="prop-row"><label>右</label><input type="number" class="prop-input" data-prop-path="margin.right" value="${p.margin?.right || 0}"></div>
                    <div class="prop-row"><label>下</label><input type="number" class="prop-input" data-prop-path="margin.bottom" value="${p.margin?.bottom || 0}"></div>
                    <div class="prop-row"><label>左</label><input type="number" class="prop-input" data-prop-path="margin.left" value="${p.margin?.left || 0}"></div>
                </div>
            </div>
        `;
    },

    // ── Render Theme Panel ──
    renderTheme() {
        const container = document.getElementById('themeContent');
        const t = this.project.theme;
        const presets = [
            { name: 'Indigo', primary: '#6366f1', bg: '#ffffff', text: '#1f2937' },
            { name: 'Ocean', primary: '#0ea5e9', bg: '#f0f9ff', text: '#0c4a6e' },
            { name: 'Forest', primary: '#22c55e', bg: '#f0fdf4', text: '#14532d' },
            { name: 'Sunset', primary: '#f97316', bg: '#fff7ed', text: '#7c2d12' },
            { name: 'Rose', primary: '#e11d48', bg: '#fff1f2', text: '#881337' },
            { name: 'Dark', primary: '#818cf8', bg: '#0f172a', text: '#e2e8f0' },
            { name: 'Mono', primary: '#18181b', bg: '#ffffff', text: '#18181b' },
            { name: 'Purple', primary: '#a855f7', bg: '#faf5ff', text: '#581c87' },
        ];

        container.innerHTML = `
            <div class="theme-color-row">
                <span class="theme-color-label">主色</span>
                <div class="prop-color" style="width:120px;">
                    <input type="color" value="${t.primary}" data-theme-prop="primary">
                    <input type="text" value="${t.primary}" data-theme-prop="primary" data-theme-text="primary">
                </div>
            </div>
            <div class="theme-color-row">
                <span class="theme-color-label">背景</span>
                <div class="prop-color" style="width:120px;">
                    <input type="color" value="${t.bg}" data-theme-prop="bg">
                    <input type="text" value="${t.bg}" data-theme-prop="bg" data-theme-text="bg">
                </div>
            </div>
            <div class="theme-color-row">
                <span class="theme-color-label">文字</span>
                <div class="prop-color" style="width:120px;">
                    <input type="color" value="${t.text}" data-theme-prop="text">
                    <input type="text" value="${t.text}" data-theme-prop="text" data-theme-text="text">
                </div>
            </div>
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-tertiary);margin-top:12px;margin-bottom:6px;">預設主題</div>
            <div class="theme-presets">
                ${presets.map(p => `
                    <div class="theme-preset" data-preset='${JSON.stringify(p)}' title="${p.name}">
                        <div class="theme-preset-color" style="background:${p.bg};"></div>
                        <div class="theme-preset-accent" style="background:${p.primary};"></div>
                    </div>
                `).join('')}
            </div>
        `;
    },

    // ── Component Operations ──
    addComponent(type) {
        const screen = this.getCurrentScreen();
        const props = getDefaultProps(type);
        const comp = {
            id: this.genId(),
            type,
            props,
        };
        screen.components.push(comp);
        this.selectedComponentId = comp.id;
        this.saveHistory();
        this.renderAll();
        this.saveProject();
        this.toast(`${getComponent(type).label} 已添加`, 'success');
    },

    deleteComponent(id) {
        const screen = this.getCurrentScreen();
        screen.components = screen.components.filter(c => c.id !== id);
        if (this.selectedComponentId === id) this.selectedComponentId = null;
        this.saveHistory();
        this.renderAll();
        this.saveProject();
        this.toast('元件已刪除', 'success');
    },

    duplicateComponent(id) {
        const screen = this.getCurrentScreen();
        const comp = screen.components.find(c => c.id === id);
        if (!comp) return;
        const copy = JSON.parse(JSON.stringify(comp));
        copy.id = this.genId();
        const idx = screen.components.findIndex(c => c.id === id);
        screen.components.splice(idx + 1, 0, copy);
        this.selectedComponentId = copy.id;
        this.saveHistory();
        this.renderAll();
        this.saveProject();
        this.toast('已複製元件', 'success');
    },

    moveComponent(id, direction) {
        const screen = this.getCurrentScreen();
        const idx = screen.components.findIndex(c => c.id === id);
        if (idx === -1) return;
        const newIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (newIdx < 0 || newIdx >= screen.components.length) return;
        [screen.components[idx], screen.components[newIdx]] = [screen.components[newIdx], screen.components[idx]];
        this.saveHistory();
        this.renderAll();
        this.saveProject();
    },

    selectComponent(id) {
        this.selectedComponentId = id;
        this.renderCanvas();
        this.renderLayers();
        this.renderProperties();
    },

    updateComponentProp(id, key, value) {
        const comp = this.getComponent(id);
        if (!comp) return;
        comp.props[key] = value;
        this.renderCanvas();
        this.renderLayers();
        this.saveProject();
    },

    updateComponentPropPath(id, path, value) {
        const comp = this.getComponent(id);
        if (!comp) return;
        const keys = path.split('.');
        let obj = comp.props;
        for (let i = 0; i < keys.length - 1; i++) {
            obj = obj[keys[i]];
        }
        obj[keys[keys.length - 1]] = Number(value);
        this.renderCanvas();
        this.saveProject();
    },

    // ── Screen Operations ──
    addScreen() {
        const name = `Screen ${this.project.screens.length + 1}`;
        const screen = {
            id: this.genId('screen'),
            name,
            components: [],
        };
        this.project.screens.push(screen);
        this.project.currentScreenId = screen.id;
        this.selectedComponentId = null;
        this.saveHistory();
        this.renderAll();
        this.saveProject();
        this.toast(`已新增畫面: ${name}`, 'success');
    },

    switchScreen(id) {
        this.project.currentScreenId = id;
        this.selectedComponentId = null;
        this.renderAll();
    },

    deleteScreen(id) {
        if (this.project.screens.length <= 1) {
            this.toast('至少需要保留一個畫面', 'warning');
            return;
        }
        this.project.screens = this.project.screens.filter(s => s.id !== id);
        if (this.project.currentScreenId === id) {
            this.project.currentScreenId = this.project.screens[0].id;
        }
        this.selectedComponentId = null;
        this.saveHistory();
        this.renderAll();
        this.saveProject();
        this.toast('畫面已刪除', 'success');
    },

    renameScreen(id, name) {
        const screen = this.project.screens.find(s => s.id === id);
        if (screen) {
            screen.name = name;
            this.renderScreenTabs();
            this.saveProject();
        }
    },

    // ── Theme Operations ──
    updateTheme(prop, value) {
        this.project.theme[prop] = value;
        this.renderCanvas();
        this.renderTheme();
        this.saveProject();
    },

    applyPreset(preset) {
        this.project.theme.primary = preset.primary;
        this.project.theme.bg = preset.bg;
        this.project.theme.text = preset.text;
        this.renderCanvas();
        this.renderTheme();
        this.saveProject();
        this.toast(`已套用 ${preset.name} 主題`, 'success');
    },

    // ── View Switching ──
    switchView(view) {
        this.currentView = view;

        // Map view names to canvas-view IDs based on project type
        const viewMap = {
            'mobile-app': { edit: 'mobileEditView', preview: 'mobilePreviewView', code: 'mobileCodeView', build: 'buildView' },
            'web-app': { edit: 'webEditView', preview: 'webPreviewView', code: 'webCodeView', build: 'buildView' },
            'full-stack': { edit: 'fullstackView', preview: 'fullstackPreviewView', build: 'buildView' },
            'api-server': { endpoints: 'apiEndpointsView', models: 'apiModelsView', openapi: 'apiOpenAPIView', build: 'buildView' },
            'dashboard': { edit: 'dashboardEditView', preview: 'dashboardPreviewView', code: 'dashboardCodeView', build: 'buildView' },
        };

        const typeViews = viewMap[this.currentProjectType] || viewMap['mobile-app'];
        const viewId = typeViews[view];
        if (!viewId) return;

        document.querySelectorAll('.canvas-view').forEach(v => v.classList.remove('active'));
        const target = document.getElementById(viewId);
        if (target) target.classList.add('active');

        // Update toggle buttons
        document.querySelectorAll('#viewToggle .toggle-btn').forEach(b => b.classList.toggle('active', b.dataset.view === view));

        if (view === 'preview' && this.currentProjectType === 'mobile-app') this.renderPreview();
        if (view === 'code' && this.currentProjectType === 'mobile-app') this.renderCode();
    },

    // ── Zoom ──
    setZoom(zoom) {
        this.zoom = Math.max(0.25, Math.min(2, zoom));
        document.getElementById('zoomValue').textContent = Math.round(this.zoom * 100) + '%';
        const wrapper = document.getElementById('phoneFrameWrapper');
        wrapper.style.transform = `scale(${this.zoom})`;
    },

    // ── History (Undo/Redo) ──
    saveHistory() {
        // Truncate redo history
        this.history = this.history.slice(0, this.historyIndex + 1);
        this.history.push(JSON.stringify(this.project));
        if (this.history.length > this.maxHistory) {
            this.history.shift();
        }
        this.historyIndex = this.history.length - 1;
    },

    undo() {
        if (this.historyIndex <= 0) {
            this.toast('沒有可復原的操作', 'warning');
            return;
        }
        this.historyIndex--;
        this.project = JSON.parse(this.history[this.historyIndex]);
        this.selectedComponentId = null;
        this.renderAll();
        this.saveProject();
        this.toast('已復原', 'success');
    },

    redo() {
        if (this.historyIndex >= this.history.length - 1) {
            this.toast('沒有可重做的操作', 'warning');
            return;
        }
        this.historyIndex++;
        this.project = JSON.parse(this.history[this.historyIndex]);
        this.selectedComponentId = null;
        this.renderAll();
        this.saveProject();
        this.toast('已重做', 'success');
    },

    // ── Export ──
    exportJson() {
        const data = JSON.stringify(this.project, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${this.project.name.replace(/\s+/g, '_')}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.toast('JSON 已匯出', 'success');
    },

    importJson(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (!data.screens) throw new Error('Invalid project file');
                this.project = data;
                this.project.currentScreenId = this.project.screens[0].id;
                this.selectedComponentId = null;
                this.history = [];
                this.historyIndex = -1;
                this.saveHistory();
                this.renderAll();
                this.saveProject();
                this.toast('專案已匯入', 'success');
            } catch (err) {
                this.toast('匯入失敗: 無效的 JSON 檔案', 'error');
            }
        };
        reader.readAsText(file);
    },

    exportCode(framework) {
        const code = CodeGen.generate(this.project, framework);
        const ext = { react: '.jsx', flutter: '.dart', html: '.html', swift: '.swift' }[framework] || '.txt';
        const blob = new Blob([code], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${this.project.name.replace(/\s+/g, '_')}${ext}`;
        a.click();
        URL.revokeObjectURL(url);
        const fwName = { react: 'React Native', flutter: 'Flutter', html: 'HTML', swift: 'SwiftUI' }[framework];
        this.toast(`${fwName} 程式碼已匯出`, 'success');
        this.closeModal();
    },

    // ── Modal ──
    openModal() {
        document.getElementById('modalOverlay').classList.add('active');
    },

    closeModal() {
        document.getElementById('modalOverlay').classList.remove('active');
    },

    // ── Toast ──
    toast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        const icon = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' }[type] || '';
        toast.innerHTML = `<span>${icon}</span><span>${message}</span>`;
        container.appendChild(toast);
        setTimeout(() => {
            toast.classList.add('removing');
            setTimeout(() => toast.remove(), 200);
        }, 2500);
    },

    // ── Status ──
    updateStatus(msg) {
        document.getElementById('statusMessage').textContent = msg;
    },

    // ── Render All ──
    renderAll() {
        this.renderScreenTabs();
        this.renderCanvas();
        this.renderLayers();
        this.renderProperties();
        this.renderTheme();
        if (this.currentView === 'preview') this.renderPreview();
        if (this.currentView === 'code') this.renderCode();
    },

    // ── Clear Canvas ──
    clearCanvas() {
        if (!confirm('確定要清空當前畫面的所有元件嗎？')) return;
        const screen = this.getCurrentScreen();
        screen.components = [];
        this.selectedComponentId = null;
        this.saveHistory();
        this.renderAll();
        this.saveProject();
        this.toast('畫面已清空', 'success');
    },

    // ── Event Binding ──
    bindEvents() {
        // ── Project Dashboard Button ──
        const dashboardBtn = document.getElementById('projectDashboardBtn');
        if (dashboardBtn) {
            dashboardBtn.addEventListener('click', () => {
                if (typeof AppProjectManager !== 'undefined') AppProjectManager.openDashboard();
            });
        }

        // Project name (hidden input, only used programmatically)
        const projectNameInput = document.getElementById('projectName');
        if (projectNameInput) {
            projectNameInput.addEventListener('input', (e) => {
                this.project.name = e.target.value;
                this.saveProject();
            });
        }

        // ── New Project Wizard ──
        const newProjectBtn = document.getElementById('newProjectBtn');
        if (newProjectBtn) {
            newProjectBtn.addEventListener('click', () => {
                if (typeof ProjectWizard !== 'undefined') ProjectWizard.open();
            });
        }

        // ── Project Type Switcher ──
        document.getElementById('projectTypeSelect').addEventListener('change', (e) => {
            const type = e.target.value;
            this.switchProjectType(type);
        });

        // Download ZIP
        const zipBtn = document.getElementById('downloadZipBtn');
        if (zipBtn) {
            zipBtn.addEventListener('click', () => ProjectManager.exportAsZip());
        }

        // Full-stack example cards
        document.querySelectorAll('.fs-example-card[data-prompt]').forEach(card => {
            card.addEventListener('click', () => {
                const prompt = card.dataset.prompt;
                const aiInput = document.getElementById('aiInput');
                if (aiInput) { aiInput.value = prompt; aiInput.dispatchEvent(new Event('input')); }
            });
        });

        // Component palette - drag start
        let palette = document.querySelector('[data-panel="components"]');
        palette.addEventListener('dragstart', (e) => {
            const item = e.target.closest('.palette-item');
            if (item) {
                this.draggedType = item.dataset.type;
                e.dataTransfer.effectAllowed = 'copy';
                item.classList.add('dragging');
            }
        });
        palette.addEventListener('dragend', (e) => {
            const item = e.target.closest('.palette-item');
            if (item) item.classList.remove('dragging');
            this.draggedType = null;
        });

        // Palette click to add
        palette.addEventListener('click', (e) => {
            const item = e.target.closest('.palette-item');
            if (item && !this.draggedType) {
                this.addComponent(item.dataset.type);
            }
        });

        // Component search
        document.getElementById('componentSearch').addEventListener('input', (e) => {
            const q = e.target.value.toLowerCase();
            palette.querySelectorAll('.palette-item').forEach(item => {
                const label = item.querySelector('.palette-label').textContent.toLowerCase();
                const type = item.dataset.type.toLowerCase();
                item.style.display = (label.includes(q) || type.includes(q)) ? '' : 'none';
            });
        });

        // Category collapse
        palette.addEventListener('click', (e) => {
            const header = e.target.closest('.category-header');
            if (header) {
                header.parentElement.classList.toggle('collapsed');
            }
        });

        // Canvas drop zone
        const screenContent = document.getElementById('screenContent');
        screenContent.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            screenContent.classList.add('drag-over');
        });
        screenContent.addEventListener('dragleave', (e) => {
            if (e.target === screenContent) {
                screenContent.classList.remove('drag-over');
            }
        });
        screenContent.addEventListener('drop', (e) => {
            e.preventDefault();
            screenContent.classList.remove('drag-over');
            if (this.draggedType) {
                this.addComponent(this.draggedType);
                this.draggedType = null;
            }
        });

        // Canvas component click/select
        screenContent.addEventListener('click', (e) => {
            // Check for action buttons first
            const actionBtn = e.target.closest('[data-action]');
            if (actionBtn) {
                e.stopPropagation();
                const action = actionBtn.dataset.action;
                const id = actionBtn.dataset.id;
                if (action === 'delete') this.deleteComponent(id);
                else if (action === 'duplicate') this.duplicateComponent(id);
                else if (action === 'move-up') this.moveComponent(id, 'up');
                else if (action === 'move-down') this.moveComponent(id, 'down');
                return;
            }

            const compEl = e.target.closest('.canvas-component');
            if (compEl) {
                this.selectComponent(compEl.dataset.id);
            } else if (e.target === screenContent || e.target.closest('.empty-state')) {
                this.selectedComponentId = null;
                this.renderCanvas();
                this.renderProperties();
            }
        });

        // Layers click
        const layersList = document.getElementById('layersList');
        layersList.addEventListener('click', (e) => {
            const actionBtn = e.target.closest('[data-action]');
            if (actionBtn) {
                e.stopPropagation();
                const action = actionBtn.dataset.action;
                const id = actionBtn.dataset.id;
                if (action === 'delete') this.deleteComponent(id);
                else if (action === 'duplicate') this.duplicateComponent(id);
                else if (action === 'move-up') this.moveComponent(id, 'up');
                else if (action === 'move-down') this.moveComponent(id, 'down');
                return;
            }
            const layerItem = e.target.closest('.layer-item');
            if (layerItem) {
                this.selectComponent(layerItem.dataset.id);
            }
        });

        // Properties panel - live edit
        const propsContent = document.getElementById('propertiesContent');
        propsContent.addEventListener('input', (e) => {
            if (!this.selectedComponentId) return;
            const target = e.target;

            // Handle prop-path (nested like padding.top)
            if (target.dataset.propPath) {
                this.updateComponentPropPath(this.selectedComponentId, target.dataset.propPath, target.value);
                return;
            }

            const key = target.dataset.prop;
            if (!key) return;

            let value;
            if (target.type === 'checkbox') {
                value = target.checked;
            } else if (target.type === 'range') {
                value = parseFloat(target.value);
                // Update range display
                const display = target.parentElement.querySelector('.range-value');
                if (display) {
                    const unit = target.dataset.unit || '';
                    const schema = this.findPropSchema(this.getComponent(this.selectedComponentId).type, key);
                    display.textContent = value + (schema?.unit || '');
                }
            } else if (target.type === 'number') {
                value = parseFloat(target.value) || 0;
            } else if (target.dataset.color === 'true') {
                value = target.value;
                // Sync text input
                const textInput = propsContent.querySelector(`[data-color-text="true"][data-prop="${key}"]`);
                if (textInput) textInput.value = value;
            } else if (target.dataset.colorText === 'true') {
                value = target.value;
                // Sync color input
                const colorInput = propsContent.querySelector(`[data-color="true"][data-prop="${key}"]`);
                if (colorInput && /^#[0-9a-fA-F]{6}$/.test(value)) colorInput.value = value;
            } else {
                value = target.value;
            }

            this.updateComponentProp(this.selectedComponentId, key, value);
        });

        // Properties panel - action buttons
        propsContent.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-action]');
            if (btn) {
                const action = btn.dataset.action;
                const id = btn.dataset.id;
                if (action === 'delete') this.deleteComponent(id);
                else if (action === 'duplicate') this.duplicateComponent(id);
            }
        });

        // Theme panel
        const themeContent = document.getElementById('themeContent');
        themeContent.addEventListener('input', (e) => {
            const target = e.target;
            if (target.dataset.themeProp) {
                const prop = target.dataset.themeProp;
                let value = target.value;
                if (target.dataset.themeText === 'true') {
                    if (!/^#[0-9a-fA-F]{6}$/.test(value)) return;
                }
                this.updateTheme(prop, value);
                // Sync
                if (target.dataset.themeText !== 'true') {
                    const textInput = themeContent.querySelector(`[data-theme-text="${prop}"]`);
                    if (textInput) textInput.value = value;
                } else {
                    const colorInput = themeContent.querySelector(`[type="color"][data-theme-prop="${prop}"]`);
                    if (colorInput) colorInput.value = value;
                }
            }
        });

        themeContent.addEventListener('click', (e) => {
            const preset = e.target.closest('.theme-preset');
            if (preset) {
                this.applyPreset(JSON.parse(preset.dataset.preset));
            }
        });

        // Screen tabs
        document.getElementById('screenTabs').addEventListener('click', (e) => {
            const closeBtn = e.target.closest('[data-action="close-screen"]');
            if (closeBtn) {
                e.stopPropagation();
                this.deleteScreen(closeBtn.dataset.screenId);
                return;
            }
            const tab = e.target.closest('.screen-tab');
            if (tab) {
                this.switchScreen(tab.dataset.screenId);
            }
        });

        // Screen tab double-click to rename
        document.getElementById('screenTabs').addEventListener('dblclick', (e) => {
            const tab = e.target.closest('.screen-tab');
            if (!tab) return;
            const screen = this.project.screens.find(s => s.id === tab.dataset.screenId);
            if (!screen) return;
            const name = prompt('畫面名稱:', screen.name);
            if (name && name.trim()) {
                this.renameScreen(screen.id, name.trim());
            }
        });

        // Add screen button
        document.getElementById('addScreenBtn').addEventListener('click', () => this.addScreen());

        // View toggle
        document.getElementById('viewToggle').addEventListener('click', (e) => {
            const btn = e.target.closest('.toggle-btn');
            if (btn) this.switchView(btn.dataset.view);
        });

        // Framework toggle (code view)
        document.getElementById('frameworkToggle').addEventListener('click', (e) => {
            const btn = e.target.closest('.fw-btn');
            if (btn) {
                this.currentFramework = btn.dataset.fw;
                document.querySelectorAll('.fw-btn').forEach(b => b.classList.toggle('active', b === btn));
                this.renderCode();
            }
        });

        // Copy code
        document.getElementById('copyCodeBtn').addEventListener('click', () => {
            const code = CodeGen.generate(this.project, this.currentFramework);
            navigator.clipboard.writeText(code).then(() => {
                this.toast('程式碼已複製', 'success');
            }).catch(() => {
                this.toast('複製失敗', 'error');
            });
        });

        // Download code
        document.getElementById('downloadCodeBtn').addEventListener('click', () => {
            this.exportCode(this.currentFramework);
        });

        // Device select
        document.getElementById('deviceSelect').addEventListener('change', (e) => {
            this.device = e.target.value;
            this.renderCanvas();
            if (this.currentView === 'preview') this.renderPreview();
        });

        // Orientation
        document.querySelectorAll('.orient-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.orient-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.orientation = btn.dataset.orient;
                this.renderCanvas();
                if (this.currentView === 'preview') this.renderPreview();
            });
        });

        // Zoom
        document.getElementById('zoomIn').addEventListener('click', () => this.setZoom(this.zoom + 0.1));
        document.getElementById('zoomOut').addEventListener('click', () => this.setZoom(this.zoom - 0.1));
        document.getElementById('zoomFit').addEventListener('click', () => this.setZoom(1));

        // Clear canvas
        document.getElementById('clearCanvasBtn').addEventListener('click', () => this.clearCanvas());

        // Undo/Redo
        document.getElementById('undoBtn').addEventListener('click', () => this.undo());
        document.getElementById('redoBtn').addEventListener('click', () => this.redo());

        // Export JSON
        document.getElementById('exportJsonBtn').addEventListener('click', () => this.exportJson());

        // Import
        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('fileInput').click();
        });
        document.getElementById('fileInput').addEventListener('change', (e) => {
            if (e.target.files[0]) {
                this.importJson(e.target.files[0]);
                e.target.value = '';
            }
        });

        // Export code button (modal)
        document.getElementById('exportCodeBtn').addEventListener('click', () => this.openModal());

        // Modal export options
        document.getElementById('exportModal').addEventListener('click', (e) => {
            const option = e.target.closest('.export-option');
            if (option) {
                this.exportCode(option.dataset.export);
            }
        });

        // Modal close
        document.querySelectorAll('[data-close-modal]').forEach(btn => {
            btn.addEventListener('click', () => this.closeModal());
        });
        document.getElementById('modalOverlay').addEventListener('click', (e) => {
            if (e.target === document.getElementById('modalOverlay')) this.closeModal();
        });

        // Restart preview
        document.getElementById('restartPreviewBtn').addEventListener('click', () => {
            this.renderPreview();
            this.toast('預覽已重整', 'success');
        });

        // Expand/collapse theme
        document.getElementById('expandTheme').addEventListener('click', () => {
            const content = document.getElementById('themeContent');
            content.style.display = content.style.display === 'none' ? '' : 'none';
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Don't trigger when typing in inputs
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
                if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                    // Allow undo in text inputs only for the history
                }
                return;
            }

            if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
                e.preventDefault();
                if (e.shiftKey) this.redo();
                else this.undo();
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
                e.preventDefault();
                this.redo();
            } else if ((e.ctrlKey || e.metaKey) && e.key === 'd' && this.selectedComponentId) {
                e.preventDefault();
                this.duplicateComponent(this.selectedComponentId);
            } else if (e.key === 'Delete' || e.key === 'Backspace') {
                if (this.selectedComponentId) {
                    e.preventDefault();
                    this.deleteComponent(this.selectedComponentId);
                }
            } else if (e.key === 'Escape') {
                this.selectedComponentId = null;
                this.renderCanvas();
                this.renderProperties();
                this.closeModal();
            }
        });

        // Auto-save on changes (debounced)
        let saveTimeout;
        const autoSave = () => {
            clearTimeout(saveTimeout);
            saveTimeout = setTimeout(() => this.saveProject(), 1000);
        };
        document.addEventListener('input', autoSave);
    },

    // ── Helpers ──
    findPropSchema(type, key) {
        const def = getComponent(type);
        if (!def) return null;
        for (const group of def.propsSchema) {
            if (group.props) {
                for (const p of group.props) {
                    if (p.key === key) return p;
                }
            }
        }
        return null;
    },

    escapeHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    },

    escapeAttr(s) {
        return String(s || '').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    },

    // ════════════════════════════════════════
    // AI GENERATION FEATURES
    // ════════════════════════════════════════

    aiMode: 'replace',  // 'replace' or 'append'

    initAI() {
        AIGenerator.loadConfig();
        this.updateAIProviderBadge();
        this.bindAIEvents();
    },

    updateAIProviderBadge() {
        const badge = document.getElementById('aiProviderBadge');
        const provider = AIGenerator.config.provider;
        badge.textContent = provider === 'dgx' ? 'DGX' : 'CUSTOM';
        badge.className = `ai-provider-badge ${provider === 'dgx' ? 'dgx' : ''}`;
    },

    bindAIEvents() {
        // Sidebar tab switching — use event delegation for dynamic tabs
        const sidebarTabs = document.getElementById('sidebarTabs');
        sidebarTabs.addEventListener('click', (e) => {
            const tab = e.target.closest('.sidebar-tab');
            if (!tab) return;
            const target = tab.dataset.sidebarTab;
            this.switchSidebarTab(target);
        });

        // Quick prompts
        document.querySelectorAll('.ai-quick-prompt').forEach(btn => {
            btn.addEventListener('click', () => {
                const prompt = btn.dataset.prompt;
                document.getElementById('aiInput').value = prompt;
                this.handleAISend();
            });
        });

        // Send button
        document.getElementById('aiSendBtn').addEventListener('click', () => this.handleAISend());

        // Enter to send (Shift+Enter for newline)
        document.getElementById('aiInput').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.handleAISend();
            }
        });

        // Auto-resize textarea
        document.getElementById('aiInput').addEventListener('input', (e) => {
            e.target.style.height = 'auto';
            e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
        });

        // AI mode toggle
        document.querySelectorAll('.ai-mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.ai-mode-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.aiMode = btn.dataset.aimode;
            });
        });

        // Settings button
        document.getElementById('aiSettingsBtn').addEventListener('click', () => this.openAISettings());

        // Settings modal events
        this.bindAISettingsEvents();
    },

    async handleAISend() {
        const input = document.getElementById('aiInput');
        const prompt = input.value.trim();
        if (!prompt) return;

        // Hide welcome
        const welcome = document.getElementById('aiWelcome');
        if (welcome) welcome.style.display = 'none';

        // Add user message
        this.addAIMessage('user', prompt);

        // Clear input
        input.value = '';
        input.style.height = 'auto';

        // Show loading
        const loadingId = this.addAILoading();

        // Update send button
        const sendBtn = document.getElementById('aiSendBtn');
        sendBtn.classList.add('stop');
        sendBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
        sendBtn.onclick = () => AIGenerator.cancel();

        try {
            // Stream callback — show partial output
            const streamPreview = this.addAIMessage('assistant', '', true);

            const result = await AIGenerator.generate(prompt, (partial, done) => {
                if (streamPreview) {
                    streamPreview.innerHTML = `<div class="msg-label">生成中...</div><div class="ai-stream-preview">${this.escapeHtml(partial.substring(0, 500))}${partial.length > 500 ? '...' : ''}</div>`;
                }
            });

            // Remove loading
            this.removeAIMessage(loadingId);

            // Remove streaming preview message
            if (streamPreview) streamPreview.remove();

            // Apply result to studio
            AIGenerator.applyToStudio(result, this.aiMode);

            // Show success message
            const screenCount = result.screens.length;
            const totalComps = result.screens.reduce((sum, s) => sum + s.components.length, 0);
            const actionText = result.instructions || `已生成 ${screenCount} 個畫面、${totalComps} 個元件`;
            this.addAIMessage('assistant', `✅ ${actionText}`);

            this.toast(`AI 已生成 ${totalComps} 個元件`, 'success');

        } catch (err) {
            this.removeAIMessage(loadingId);
            this.addAIMessage('error', `❌ ${err.message}`);
            this.toast(`AI 生成失敗: ${err.message}`, 'error');
        } finally {
            // Restore send button
            sendBtn.classList.remove('stop');
            sendBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>';
            sendBtn.onclick = () => this.handleAISend();
        }
    },

    addAIMessage(role, content, isStreaming = false) {
        const chat = document.getElementById('aiChat');
        const msg = document.createElement('div');
        msg.className = `ai-message ${role}`;
        const label = role === 'user' ? '你' : role === 'assistant' ? 'AI' : '系統';
        if (role === 'user') {
            msg.innerHTML = this.escapeHtml(content);
        } else if (role === 'error') {
            msg.innerHTML = content;
        } else {
            msg.innerHTML = `<div class="msg-label">${label}</div>${this.escapeHtml(content)}`;
        }
        msg._id = 'msg-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
        chat.appendChild(msg);
        chat.scrollTop = chat.scrollHeight;
        return msg;
    },

    addAILoading() {
        const chat = document.getElementById('aiChat');
        const msg = document.createElement('div');
        msg.className = 'ai-message assistant';
        msg._id = 'loading-' + Date.now();
        msg.innerHTML = `<div class="ai-loading"><div class="ai-loading-dot"></div><div class="ai-loading-dot"></div><div class="ai-loading-dot"></div></div>`;
        chat.appendChild(msg);
        chat.scrollTop = chat.scrollHeight;
        return msg._id;
    },

    removeAIMessage(id) {
        const chat = document.getElementById('aiChat');
        if (!chat) return;
        for (const msg of chat.children) {
            if (msg._id === id) { msg.remove(); return; }
        }
    },

    // ── AI Settings Modal ──
    openAISettings() {
        // Populate fields with current config
        const c = AIGenerator.config;
        document.getElementById('dgxBaseUrl').value = c.dgx.baseUrl;
        document.getElementById('dgxModel').value = c.dgx.model;
        document.getElementById('dgxApiKey').value = c.dgx.apiKey;
        document.getElementById('customBaseUrl').value = c.custom.baseUrl;
        document.getElementById('customModel').value = c.custom.model;
        document.getElementById('customApiKey').value = c.custom.apiKey;

        // Show correct config block
        this.updateProviderSelection(c.provider);

        document.getElementById('aiSettingsModal').classList.add('active');
    },

    bindAISettingsEvents() {
        // Provider card selection
        document.querySelectorAll('.ai-provider-card').forEach(card => {
            card.addEventListener('click', () => {
                this.updateProviderSelection(card.dataset.provider);
            });
        });

        // Save
        document.getElementById('aiSaveConfigBtn').addEventListener('click', () => {
            const activeProvider = document.querySelector('.ai-provider-card.active').dataset.provider;
            AIGenerator.config.provider = activeProvider;
            AIGenerator.config.dgx.baseUrl = document.getElementById('dgxBaseUrl').value || AIGenerator.config.dgx.baseUrl;
            AIGenerator.config.dgx.model = document.getElementById('dgxModel').value || AIGenerator.config.dgx.model;
            AIGenerator.config.dgx.apiKey = document.getElementById('dgxApiKey').value || AIGenerator.config.dgx.apiKey;
            AIGenerator.config.custom.baseUrl = document.getElementById('customBaseUrl').value;
            AIGenerator.config.custom.model = document.getElementById('customModel').value;
            AIGenerator.config.custom.apiKey = document.getElementById('customApiKey').value;

            AIGenerator.saveConfig();
            this.updateAIProviderBadge();
            this.closeAISettings();
            this.toast('AI 設定已儲存', 'success');
        });

        // Test connection
        document.getElementById('aiTestBtn').addEventListener('click', async () => {
            const result = document.getElementById('aiTestResult');
            result.className = 'ai-test-result show';
            result.textContent = '⏳ 測試中...';
            result.style.background = 'var(--warning-light)';
            result.style.color = 'var(--warning)';

            // Save current form values before testing
            const activeProvider = document.querySelector('.ai-provider-card.active').dataset.provider;
            AIGenerator.config.provider = activeProvider;
            AIGenerator.config.dgx.baseUrl = document.getElementById('dgxBaseUrl').value || AIGenerator.config.dgx.baseUrl;
            AIGenerator.config.dgx.model = document.getElementById('dgxModel').value || AIGenerator.config.dgx.model;
            AIGenerator.config.dgx.apiKey = document.getElementById('dgxApiKey').value || AIGenerator.config.dgx.apiKey;
            AIGenerator.config.custom.baseUrl = document.getElementById('customBaseUrl').value;
            AIGenerator.config.custom.model = document.getElementById('customModel').value;
            AIGenerator.config.custom.apiKey = document.getElementById('customApiKey').value;

            const test = await AIGenerator.testConnection();
            if (test.ok) {
                result.className = 'ai-test-result show ok';
                const modelList = test.models.length > 0 ? test.models.join(', ') : 'N/A';
                result.innerHTML = `✅ 連線成功！<br>可用模型: ${this.escapeHtml(modelList)}<br>當前模型: ${test.current}`;
            } else {
                result.className = 'ai-test-result show fail';
                result.innerHTML = `❌ 連線失敗: ${this.escapeHtml(test.error)}`;
            }
        });

        // Close modal
        document.querySelectorAll('#aiSettingsModal [data-close-modal]').forEach(btn => {
            btn.addEventListener('click', () => this.closeAISettings());
        });
        document.getElementById('aiSettingsModal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('aiSettingsModal')) this.closeAISettings();
        });
    },

    updateProviderSelection(provider) {
        document.querySelectorAll('.ai-provider-card').forEach(c => {
            c.classList.toggle('active', c.dataset.provider === provider);
        });
        document.getElementById('dgxConfigBlock').style.display = provider === 'dgx' ? '' : 'none';
        document.getElementById('customConfigBlock').style.display = provider === 'custom' ? '' : 'none';
    },

    closeAISettings() {
        document.getElementById('aiSettingsModal').classList.remove('active');
        document.getElementById('aiTestResult').className = 'ai-test-result';
    },

    // ── Project Type Switching ──
    switchProjectType(type) {
        this.currentProjectType = type;
        const workspace = document.querySelector('.workspace');
        workspace.dataset.projectType = type;

        // ── Update type selector ──
        const typeSelect = document.getElementById('projectTypeSelect');
        if (typeSelect) typeSelect.value = type;

        // ── Build view toggle buttons per type ──
        const viewToggle = document.getElementById('viewToggle');
        const toggleConfigs = {
            'mobile-app': [{view:'edit',label:'編輯'},{view:'preview',label:'預覽'},{view:'code',label:'程式碼'},{view:'build',label:'🔨 Build'}],
            'web-app': [{view:'edit',label:'編輯'},{view:'preview',label:'預覽'},{view:'code',label:'程式碼'},{view:'build',label:'🔨 Build'}],
            'full-stack': [{view:'edit',label:'編輯器'},{view:'preview',label:'預覽'},{view:'build',label:'🔨 Build'}],
            'api-server': [{view:'endpoints',label:'端點'},{view:'models',label:'模型'},{view:'openapi',label:'OpenAPI'},{view:'build',label:'🔨 Build'}],
            'dashboard': [{view:'edit',label:'編輯'},{view:'preview',label:'預覽'},{view:'code',label:'程式碼'},{view:'build',label:'🔨 Build'}],
        };
        const config = toggleConfigs[type] || toggleConfigs['mobile-app'];
        viewToggle.innerHTML = config.map((c, i) => `<button class="toggle-btn${i===0?' active':''}" data-view="${c.view}">${c.label}</button>`).join('');

        // ── Show/hide ZIP button ──
        const zipBtn = document.getElementById('downloadZipBtn');
        if (zipBtn) zipBtn.style.display = (type === 'full-stack' || type === 'api-server') ? '' : 'none';

        // ── Build sidebar tabs per type ──
        const sidebarTabs = document.getElementById('sidebarTabs');
        const tabConfigs = {
            'mobile-app': [{panel:'components',label:'📦 元件庫'},{panel:'ai',label:'🤖 AI'}],
            'web-app': [{panel:'components',label:'📦 元件庫'},{panel:'ai',label:'🤖 AI'}],
            'full-stack': [{panel:'ai',label:'🤖 AI 助手'}],
            'api-server': [{panel:'tools',label:'🔧 工具箱'}],
            'dashboard': [{panel:'widgets',label:'📊 Widgets'}],
        };
        const tabs = tabConfigs[type] || tabConfigs['mobile-app'];
        sidebarTabs.innerHTML = tabs.map((t, i) => `<button class="sidebar-tab${i===0?' active':''}" data-sidebar-tab="${t.panel}">${t.label}</button>`).join('');

        // Switch to first panel
        this.switchSidebarTab(tabs[0].panel);

        // ── Switch to default view for this type ──
        this.switchView(config[0].view);

        // ── Initialize type-specific modules ──
        if (type === 'web-app' && typeof WebApp !== 'undefined' && !WebApp._initialized) {
            WebApp.init(); WebApp._initialized = true;
        }
        if (type === 'dashboard' && typeof DashboardApp !== 'undefined' && !DashboardApp._initialized) {
            DashboardApp.init(); DashboardApp._initialized = true;
        }
        if (type === 'api-server' && typeof APIServer !== 'undefined' && !APIServer._initialized) {
            APIServer.init(); APIServer._initialized = true;
        }

        // ── Update project name placeholder ──
        const nameInput = document.getElementById('projectName');
        if (nameInput) {
            const nameHints = { 'mobile-app':'My Mobile App', 'web-app':'My Web App', 'full-stack':'My Full Stack', 'api-server':'My API', 'dashboard':'My Dashboard' };
            // Only auto-set if it matches a hint from another type (default name)
            const allHints = Object.values(nameHints);
            if (allHints.includes(nameInput.value)) nameInput.value = nameHints[type] || 'My Project';
        }

        this.toast('已切換為 ' + this.getProjectTypeLabel(type), 'success');
    },

    // ── Sidebar Tab Switching (type-aware) ──
    switchSidebarTab(panelName) {
        document.querySelectorAll('#leftSidebar > .sidebar-panel').forEach(p => { p.style.display = 'none'; });
        document.querySelectorAll(`#leftSidebar > .sidebar-panel[data-panel="${panelName}"]`).forEach(p => {
            const forAttr = (p.dataset.for || '').split(',');
            if (forAttr.includes(this.currentProjectType)) p.style.display = 'flex';
        });
        // Update active tab
        document.querySelectorAll('.sidebar-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll(`.sidebar-tab[data-sidebar-tab="${panelName}"]`).forEach(t => t.classList.add('active'));
    },

    getProjectTypeLabel(type) {
        const labels = {
            'mobile-app': '📱 Mobile App',
            'web-app': '🌐 Web App',
            'full-stack': '🚀 Full Stack',
            'api-server': '🔗 API Server',
            'dashboard': '📊 Dashboard',
        };
        return labels[type] || type;
    },

    updateAIPromptsForType(type) {
        // Future: swap quick prompts based on project type
        const promptsContainer = document.querySelector('.ai-quick-prompts');
        if (promptsContainer) promptsContainer.dataset.type = type;
    },

    // ── Called by ProjectWizard after project creation ──
    onProjectCreated(config) {
        // Update project name
        const nameInput = document.getElementById('projectName');
        if (nameInput) nameInput.value = config.name;

        // Switch to correct project type
        document.getElementById('projectTypeSelect').value = config.type;
        this.switchProjectType(config.type);

        // Store SDLC config for later reference
        this.projectConfig = config;

        // If GitHub repo was created, show toast
        if (config.githubRepoUrl) {
            this.toast('GitHub repo 已建立: ' + config.githubRepoUrl, 'success');
        }

        // If SDLC issues were created, show info
        if (config.sdlcIssuesCreated) {
            this.toast(`已建立 ${config.sdlcIssuesCreated} 個 SDLC Issues`, 'success');
        }

        // Save project
        this.saveProject();

        this.toast('專案「' + config.name + '」已建立！', 'success');
        this.updateStatus('專案已建立');
    },
};

// ── Bootstrap ──
document.addEventListener('DOMContentLoaded', () => {
    Studio.init();
    Studio.initAI();
    BuildAPI.init();
    ProjectManager.init();
    AIFullStack.init();
    ProjectWizard.init();
    SDLCGitHub.restore();
});
