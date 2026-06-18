/* ═══════════════════════════════════════════════════════════════
   API Server Designer — API 端點設計器
   ═══════════════════════════════════════════════════════════════ */
const APIServer = {
    endpoints: [],
    models: [],
    selectedEndpoint: null,
    selectedModel: null,
    currentFilter: 'all',

    init() {
        this.renderEndpointList();
        this.renderModelList();
        this.bindEvents();
    },

    // ── Endpoints ──
    addEndpoint(method = 'GET', path = '/api/v1/resource') {
        const ep = {
            id: 'ep-' + Date.now(),
            method, path,
            description: '',
            tags: '',
            queryParams: '',
            reqBody: '',
            resSuccess: '{\n  "success": true,\n  "data": null\n}',
            resError: '{\n  "success": false,\n  "error": "Not found"\n}',
            authType: 'none',
            rateLimit: ''
        };
        this.endpoints.push(ep);
        this.selectedEndpoint = ep.id;
        this.renderEndpointList();
        this.showEndpointDetail(ep);
        this.updateStats();
    },

    removeEndpoint(id) {
        this.endpoints = this.endpoints.filter(e => e.id !== id);
        if (this.selectedEndpoint === id) this.selectedEndpoint = null;
        this.renderEndpointList();
        this.showEndpointDetail(null);
        this.updateStats();
    },

    updateEndpoint(id, field, value) {
        const ep = this.endpoints.find(e => e.id === id);
        if (ep) { ep[field] = value; if (field === 'method' || field === 'path') this.renderEndpointList(); }
    },

    renderEndpointList() {
        const list = document.getElementById('apiEndpointList');
        if (!list) return;
        const filtered = this.currentFilter === 'all'
            ? this.endpoints
            : this.endpoints.filter(e => e.method === this.currentFilter);

        if (filtered.length === 0) {
            list.innerHTML = '<div class="api-list-empty"><div style="text-align:center;padding:24px;"><div style="font-size:32px;margin-bottom:8px;">🔗</div><p style="color:var(--text-secondary);font-size:13px;">尚未建立任何端點</p><p style="color:var(--text-secondary);font-size:12px;">點擊「新增」或使用 AI 生成</p></div></div>';
            return;
        }
        list.innerHTML = filtered.map(ep => `
            <div class="api-endpoint-item ${ep.id === this.selectedEndpoint ? 'active' : ''}" data-id="${ep.id}">
                <span class="api-method-badge ${ep.method}">${ep.method}</span>
                <span class="api-endpoint-path">${ep.path}</span>
                <span class="api-endpoint-desc">${ep.description || ''}</span>
            </div>
        `).join('');

        list.querySelectorAll('.api-endpoint-item').forEach(item => {
            item.addEventListener('click', () => {
                const ep = this.endpoints.find(e => e.id === item.dataset.id);
                if (ep) { this.selectedEndpoint = ep.id; this.renderEndpointList(); this.showEndpointDetail(ep); }
            });
        });
    },

    showEndpointDetail(ep) {
        const empty = document.getElementById('apiDetailEmpty');
        const form = document.getElementById('apiDetailForm');
        if (!ep) { empty.style.display = 'flex'; form.style.display = 'none'; return; }
        empty.style.display = 'none'; form.style.display = 'flex';

        document.getElementById('apiMethod').value = ep.method;
        document.getElementById('apiPath').value = ep.path;
        document.getElementById('apiDescription').value = ep.description || '';
        document.getElementById('apiTags').value = ep.tags || '';
        document.getElementById('apiQueryParams').value = ep.queryParams || '';
        document.getElementById('apiReqBody').value = ep.reqBody || '';
        document.getElementById('apiResSuccess').value = ep.resSuccess || '';
        document.getElementById('apiResError').value = ep.resError || '';
        document.getElementById('apiAuthType').value = ep.authType || 'none';
        document.getElementById('apiRateLimit').value = ep.rateLimit || '';

        // Show first tab
        document.querySelectorAll('.api-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.api-tab-content').forEach(c => c.classList.remove('active'));
        document.querySelector('.api-tab[data-aptab="general"]').classList.add('active');
        document.querySelector('.api-tab-content[data-aptab="general"]').classList.add('active');
    },

    // ── Models ──
    addModel(name = 'Model') {
        const model = {
            id: 'model-' + Date.now(),
            name,
            fields: [
                { name: 'id', type: 'integer' },
                { name: 'created_at', type: 'datetime' },
                { name: 'updated_at', type: 'datetime' }
            ]
        };
        this.models.push(model);
        this.selectedModel = model.id;
        this.renderModelList();
        this.showModelDetail(model);
        this.updateStats();
    },

    removeModel(id) {
        this.models = this.models.filter(m => m.id !== id);
        if (this.selectedModel === id) this.selectedModel = null;
        this.renderModelList();
        this.showModelDetail(null);
        this.updateStats();
    },

    renderModelList() {
        const list = document.getElementById('apiModelList');
        if (!list) return;
        if (this.models.length === 0) {
            list.innerHTML = '<div class="api-list-empty"><div style="text-align:center;padding:24px;"><div style="font-size:32px;margin-bottom:8px;">🗄️</div><p style="color:var(--text-secondary);font-size:13px;">尚未建立任何模型</p></div></div>';
            return;
        }
        list.innerHTML = this.models.map(m => `
            <div class="api-endpoint-item ${m.id === this.selectedModel ? 'active' : ''}" data-id="${m.id}">
                <span style="font-size:16px;">🗄️</span>
                <span class="api-endpoint-path">${m.name}</span>
                <span class="api-endpoint-desc">${m.fields.length} fields</span>
            </div>
        `).join('');

        list.querySelectorAll('.api-endpoint-item').forEach(item => {
            item.addEventListener('click', () => {
                const model = this.models.find(m => m.id === item.dataset.id);
                if (model) { this.selectedModel = model.id; this.renderModelList(); this.showModelDetail(model); }
            });
        });
    },

    showModelDetail(model) {
        const empty = document.getElementById('apiModelEmpty');
        const form = document.getElementById('apiModelForm');
        if (!model) { empty.style.display = 'flex'; form.style.display = 'none'; return; }
        empty.style.display = 'none'; form.style.display = 'block';

        document.getElementById('modelName').value = model.name;
        const fieldsContainer = document.getElementById('apiModelFields');
        fieldsContainer.innerHTML = model.fields.map((f, i) => `
            <div class="api-field-row" data-index="${i}">
                <input type="text" value="${f.name}" class="api-input" style="flex:1;" data-field="name" />
                <select class="api-input" style="width:120px;" data-field="type">
                    <option ${f.type==='string'?'selected':''}>string</option>
                    <option ${f.type==='integer'?'selected':''}>integer</option>
                    <option ${f.type==='float'?'selected':''}>float</option>
                    <option ${f.type==='boolean'?'selected':''}>boolean</option>
                    <option ${f.type==='date'?'selected':''}>date</option>
                    <option ${f.type==='datetime'?'selected':''}>datetime</option>
                    <option ${f.type==='text'?'selected':''}>text</option>
                    <option ${f.type==='json'?'selected':''}>json</option>
                </select>
                <button class="btn btn-ghost btn-sm remove-field-btn" data-index="${i}">−</button>
            </div>
        `).join('');

        // Bind field changes
        fieldsContainer.querySelectorAll('.api-field-row').forEach(row => {
            const idx = parseInt(row.dataset.index);
            row.querySelector('[data-field="name"]').addEventListener('input', (e) => { model.fields[idx].name = e.target.value; });
            row.querySelector('[data-field="type"]').addEventListener('change', (e) => { model.fields[idx].type = e.target.value; });
            row.querySelector('.remove-field-btn').addEventListener('click', () => {
                model.fields.splice(idx, 1);
                this.showModelDetail(model);
                this.renderModelList();
            });
        });

        // Model name change
        document.getElementById('modelName').oninput = (e) => {
            model.name = e.target.value;
            this.renderModelList();
        };
    },

    addModelField() {
        const model = this.models.find(m => m.id === this.selectedModel);
        if (model) {
            model.fields.push({ name: 'new_field', type: 'string' });
            this.showModelDetail(model);
        }
    },

    updateStats() {
        const ec = document.getElementById('apiEndpointCount');
        const mc = document.getElementById('apiModelCount');
        if (ec) ec.textContent = this.endpoints.length;
        if (mc) mc.textContent = this.models.length;
    },

    // ── OpenAPI Generation ──
    generateOpenAPI() {
        if (this.endpoints.length === 0) return '# OpenAPI 3.0\n# Add endpoints to generate spec';
        const projectName = document.getElementById('projectName')?.value || 'My API';
        let yaml = `openapi: 3.0.3\ninfo:\n  title: ${projectName}\n  version: 1.0.0\n  description: API generated by AppForge Studio\n\npaths:\n`;
        this.endpoints.forEach(ep => {
            const path = ep.path || '/';
            yaml += `  ${path}:\n    ${ep.method.toLowerCase()}:\n      summary: ${ep.description || ep.path}\n`;
            if (ep.authType && ep.authType !== 'none') yaml += `      security:\n        - bearerAuth: []\n`;
            if (ep.reqBody) yaml += `      requestBody:\n        content:\n          application/json:\n            schema:\n              type: object\n      responses:\n        '200':\n          description: Success\n          content:\n            application/json:\n              schema:\n                type: object\n`;
            else yaml += `      responses:\n        '200':\n          description: Success\n`;
        });

        if (this.models.length > 0) {
            yaml += `\ncomponents:\n  schemas:\n`;
            this.models.forEach(m => {
                yaml += `    ${m.name}:\n      type: object\n      properties:\n`;
                m.fields.forEach(f => {
                    yaml += `        ${f.name}:\n          type: ${f.type}\n`;
                });
            });
        }
        return yaml;
    },

    // ── Event Bindings ──
    bindEvents() {
        // Add endpoint
        const addEpBtn = document.getElementById('addEndpointBtn');
        if (addEpBtn) addEpBtn.addEventListener('click', () => this.addEndpoint());

        // Add model
        const addModelBtn = document.getElementById('addModelBtn');
        if (addModelBtn) addModelBtn.addEventListener('click', () => this.addModel());

        // Add model field
        const addFieldBtn = document.getElementById('addModelFieldBtn');
        if (addFieldBtn) addFieldBtn.addEventListener('click', () => this.addModelField());

        // Delete endpoint
        const delEpBtn = document.getElementById('deleteEndpointBtn');
        if (delEpBtn) delEpBtn.addEventListener('click', () => { if (this.selectedEndpoint) this.removeEndpoint(this.selectedEndpoint); });

        // Delete model
        const delModelBtn = document.getElementById('deleteModelBtn');
        if (delModelBtn) delModelBtn.addEventListener('click', () => { if (this.selectedModel) this.removeModel(this.selectedModel); });

        // Method filter
        document.querySelectorAll('.method-filter').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.method-filter').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentFilter = btn.dataset.method;
                this.renderEndpointList();
            });
        });

        // API detail tabs
        document.querySelectorAll('.api-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.api-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.api-tab-content').forEach(c => c.classList.remove('active'));
                tab.classList.add('active');
                document.querySelector(`.api-tab-content[data-aptab="${tab.dataset.aptab}"]`).classList.add('active');
            });
        });

        // Endpoint detail field changes
        const bindField = (id, field) => {
            const el = document.getElementById(id);
            if (el && this.selectedEndpoint) {
                el.addEventListener('input', () => this.updateEndpoint(this.selectedEndpoint, field, el.value));
                el.addEventListener('change', () => this.updateEndpoint(this.selectedEndpoint, field, el.value));
            }
        };
        bindField('apiMethod', 'method');
        bindField('apiPath', 'path');
        bindField('apiDescription', 'description');
        bindField('apiTags', 'tags');
        bindField('apiQueryParams', 'queryParams');
        bindField('apiReqBody', 'reqBody');
        bindField('apiResSuccess', 'resSuccess');
        bindField('apiResError', 'resError');
        bindField('apiAuthType', 'authType');
        bindField('apiRateLimit', 'rateLimit');

        // Send test
        const sendTestBtn = document.getElementById('sendTestBtn');
        if (sendTestBtn) {
            sendTestBtn.addEventListener('click', () => {
                const method = document.getElementById('testMethod')?.value || 'GET';
                const url = document.getElementById('testUrl')?.value || '';
                const body = document.getElementById('testBody')?.value || '';
                const resp = document.getElementById('testResponse');
                if (resp) {
                    resp.style.display = 'block';
                    resp.textContent = `// ${method} ${url}\n// Request Body: ${body || '(none)'}\n\n// Response (mock):\n{\n  "status": 200,\n  "message": "Mock response",\n  "data": null\n}`;
                }
            });
        }
    }
};
