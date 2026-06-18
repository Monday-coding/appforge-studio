/* ═══════════════════════════════════════════════════════════════
   AppForge Studio — AI Generator Module
   Natural language → Mobile App UI via LLM
   Supports: DGX local LLM (192.168.1.11:1234) + Custom API
   ═══════════════════════════════════════════════════════════════ */

const AIGenerator = {

    // ── Config ──
    config: {
        // Provider: 'dgx' or 'custom'
        provider: 'dgx',

        // DGX local LLM (default)
        dgx: {
            baseUrl: 'http://192.168.1.11:1234/v1',
            model: 'qwen/qwen3-coder-next',
            apiKey: 'lm-studio',  // LM Studio default
        },

        // Custom API (OpenAI-compatible)
        custom: {
            baseUrl: '',
            model: '',
            apiKey: '',
        },

        // Generation params
        temperature: 0.7,
        maxTokens: 4000,
    },

    // ── Chat history ──
    chatHistory: [],

    // ── State ──
    isGenerating: false,
    abortController: null,

    // ════════════════════════════════════════
    // CONFIG MANAGEMENT
    // ════════════════════════════════════════

    loadConfig() {
        const saved = localStorage.getItem('appforge_ai_config');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                this.config = { ...this.config, ...parsed };
            } catch (e) { /* use defaults */ }
        }
    },

    saveConfig() {
        localStorage.setItem('appforge_ai_config', JSON.stringify(this.config));
    },

    getActiveConfig() {
        return this.config.provider === 'custom' ? this.config.custom : this.config.dgx;
    },

    // ════════════════════════════════════════
    // SYSTEM PROMPT — teaches LLM the component schema
    // ════════════════════════════════════════

    buildSystemPrompt() {
        return `你是一個專業的 Mobile App UI 設計師。用戶會用自然語言描述他們想要的 App 畫面，你需要將其轉換為結構化的 JSON 元件清單。

## 可用元件類型

每個元件有 "type" 和 "props" 兩個欄位：

### basic（基礎元件）
1. **heading** — 大標題
   props: text(字串), level("h1"|"h2"|"h3"), fontSize(數字16-48), fontWeight("400"|"600"|"700"|"800"), color(十六進制色碼), textAlign("left"|"center"|"right")

2. **text** — 段落文字
   props: text(字串), fontSize(數字8-48), fontWeight("300"|"400"|"500"|"600"|"700"), color(色碼), textAlign, lineHeight(數字), letterSpacing(數字)

3. **button** — 按鈕
   props: text(字串), fontSize(數字), fontWeight, textColor(色碼), bgColor(色碼), borderRadius(數字0-30), paddingV(數字4-30), paddingH(數字4-40), fullWidth(true/false), icon(emoji字串), shadow(true/false)

4. **badge** — 徽章/標籤
   props: text(字串), bgColor(色碼), textColor(色碼), fontSize(數字8-20), borderRadius(數字0-20)

### layout（佈局元件）
5. **container** — 彈性容器
   props: direction("row"|"column"), justify("flex-start"|"center"|"flex-end"|"space-between"), align("flex-start"|"center"|"flex-end"|"stretch"), gap(數字), bgColor(色碼或"transparent"), borderRadius(數字)

6. **card** — 卡片
   props: title(字串), subtitle(字串), bgColor(色碼), borderRadius(數字0-30), shadow(true/false), borderWidth(數字0-5), borderColor(色碼), padding(數字0-40)

7. **divider** — 分隔線
   props: color(色碼), thickness(數字1-10)

8. **spacer** — 空白間距
   props: height(數字4-100)

9. **list** — 列表項
   props: icon(emoji), title(字串), subtitle(字串), showChevron(true/false), showDivider(true/false), bgColor(色碼)

### form（表單元件）
10. **textInput** — 文字輸入
    props: label(字串), placeholder(字串), bgColor(色碼), borderColor(色碼), borderRadius(數字), textColor(色碼), fontSize(數字)

11. **textArea** — 多行輸入
    props: label(字串), placeholder(字串), rows(數字1-8), bgColor, borderColor, borderRadius

12. **switch** — 開關
    props: label(字串), checked(true/false), activeColor(色碼)

13. **progressBar** — 進度條
    props: progress(數字0-100), barColor(色碼), trackColor(色碼), height(數字2-24), borderRadius(數字)

### media（媒體元件）
14. **image** — 圖片
    props: src(URL字串), alt(字串), height(數字50-500), borderRadius(數字0-50), objectFit("cover"|"contain"|"fill")

15. **avatar** — 頭像
    props: src(URL), size(數字32-120), borderRadius(數字0-60)

16. **icon** — Emoji 圖標
    props: emoji(字串), size(數字12-80)

### navigation（導航元件）
17. **navBar** — 頂部導航欄
    props: title(字串), leftIcon(字串), rightIcon(字串), bgColor(色碼), textColor(色碼), borderBottom(true/false)

18. **tabBar** — 底部分頁
    props: tabs(逗號分隔字串，格式: "emoji 名稱"), activeIndex(數字0-5), bgColor(色碼), activeColor(色碼), textColor(色碼)

## 輸出格式

你必須只輸出一個 JSON 物件，不要加任何 markdown 格式標記或解釋文字。格式如下：

{"action":"generate","screens":[{"name":"畫面名稱","components":[{"type":"元件類型","props":{...屬性...}}]}]}

如果要修改現有設計（用戶說「改一下」「加上」「刪掉」等），用 action:"modify"：
{"action":"modify","instructions":"簡短說明你做了什麼","screens":[...]}

## 設計原則
- 使用現代、美觀的配色（推薦 indigo #6366f1 作為主色）
- 注重間距和層次感
- Mobile UI 要適合觸控操作（按鈕够大、間距充足）
- 善用 card 和 container 做分組
- 圖片使用 picsum.photos 或 placeholder 服務
- 確保元件順序合理（navBar 在最上面，tabBar 在最下面）

## 例子

用戶：「做一個登入頁面」
你的輸出：
{"action":"generate","screens":[{"name":"Login","components":[{"type":"navBar","props":{"title":"登入","leftIcon":"←","rightIcon":"","bgColor":"#ffffff","textColor":"#111827","borderBottom":true}},{"type":"spacer","props":{"height":40}},{"type":"heading","props":{"text":"歡迎回來","level":"h1","fontSize":32,"fontWeight":"800","color":"#111827","textAlign":"center"}},{"type":"text","props":{"text":"請登入您的帳戶繼續","fontSize":15,"fontWeight":"400","color":"#6b7280","textAlign":"center"}},{"type":"spacer","props":{"height":32}},{"type":"textInput","props":{"label":"電子郵件","placeholder":"name@example.com","bgColor":"#f9fafb","borderColor":"#e5e7eb","borderRadius":12,"textColor":"#111827","fontSize":15}},{"type":"spacer","props":{"height":16}},{"type":"textInput","props":{"label":"密碼","placeholder":"••••••••","bgColor":"#f9fafb","borderColor":"#e5e7eb","borderRadius":12,"textColor":"#111827","fontSize":15}},{"type":"spacer","props":{"height":24}},{"type":"button","props":{"text":"登入","fontSize":17,"fontWeight":"600","textColor":"#ffffff","bgColor":"#6366f1","borderRadius":14,"paddingV":16,"paddingH":24,"fullWidth":true,"icon":"","shadow":true}},{"type":"spacer","props":{"height":16}},{"type":"button","props":{"text":"還沒有帳號？註冊","fontSize":14,"fontWeight":"500","textColor":"#6366f1","bgColor":"transparent","borderRadius":8,"paddingV":8,"paddingH":16,"fullWidth":true,"icon":"","shadow":false}}]}]}

記住：只輸出 JSON，不要加 \`\`\`json 標記或任何其他文字。`;
    },

    // ════════════════════════════════════════
    // API CALL
    // ════════════════════════════════════════

    async generate(userPrompt, onStream = null) {
        if (this.isGenerating) {
            throw new Error('正在生成中，請稍候...');
        }

        this.isGenerating = true;
        this.abortController = new AbortController();

        const conf = this.getActiveConfig();

        // Build messages
        const messages = [
            { role: 'system', content: this.buildSystemPrompt() },
            ...this.chatHistory.slice(-6),  // Keep last 3 exchanges
            { role: 'user', content: userPrompt },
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
                    temperature: this.config.temperature,
                    max_tokens: this.config.maxTokens,
                    stream: !!onStream,
                }),
                signal: this.abortController.signal,
            });

            if (!response.ok) {
                const errText = await response.text().catch(() => '');
                throw new Error(`API 錯誤 (${response.status}): ${errText.substring(0, 200)}`);
            }

            let result;

            if (onStream && response.body) {
                // Stream mode
                result = await this.handleStream(response, onStream);
            } else {
                // Non-stream mode
                const data = await response.json();
                result = data.choices?.[0]?.message?.content || '';
            }

            // Save to chat history
            this.chatHistory.push(
                { role: 'user', content: userPrompt },
                { role: 'assistant', content: result },
            );

            // Parse and apply
            const parsed = this.parseResponse(result);
            return parsed;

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
                    } catch (e) { /* skip malformed */ }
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
    // RESPONSE PARSER — JSON → components
    // ════════════════════════════════════════

    parseResponse(rawText) {
        // Clean up — remove markdown code fences if present
        let text = rawText.trim();

        // Remove ```json ... ``` wrappers
        text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');

        // Extract JSON object (find first { and last })
        const start = text.indexOf('{');
        const end = text.lastIndexOf('}');
        if (start === -1 || end === -1) {
            throw new Error('LLM 回應中找不到 JSON 結構');
        }

        const jsonStr = text.substring(start, end + 1);

        let parsed;
        try {
            parsed = JSON.parse(jsonStr);
        } catch (e) {
            // Try to fix common JSON issues
            const fixed = this.fixJson(jsonStr);
            parsed = JSON.parse(fixed);
        }

        // Validate structure
        if (!parsed.screens || !Array.isArray(parsed.screens)) {
            throw new Error('JSON 結構無效：缺少 screens 陣列');
        }

        // Convert to component objects
        const screens = parsed.screens.map(screen => ({
            name: screen.name || 'Untitled',
            components: (screen.components || []).map(c => this.normalizeComponent(c)),
        }));

        return {
            action: parsed.action || 'generate',
            instructions: parsed.instructions || '',
            screens,
        };
    },

    normalizeComponent(raw) {
        const type = raw.type;
        const def = getComponent(type);
        if (!def) {
            console.warn(`Unknown component type: ${type}, skipping`);
            return null;
        }

        // Start with default props, override with LLM values
        const props = getDefaultProps(type);
        if (raw.props && typeof raw.props === 'object') {
            for (const [key, value] of Object.entries(raw.props)) {
                // Only set known props
                if (key in props || key === 'children') {
                    props[key] = value;
                }
            }
        }

        // Fix margins — add default margins if missing
        if (props.margin === undefined) {
            props.margin = { top: 8, right: 16, bottom: 8, left: 16 };
        }
        if (props.padding === undefined && def.defaultProps.padding) {
            props.padding = JSON.parse(JSON.stringify(def.defaultProps.padding));
        }

        return {
            id: Studio.genId(),
            type,
            props,
        };
    },

    fixJson(str) {
        // Remove trailing commas
        let fixed = str.replace(/,\s*}/g, '}').replace(/,\s*]/g, ']');
        // Fix single quotes to double quotes
        fixed = fixed.replace(/'/g, '"');
        // Remove comments
        fixed = fixed.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
        return fixed;
    },

    // ════════════════════════════════════════
    // APPLY TO STUDIO
    // ════════════════════════════════════════

    applyToStudio(result, mode = 'replace') {
        if (!result.screens || result.screens.length === 0) {
            Studio.toast('AI 沒有生成任何元件', 'warning');
            return;
        }

        if (mode === 'replace') {
            // Replace all screens
            const newScreens = result.screens.map(s => ({
                id: Studio.genId('screen'),
                name: s.name,
                components: s.components.filter(c => c !== null),
            }));

            Studio.project.screens = newScreens;
            Studio.project.currentScreenId = newScreens[0].id;
            Studio.selectedComponentId = null;

        } else if (mode === 'append') {
            // Add components to current screen
            const screen = Studio.getCurrentScreen();
            const newComps = result.screens[0].components.filter(c => c !== null);
            screen.components.push(...newComps);
        }

        Studio.saveHistory();
        Studio.renderAll();
        Studio.saveProject();
    },

    // ════════════════════════════════════════
    // CONNECTION TEST
    // ════════════════════════════════════════

    async testConnection() {
        const conf = this.getActiveConfig();
        if (!conf.baseUrl) {
            return { ok: false, error: '未設定 API 地址' };
        }

        try {
            const response = await fetch(`${conf.baseUrl}/models`, {
                method: 'GET',
                headers: { 'Authorization': `Bearer ${conf.apiKey}` },
                signal: AbortSignal.timeout(5000),
            });

            if (!response.ok) {
                return { ok: false, error: `HTTP ${response.status}` };
            }

            const data = await response.json();
            const models = data.data || data.models || [];
            const modelNames = models.map(m => m.id || m.name).filter(Boolean);

            return {
                ok: true,
                models: modelNames,
                current: conf.model,
            };
        } catch (err) {
            return { ok: false, error: err.message };
        }
    },

    clearChat() {
        this.chatHistory = [];
    },
};
