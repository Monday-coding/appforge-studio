/* ═══════════════════════════════════════════════════════════════
   AppForge Studio — Build API Client
   Communicates with FastAPI backend for Docker-based app builds
   ═══════════════════════════════════════════════════════════════ */

const BuildAPI = {

    // Backend URL — auto-detect (same origin in Docker, or localhost for dev)
    baseUrl: window.location.port === '8888'
        ? 'http://localhost:5050'   // dev mode: backend on 5050
        : '/api',                   // Docker mode: nginx proxies /api

    // Current build state
    currentBuildId: null,
    wsConnection: null,
    buildHistory: [],

    // Framework targets
    frameworkTargets: {
        flutter: [
            { value: '', label: 'APK (Android)' },
            { value: 'web', label: 'Web' },
        ],
        react: [
            { value: '', label: 'Web Bundle' },
        ],
        html: [
            { value: '', label: 'PWA (Web App)' },
        ],
    },

    frameworkIcons: {
        flutter: '🦋',
        react: '⚛️',
        html: '🌐',
    },

    // ════════════════════════════════════════
    // INIT
    // ════════════════════════════════════════

    init() {
        this.bindEvents();
        this.updateTargets();
        this.checkBackendHealth();
    },

    bindEvents() {
        // Framework selector → update targets
        document.getElementById('buildFramework').addEventListener('change', () => {
            this.updateTargets();
        });

        // Start build
        document.getElementById('buildStartBtn').addEventListener('click', () => this.startBuild());

        // Clear log
        document.getElementById('buildClearLogBtn').addEventListener('click', () => this.clearLog());

        // Download
        document.getElementById('buildDownloadBtn').addEventListener('click', () => this.downloadArtifact());
    },

    updateTargets() {
        const fw = document.getElementById('buildFramework').value;
        const targets = this.frameworkTargets[fw] || [];
        const select = document.getElementById('buildTarget');
        select.innerHTML = '';
        targets.forEach(t => {
            const opt = document.createElement('option');
            opt.value = t.value;
            opt.textContent = t.label;
            select.appendChild(opt);
        });
    },

    // ════════════════════════════════════════
    // HEALTH CHECK
    // ════════════════════════════════════════

    async checkBackendHealth() {
        try {
            const res = await fetch(`${this.baseUrl}/api/health`);
            const data = await res.json();
            if (data.docker) {
                this.log(`🐳 Docker 已連線 (v${data.version})`, 'success');
            } else {
                this.log(`⚠️ Docker 未連線: ${data.error || 'unknown'}`, 'error');
            }
        } catch (e) {
            this.log(`⚠️ Backend 未連線 (${this.baseUrl}) — 使用 docker-compose 或手動啟動後端`, 'error');
        }
    },

    // ════════════════════════════════════════
    // BUILD
    // ════════════════════════════════════════

    async startBuild() {
        const framework = document.getElementById('buildFramework').value;
        const target = document.getElementById('buildTarget').value;
        const projectName = document.getElementById('buildProjectName').value.trim() || 'AppForge App';

        // Generate code from current project
        const fwMap = { flutter: 'flutter', react: 'react', html: 'html', swift: 'swiftui' };
        const codeMethod = fwMap[framework];
        if (!codeMethod || typeof CodeGen[codeMethod] !== 'function') {
            Studio.toast('不支援的框架', 'error');
            return;
        }

        let code;
        try {
            code = CodeGen[codeMethod](Studio.project);
        } catch (e) {
            Studio.toast(`程式碼生成失敗: ${e.message}`, 'error');
            return;
        }

        // Update UI
        this.setStatus('building');
        this.clearLog();
        this.hideResult();
        document.getElementById('buildResult').style.display = 'none';
        this.log(`🔨 開始構建 ${projectName} (${framework})...`);

        // Disable button
        const btn = document.getElementById('buildStartBtn');
        btn.disabled = true;
        btn.innerHTML = '<span class="ai-loading"><div class="ai-loading-dot"></div><div class="ai-loading-dot"></div><div class="ai-loading-dot"></div></span> <span>構建中...</span>';

        try {
            const res = await fetch(`${this.baseUrl}/api/build`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    framework,
                    code,
                    project_name: projectName,
                    build_target: target,
                }),
            });

            if (!res.ok) {
                const err = await res.json().catch(() => ({ detail: res.statusText }));
                throw new Error(err.detail || `HTTP ${res.status}`);
            }

            const data = await res.json();
            this.currentBuildId = data.build_id;
            this.log(`📋 Build ID: ${data.build_id}`);

            // Connect WebSocket for live logs
            this.connectWS(data.build_id);

            // Poll status as fallback
            this.pollStatus(data.build_id);

            // Add to history
            this.buildHistory.unshift({
                build_id: data.build_id,
                framework,
                project_name: projectName,
                status: 'building',
                time: new Date().toLocaleTimeString(),
            });
            this.renderHistory();

        } catch (e) {
            this.log(`❌ 構建請求失敗: ${e.message}`, 'error');
            this.setStatus('failed');
            btn.disabled = false;
            btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> <span>開始構建</span>';
        }
    },

    // ════════════════════════════════════════
    // WEBSOCKET — live build logs
    // ════════════════════════════════════════

    connectWS(buildId) {
        this.closeWS();

        const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        let wsUrl;
        if (window.location.port === '8888') {
            wsUrl = `ws://localhost:5050/api/build/${buildId}/ws`;
        } else {
            wsUrl = `${wsProtocol}//${window.location.host}/api/build/${buildId}/ws`;
        }

        try {
            const ws = new WebSocket(wsUrl);
            this.wsConnection = ws;

            ws.onmessage = (event) => {
                const msg = JSON.parse(event.data);
                if (msg.type === 'log' && msg.text) {
                    this.appendLog(msg.text);
                }
                if (msg.type === 'status') {
                    this.handleStatusChange(msg.status);
                }
            };

            ws.onerror = () => {
                // Fallback to polling
                this.log('⚠️ WebSocket 斷開，改用輪詢', 'error');
            };

            ws.onclose = () => {};
        } catch (e) {
            // WebSocket failed, polling will handle it
        }
    },

    closeWS() {
        if (this.wsConnection) {
            this.wsConnection.close();
            this.wsConnection = null;
        }
    },

    // ════════════════════════════════════════
    // POLLING — fallback status check
    // ════════════════════════════════════════

    pollStatus(buildId) {
        const poll = async () => {
            try {
                const res = await fetch(`${this.baseUrl}/api/build/${buildId}`);
                const data = await res.json();

                // Update log from polling if WS missed lines
                if (data.logs && data.logs.length > 0) {
                    const logContainer = document.getElementById('buildLogContainer');
                    const existingLines = logContainer.querySelectorAll('.build-log-line').length;
                    for (let i = existingLines; i < data.logs.length; i++) {
                        this.appendLog(data.logs[i]);
                    }
                }

                if (data.status === 'done' || data.status === 'failed') {
                    this.handleBuildComplete(data);
                    return;
                }

                // Continue polling
                setTimeout(() => poll(), 2000);
            } catch (e) {
                // Retry
                setTimeout(() => poll(), 5000);
            }
        };
        setTimeout(() => poll(), 3000); // initial delay
    },

    handleStatusChange(status) {
        this.setStatus(status);
    },

    handleBuildComplete(data) {
        this.setStatus(data.status);
        this.closeWS();

        const btn = document.getElementById('buildStartBtn');
        btn.disabled = false;
        btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> <span>開始構建</span>';

        // Update history
        const item = this.buildHistory.find(h => h.build_id === data.build_id);
        if (item) item.status = data.status;
        this.renderHistory();

        const resultDiv = document.getElementById('buildResult');
        resultDiv.style.display = '';

        if (data.status === 'done') {
            document.getElementById('buildResultSuccess').style.display = '';
            document.getElementById('buildResultFail').style.display = 'none';
            const sizeMB = data.artifact_size ? (data.artifact_size / (1024 * 1024)).toFixed(1) : '?';
            document.getElementById('buildResultInfo').textContent = `${data.framework} 構建完成，產物大小: ${sizeMB} MB`;
            this.log(`🎉 構建成功！`, 'success');
        } else {
            document.getElementById('buildResultSuccess').style.display = 'none';
            document.getElementById('buildResultFail').style.display = '';
            document.getElementById('buildResultError').textContent = data.error || '未知錯誤';
            this.log(`❌ 構建失敗`, 'error');
        }
    },

    // ════════════════════════════════════════
    // DOWNLOAD
    // ════════════════════════════════════════

    downloadArtifact() {
        if (!this.currentBuildId) return;
        window.open(`${this.baseUrl}/api/build/${this.currentBuildId}/download`, '_blank');
    },

    // ════════════════════════════════════════
    // UI HELPERS
    // ════════════════════════════════════════

    log(text, type = '') {
        this.appendLog(text, type);
    },

    appendLog(text, type = '') {
        const container = document.getElementById('buildLogContainer');
        // Remove empty state
        const empty = container.querySelector('.build-log-empty');
        if (empty) empty.remove();

        const line = document.createElement('div');
        line.className = `build-log-line ${type}`;
        line.textContent = text;
        container.appendChild(line);
        container.scrollTop = container.scrollHeight;
    },

    clearLog() {
        const container = document.getElementById('buildLogContainer');
        container.innerHTML = '<div class="build-log-empty">點擊「開始構建」開始 Docker 構建流程</div>';
    },

    hideResult() {
        document.getElementById('buildResult').style.display = 'none';
        document.getElementById('buildResultSuccess').style.display = 'none';
        document.getElementById('buildResultFail').style.display = 'none';
    },

    setStatus(status) {
        const badge = document.getElementById('buildStatusBadge');
        badge.className = `build-status-badge ${status}`;
        const labels = { queued: '排隊中', building: '構建中', done: '成功', failed: '失敗' };
        badge.textContent = labels[status] || status;
    },

    renderHistory() {
        const list = document.getElementById('buildHistoryList');
        if (this.buildHistory.length === 0) {
            list.innerHTML = '<div class="build-history-empty">尚無構建記錄</div>';
            return;
        }
        list.innerHTML = this.buildHistory.map(h => `
            <div class="build-history-item">
                <span class="bhi-framework">${this.frameworkIcons[h.framework] || '📦'}</span>
                <div class="bhi-info">
                    <div class="bhi-name">${this.escapeHtml(h.project_name)}</div>
                    <div class="bhi-time">${h.time} · ${h.build_id}</div>
                </div>
                <span class="bhi-status ${h.status}">${h.status === 'done' ? '✓ 成功' : h.status === 'failed' ? '✕ 失敗' : '⟳ 構建中'}</span>
            </div>
        `).join('');
    },

    escapeHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    },
};
