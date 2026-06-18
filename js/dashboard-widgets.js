/* ═══════════════════════════════════════════════════════════════
   Dashboard Widgets — Dashboard Widget 元件庫與 Grid 系統
   ═══════════════════════════════════════════════════════════════ */
const DASHBOARD_WIDGETS = [
    { id: 'stat-number', name: '數字統計', icon: '🔢', category: 'stat', defaultProps: { title: 'Total Users', value: '12,847', change: '+14%' }},
    { id: 'line-chart', name: '折線圖', icon: '📈', category: 'chart', defaultProps: { title: 'Revenue', data: 'chart-placeholder' }},
    { id: 'bar-chart', name: '柱狀圖', icon: '📊', category: 'chart', defaultProps: { title: 'Sales', data: 'chart-placeholder' }},
    { id: 'pie-chart', name: '圓餅圖', icon: '🥧', category: 'chart', defaultProps: { title: 'Traffic Sources', data: 'chart-placeholder' }},
    { id: 'area-chart', name: '面積圖', icon: '📉', category: 'chart', defaultProps: { title: 'Conversions', data: 'chart-placeholder' }},
    { id: 'gauge', name: '儀表盤', icon: '🟡', category: 'gauge', defaultProps: { title: 'CPU Usage', value: '72%', color: '#10b981' }},
    { id: 'progress', name: '進度條', icon: '📊', category: 'progress', defaultProps: { title: 'Storage', value: 68, color: '#6366f1' }},
    { id: 'table', name: '資料表', icon: '📋', category: 'table', defaultProps: { title: 'Recent Orders', headers: ['ID','User','Status','Amount'], rows: 3 }},
    { id: 'list', name: '列表', icon: '📝', category: 'list', defaultProps: { title: 'Top Items', items: ['Item A','Item B','Item C','Item D'] }},
    { id: 'map', name: '地圖', icon: '🗺️', category: 'media', defaultProps: { title: 'Locations' }},
    { id: 'clock', name: '時鐘', icon: '🕐', category: 'utility', defaultProps: { title: 'Current Time' }},
    { id: 'weather', name: '天氣', icon: '🌤️', category: 'utility', defaultProps: { title: 'Weather', temp: '28°C', condition: 'Sunny' }},
    { id: 'text-block', name: '文字區塊', icon: '📝', category: 'utility', defaultProps: { title: 'Note', text: 'Add your notes here...' }},
    { id: 'image', name: '圖片', icon: '🖼️', category: 'media', defaultProps: { title: 'Image' }},
    { id: 'filter', name: '篩選器', icon: '🔽', category: 'utility', defaultProps: { title: 'Filter', options: ['All','Active','Pending','Closed'] }},
    { id: 'date-range', name: '日期範圍', icon: '📅', category: 'utility', defaultProps: { title: 'Date Range' }},
    { id: 'search-box', name: '搜尋框', icon: '🔍', category: 'utility', defaultProps: { title: 'Search', placeholder: 'Search...' }},
    { id: 'rss-feed', name: 'RSS', icon: '📡', category: 'utility', defaultProps: { title: 'Latest News' }},
    { id: 'iframe', name: 'iframe 嵌入', icon: '🌐', category: 'media', defaultProps: { title: 'Embed', url: '' }},
];

const DashboardApp = {
    widgets: [],  // [{ id, type, props, colSpan }]
    selectedWidget: null,
    gridCols: 4,

    init() {
        this.renderPalette();
        this.bindEvents();
    },

    renderPalette() {
        const container = document.getElementById('dashboardWidgetList');
        if (!container) return;
        container.innerHTML = '';
        DASHBOARD_WIDGETS.forEach(w => {
            const el = document.createElement('div');
            el.className = 'widget-palette-item';
            el.draggable = true;
            el.dataset.widgetId = w.id;
            el.innerHTML = `<span class="widget-palette-icon">${w.icon}</span><span class="widget-palette-name">${w.name}</span>`;
            el.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'dashboard-widget', widgetId: w.id, defaultProps: w.defaultProps }));
            });
            // Click to add
            el.addEventListener('click', () => this.addWidget(w.id, w.defaultProps));
            container.appendChild(el);
        });
    },

    bindEvents() {
        const canvas = document.getElementById('dashboardCanvas');
        if (!canvas) return;

        canvas.addEventListener('dragover', (e) => { e.preventDefault(); canvas.classList.add('drag-over'); });
        canvas.addEventListener('dragleave', () => canvas.classList.remove('drag-over'));
        canvas.addEventListener('drop', (e) => {
            e.preventDefault();
            canvas.classList.remove('drag-over');
            try {
                const data = JSON.parse(e.dataTransfer.getData('text/plain'));
                if (data.type === 'dashboard-widget') this.addWidget(data.widgetId, data.defaultProps);
            } catch(err) {}
        });

        // Grid cols toggle
        document.querySelectorAll('.gc-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.gc-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.gridCols = parseInt(btn.dataset.cols);
                canvas.setAttribute('data-cols', btn.dataset.cols);
            });
        });

        // Widget selection
        canvas.addEventListener('click', (e) => {
            const widget = e.target.closest('.dash-widget');
            if (widget) {
                document.querySelectorAll('.dash-widget').forEach(w => w.classList.remove('selected'));
                widget.classList.add('selected');
                this.selectedWidget = widget.dataset.id;
                document.getElementById('dashSelectedWidget').textContent = widget.querySelector('.dash-widget-title')?.textContent || widget.dataset.type;
            }
        });
    },

    addWidget(widgetId, defaultProps) {
        const widget = { id: 'dw-' + Date.now(), type: widgetId, props: { ...defaultProps } };
        this.widgets.push(widget);
        this.renderCanvas();
    },

    removeWidget(id) {
        this.widgets = this.widgets.filter(w => w.id !== id);
        this.selectedWidget = null;
        this.renderCanvas();
    },

    renderCanvas() {
        const canvas = document.getElementById('dashboardCanvas');
        if (!canvas) return;
        if (this.widgets.length === 0) {
            canvas.innerHTML = '<div class="empty-state"><div class="empty-icon">📊</div><p>從左側拖拽 Widget 到此處建立 Dashboard</p><p class="empty-hint">或使用 AI 自動生成完整 Dashboard</p></div>';
            return;
        }
        canvas.innerHTML = this.widgets.map(w => this.renderWidget(w)).join('');
        // Rebind click on new widgets
        canvas.querySelectorAll('.dash-widget .dash-widget-handle').forEach(h => {
            h.addEventListener('dblclick', () => this.removeWidget(h.closest('.dash-widget').dataset.id));
        });
    },

    renderWidget(w) {
        const p = w.props;
        const def = DASHBOARD_WIDGETS.find(d => d.id === w.type);
        const icon = def ? def.icon : '📦';
        let contentHtml = '';

        switch (w.type) {
            case 'stat-number':
                contentHtml = `<div class="dash-widget-content" style="font-size:32px;">${p.value}</div>
                    <div style="font-size:13px;color:${(p.change||'').startsWith('+')?'#10b981':'#ef4444'};margin-top:4px;">${p.change||''}</div>`;
                break;
            case 'line-chart': case 'bar-chart': case 'pie-chart': case 'area-chart':
                contentHtml = `<div class="dash-widget-content chart-placeholder" style="height:120px;background:linear-gradient(135deg,rgba(99,102,241,0.08),rgba(99,102,241,0.02));border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--text-secondary);">📈 ${p.title} Chart</div>`;
                break;
            case 'gauge':
                contentHtml = `<div class="dash-widget-content" style="font-size:48px;text-align:center;">${p.value}</div>
                    <div style="text-align:center;margin-top:4px;"><div class="progress-bar-container"><div class="progress-bar-fill" style="width:${parseInt(p.value)||50}%;background:${p.color||'#10b981'};"></div></div></div>`;
                break;
            case 'progress':
                contentHtml = `<div style="font-size:18px;margin-bottom:8px;">${p.value}%</div>
                    <div class="progress-bar-container"><div class="progress-bar-fill" style="width:${p.value}%;background:${p.color||'var(--accent)'};"></div></div>`;
                break;
            case 'table':
                contentHtml = `<div style="overflow-x:auto;"><table style="width:100%;font-size:12px;border-collapse:collapse;">
                    <thead><tr>${p.headers.map(h => `<th style="text-align:left;padding:6px 8px;border-bottom:1px solid var(--border-color);color:var(--text-secondary);font-weight:600;">${h}</th>`).join('')}</tr></thead>
                    <tbody>${Array.from({length:p.rows},(_, i) => `<tr>${p.headers.map((_, j) => `<td style="padding:6px 8px;border-bottom:1px solid var(--border-color);color:var(--text-secondary);">${j===0?'#'+(1000+i):j===1?'User '+(i+1):j===2?(i%2===0?'✅':'⏳'):'$'+((Math.random()*500+50).toFixed(2))}</td>`).join('')}</tr>`).join('')}</tbody>
                </table></div>`;
                break;
            case 'list':
                contentHtml = `<div style="display:flex;flex-direction:column;gap:6px;">${p.items.map(item => `<div style="display:flex;align-items:center;gap:8px;padding:6px 8px;background:var(--bg-surface);border-radius:6px;font-size:12px;color:var(--text-secondary);"><span>●</span>${item}</div>`).join('')}</div>`;
                break;
            case 'clock':
                const now = new Date();
                contentHtml = `<div class="dash-widget-content" style="font-size:28px;font-family:'JetBrains Mono',monospace;">${now.toLocaleTimeString('zh-TW',{hour12:false})}</div><div style="font-size:12px;color:var(--text-secondary);margin-top:4px;">${now.toLocaleDateString('zh-TW')}</div>`;
                break;
            case 'weather':
                contentHtml = `<div style="text-align:center;"><div style="font-size:48px;">${p.condition==='Sunny'?'☀️':'🌤️'}</div><div style="font-size:32px;font-weight:700;margin:8px 0;">${p.temp}</div><div style="color:var(--text-secondary);">${p.condition}</div></div>`;
                break;
            case 'text-block':
                contentHtml = `<div style="font-size:13px;color:var(--text-secondary);white-space:pre-wrap;">${p.text}</div>`;
                break;
            case 'image':
                contentHtml = `<div style="height:120px;background:linear-gradient(135deg,#667eea20,#764ba220);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:24px;">📷</div>`;
                break;
            case 'map':
                contentHtml = `<div style="height:150px;background:#1a1d27;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;color:var(--text-secondary);">🗺️ Map Placeholder</div>`;
                break;
            case 'filter':
                contentHtml = `<div style="display:flex;flex-wrap:wrap;gap:4px;">${p.options.map((opt,i) => `<span style="padding:4px 10px;border-radius:6px;font-size:11px;cursor:pointer;${i===0?'background:var(--accent);color:#fff;':'background:var(--bg-surface);color:var(--text-secondary);border:1px solid var(--border-color);'}">${opt}</span>`).join('')}</div>`;
                break;
            case 'date-range':
                contentHtml = `<div style="display:flex;gap:8px;align-items:center;"><input type="date" style="flex:1;padding:6px 8px;background:var(--bg-surface);border:1px solid var(--border-color);border-radius:6px;color:var(--text-primary);font-size:12px;"><span style="color:var(--text-secondary);">→</span><input type="date" style="flex:1;padding:6px 8px;background:var(--bg-surface);border:1px solid var(--border-color);border-radius:6px;color:var(--text-primary);font-size:12px;"></div>`;
                break;
            case 'search-box':
                contentHtml = `<input type="text" placeholder="${p.placeholder||'Search...'}" style="width:100%;padding:8px 12px;background:var(--bg-surface);border:1px solid var(--border-color);border-radius:8px;color:var(--text-primary);font-size:12px;box-sizing:border-box;outline:none;">`;
                break;
            case 'rss-feed':
                contentHtml = `<div style="display:flex;flex-direction:column;gap:8px;">${['News Item 1','News Item 2','News Item 3'].map(n => `<div style="padding:8px;background:var(--bg-surface);border-radius:6px;font-size:12px;color:var(--text-secondary);border-left:3px solid var(--accent);">${n}</div>`).join('')}</div>`;
                break;
            case 'iframe':
                contentHtml = `<div style="height:150px;background:#1a1d27;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;color:var(--text-secondary);">🌐 ${p.url||'Embed URL'}</div>`;
                break;
            default:
                contentHtml = `<div style="font-size:14px;color:var(--text-secondary);text-align:center;">${icon} ${w.type}</div>`;
        }

        return `<div class="dash-widget widget-${def?.category||'stat'}" data-id="${w.id}" data-type="${w.type}">
            <span class="dash-widget-handle" title="雙擊刪除">⠿</span>
            <div class="dash-widget-title">${p.title}</div>
            <div class="dash-widget-content">${contentHtml}</div>
        </div>`;
    }
};
