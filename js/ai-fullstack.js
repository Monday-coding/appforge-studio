/* ═══════════════════════════════════════════════════════════════
   AppForge Studio — AI Full Stack Generator Module
   Natural language → Multi-file Full-Stack Projects via LLM
   Extends AIGenerator (js/ai-generator.js) — reuses its config
   Project types: mobile-app, web-app, api-server, dashboard, full-stack
   ═══════════════════════════════════════════════════════════════ */

const AIFullStack = {

    // ── State ──
    isGenerating: false,
    abortController: null,

    // ── Active project type for current generation ──
    currentProjectType: 'full-stack',

    // ── Project types catalog ──
    PROJECT_TYPES: [
        { id: 'full-stack',  label: '全端應用',   icon: '🌐', desc: '前端 + 後端 + 資料庫' },
        { id: 'web-app',     label: '網頁應用',   icon: '🖥️', desc: 'React / Next.js 單體應用' },
        { id: 'api-server',  label: 'API 伺服器', icon: '🔌', desc: 'REST / GraphQL 後端服務' },
        { id: 'dashboard',   label: '數據儀表板', icon: '📊', desc: '圖表與數據視覺化' },
        { id: 'mobile-app',  label: '行動應用',   icon: '📱', desc: 'React Native / Flutter' },
    ],

    // ════════════════════════════════════════
    // INIT / CONFIG — shares config with AIGenerator
    // ════════════════════════════════════════

    init() {
        // Load config from localStorage (same key as AIGenerator)
        const saved = localStorage.getItem('appforge_ai_config');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                // Merge into AIGenerator.config so both modules stay in sync
                AIGenerator.config = { ...AIGenerator.config, ...parsed };
            } catch (e) { /* use defaults */ }
        }
    },

    // Resolve the active LLM endpoint config from AIGenerator
    getActiveConfig() {
        // Ensure AIGenerator config is loaded
        if (!AIGenerator.config) {
            this.init();
        }
        return AIGenerator.getActiveConfig();
    },

    // ════════════════════════════════════════
    // SYSTEM PROMPT — teaches LLM to generate multi-file projects
    // ════════════════════════════════════════

    buildSystemPrompt() {
        return `你是一個資深全端工程師與軟體架構師。用戶會用自然語言描述他們想開發的專案，你需要生成完整的、可執行的多檔案專案。

## 輸出格式

你必須只輸出一個 JSON 物件，不要加任何 markdown 格式標記或解釋文字。格式如下：

{
  "name": "專案名稱",
  "type": "專案類型",
  "description": "專案簡介（1-2句話）",
  "techStack": ["技術1", "技術2"],
  "files": {
    "路徑/檔名": "完整檔案內容...",
    "另一個檔名": "完整檔案內容..."
  }
}

每個檔案的內容必須是完整、可執行的程式碼，包含所有必要的 import、設定與實作。不要省略或用註解佔位。

## 各專案類型的技術棧與檔案結構

### full-stack（全端應用）
技術棧：Next.js (前端) + FastAPI (後端) + SQLAlchemy ORM + PostgreSQL + Docker Compose
建議檔案結構：
- frontend/package.json
- frontend/next.config.js
- frontend/tsconfig.json
- frontend/src/app/layout.tsx
- frontend/src/app/page.tsx
- frontend/src/app/globals.css
- backend/requirements.txt
- backend/main.py
- backend/models.py
- backend/database.py
- backend/schemas.py
- backend/crud.py
- docker-compose.yml
- README.md

### web-app（網頁應用）
技術棧：React + Vite 或 Next.js（選一個，推薦 Next.js + TypeScript）
建議檔案結構：
- package.json
- vite.config.ts (若用 Vite) 或 next.config.js (若用 Next.js)
- tsconfig.json
- src/App.tsx 或 src/app/page.tsx
- src/components/*.tsx
- src/index.css
- index.html (若用 Vite)
- README.md

### api-server（API 伺服器）
技術棧：FastAPI（Python，推薦）或 Express.js（Node.js）
建議檔案結構（FastAPI）：
- requirements.txt
- main.py
- models.py
- database.py
- schemas.py
- crud.py
- .env.example
- README.md
建議檔案結構（Express）：
- package.json
- src/index.js
- src/routes/*.js
- src/models/*.js
- src/middleware/*.js
- README.md

### dashboard（數據儀表板）
技術棧：React + TypeScript + Recharts（或 Chart.js）+ Tailwind CSS
建議檔案結構：
- package.json
- vite.config.ts
- tsconfig.json
- src/App.tsx
- src/components/Dashboard.tsx
- src/components/ChartCard.tsx
- src/components/Sidebar.tsx
- src/data/mockData.ts
- src/index.css
- README.md

### mobile-app（行動應用）
技術棧：React Native（Expo）或 Flutter（選一個，推薦 React Native）
建議檔案結構（React Native）：
- package.json
- app.json
- App.tsx
- src/screens/*.tsx
- src/components/*.tsx
- src/navigation/*.tsx
- src/api/*.ts
- README.md

## 品質規範

1. **完整可執行** — 所有檔案包含必要的 import 與設定，安裝依賴後可直接執行
2. **錯誤處理** — API 端點包含 try/catch，前端包含載入狀態與錯誤提示
3. **型別安全** — TypeScript 檔案使用明確的型別定義（interface / type），Python 使用 type hints
4. **響應式設計** — 前端與儀表板必須支援桌面與行動裝置（media query / Tailwind 響應式 class）
5. **資料模型** — 資料庫模型欄位要有明確型別、必填標記與關聯設定
6. **文件** — README.md 包含安裝步驟、環境變數、執行指令與 API 說明
7. **安全性** — API 包含基本的輸入驗證；密碼使用 bcrypt 雜湊；使用 JWT 認證（如需要）
8. **Docker** — full-stack 專案必須包含可運行的 docker-compose.yml，一鍵啟動所有服務

## 重要規則

- 只輸出 JSON 物件，不要加 \`\`\`json 標記或任何解釋文字
- "files" 中的每個值必須是完整字串，不可為 null 或空字串
- 檔案路徑使用正斜線（/），不使用反斜線
- 程式碼中的換行使用 \\n，雙引號使用 \\"，反斜線使用 \\\\
- 至少包含 5 個檔案
- README.md 永遠是必要的
- 確保所有檔案之間的依賴一致（例如 import 的模組都在 package.json 或 requirements.txt 中）`;
    },

    // ════════════════════════════════════════
    // MAIN GENERATION METHOD
    // ════════════════════════════════════════

    async generateProject(userPrompt, projectType, onStream) {
        if (this.isGenerating) {
            throw new Error('正在生成中，請稍候...');
        }

        if (!userPrompt || typeof userPrompt !== 'string') {
            throw new Error('請輸入專案描述');
        }

        const validTypes = this.PROJECT_TYPES.map(t => t.id);
        if (!validTypes.includes(projectType)) {
            throw new Error(`不支援的專案類型：${projectType}`);
        }

        this.currentProjectType = projectType;
        this.isGenerating = true;
        this.abortController = new AbortController();

        // Resolve config from AIGenerator
        const conf = this.getActiveConfig();
        if (!conf.baseUrl) {
            this.isGenerating = false;
            this.abortController = null;
            throw new Error('未設定 LLM API 地址，請先在設定中配置');
        }

        // Build the full user message with project type context
        const typeLabel = (this.PROJECT_TYPES.find(t => t.id === projectType) || {}).label || projectType;
        const fullPrompt = `專案類型：${typeLabel}（${projectType}）\n\n用戶需求：${userPrompt}`;

        const messages = [
            { role: 'system', content: this.buildSystemPrompt() },
            { role: 'user',   content: fullPrompt },
        ];

        try {
            const response = await fetch(`${conf.baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${conf.apiKey}`,
                },
                body: JSON.stringify({
                    model: conf.model,
                    messages: messages,
                    temperature: AIGenerator.config.temperature || 0.7,
                    max_tokens: AIGenerator.config.maxTokens || 8000,
                    stream: !!onStream,
                }),
                signal: this.abortController.signal,
            });

            if (!response.ok) {
                const errText = await response.text().catch(function () { return ''; });
                throw new Error(`API 錯誤 (${response.status}): ${errText.substring(0, 200)}`);
            }

            let rawText;

            if (onStream && response.body) {
                // Stream mode — accumulate tokens and call onStream callback
                rawText = await this.handleStream(response, onStream);
            } else {
                // Non-stream mode
                const data = await response.json();
                rawText = data.choices?.[0]?.message?.content || '';
            }

            // Parse the project JSON from LLM response
            const project = this.parseProjectResponse(rawText);
            return project;

        } catch (err) {
            if (err.name === 'AbortError') {
                throw new Error('已取消生成');
            }
            throw err;
        } finally {
            this.isGenerating = false;
            this.abortController = null;
        }
    },

    // ════════════════════════════════════════
    // STREAM HANDLER — SSE parsing (same pattern as AIGenerator)
    // ════════════════════════════════════════

    async handleStream(response, onStream) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullText = '';
        let buffer = '';

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop(); // Keep incomplete line

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed || !trimmed.startsWith('data:')) continue;
                    const data = trimmed.slice(5).trim();
                    if (data === '[DONE]') continue;

                    try {
                        const json = JSON.parse(data);
                        const delta = json.choices?.[0]?.delta?.content || '';
                        if (delta) {
                            fullText += delta;
                            onStream(fullText, false);
                        }
                    } catch (e) { /* skip malformed chunk */ }
                }
            }
            onStream(fullText, true);
            return fullText;

        } finally {
            reader.releaseLock();
        }
    },

    cancel() {
        if (this.abortController) {
            this.abortController.abort();
        }
    },

    // ════════════════════════════════════════
    // RESPONSE PARSER — Extract project JSON from LLM text
    // ════════════════════════════════════════

    parseProjectResponse(rawText) {
        let text = (rawText || '').trim();

        if (!text) {
            throw new Error('LLM 回應為空');
        }

        // Strip markdown code fences (```json ... ``` or ``` ... ```)
        text = text.replace(/^```(?:json|javascript|js)?\s*/i, '').replace(/\s*```\s*$/i, '');

        // Extract JSON object — find first { and last }
        const start = text.indexOf('{');
        const end = text.lastIndexOf('}');
        if (start === -1 || end === -1 || end <= start) {
            throw new Error('LLM 回應中找不到 JSON 結構');
        }

        let jsonStr = text.substring(start, end + 1);

        let parsed;
        try {
            parsed = JSON.parse(jsonStr);
        } catch (e) {
            // Attempt to fix common JSON issues (trailing commas, single quotes, comments)
            const fixed = this.fixJson(jsonStr);
            try {
                parsed = JSON.parse(fixed);
            } catch (e2) {
                throw new Error('JSON 解析失敗：' + e2.message);
            }
        }

        // Validate — 'files' must exist and be non-empty
        if (!parsed.files || typeof parsed.files !== 'object' || Array.isArray(parsed.files)) {
            throw new Error('JSON 結構無效：缺少 files 物件');
        }

        const fileKeys = Object.keys(parsed.files);
        if (fileKeys.length === 0) {
            throw new Error('JSON 結構無效：files 物件為空');
        }

        // Ensure every file has non-empty string content
        var cleanedFiles = {};
        for (var i = 0; i < fileKeys.length; i++) {
            var path = fileKeys[i];
            var content = parsed.files[path];
            if (typeof content === 'string' && content.trim() !== '') {
                cleanedFiles[path] = content;
            }
        }

        if (Object.keys(cleanedFiles).length === 0) {
            throw new Error('JSON 結構無效：所有檔案內容皆為空');
        }

        return {
            name:        parsed.name || '未命名專案',
            type:        parsed.type || this.currentProjectType,
            description: parsed.description || '',
            techStack:   Array.isArray(parsed.techStack) ? parsed.techStack : [],
            files:       cleanedFiles,
        };
    },

    fixJson(str) {
        // Remove trailing commas before } or ]
        var fixed = str.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
        // Convert single quotes to double quotes
        fixed = fixed.replace(/'/g, '"');
        // Remove JS-style comments
        fixed = fixed.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        return fixed;
    },

    // ════════════════════════════════════════
    // QUICK PROMPTS — example prompts per project type
    // ════════════════════════════════════════

    getQuickPrompts(projectType) {
        var prompts = {
            'web-app': [
                '做一個部落格網站',
                '做一個任務管理工具',
                '做一個天氣應用',
            ],
            'api-server': [
                '做一個 REST API，有 CRUD 和認證',
                '做一個即時聊天 API',
            ],
            'dashboard': [
                '做一個銷售數據儀表板',
                '做一個伺服器監控面板',
            ],
            'full-stack': [
                '做一個電商平台',
                '做一個社群媒體',
                '做一個專案管理系統',
            ],
            'mobile-app': [
                '做一個登入頁面',
                '做一個電商首頁',
            ],
        };

        return prompts[projectType] || prompts['full-stack'];
    },

    // ════════════════════════════════════════
    // PROJECT TYPE HELPERS
    // ════════════════════════════════════════

    getProjectTypes() {
        return this.PROJECT_TYPES;
    },

    getProjectTypeLabel(projectType) {
        var found = this.PROJECT_TYPES.find(function (t) { return t.id === projectType; });
        return found ? found.label : projectType;
    },

    // ════════════════════════════════════════
    // PROJECT STATS — summarize generated project
    // ════════════════════════════════════════

    getProjectStats(project) {
        if (!project || !project.files) {
            return { fileCount: 0, languages: [], totalLines: 0 };
        }

        var paths = Object.keys(project.files);
        var totalLines = 0;
        var langSet = {};

        for (var i = 0; i < paths.length; i++) {
            var path = paths[i];
            var content = project.files[path];
            totalLines += content.split('\n').length;

            var ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase();
            var lang = this.extToLang(ext);
            if (lang) {
                langSet[lang] = true;
            }
        }

        return {
            fileCount: paths.length,
            languages: Object.keys(langSet),
            totalLines: totalLines,
        };
    },

    extToLang(ext) {
        var map = {
            'js':   'JavaScript',
            'jsx':  'JavaScript',
            'ts':   'TypeScript',
            'tsx':  'TypeScript',
            'py':   'Python',
            'dart': 'Dart',
            'css':  'CSS',
            'html': 'HTML',
            'json': 'JSON',
            'yml':  'YAML',
            'yaml': 'YAML',
            'md':   'Markdown',
            'env':  'Env',
        };
        return map[ext] || null;
    },
};
