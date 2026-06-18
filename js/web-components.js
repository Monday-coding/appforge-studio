/* ═══════════════════════════════════════════════════════════════
   Web Components — Web App 網頁元件庫
   ═══════════════════════════════════════════════════════════════ */
const WEB_COMPONENTS = {
    'web-layout': [
        { id: 'navbar', name: '導航欄', icon: '🧭', defaultProps: { brand: 'My Brand', links: ['Home', 'About', 'Services', 'Contact'] }},
        { id: 'footer', name: '頁尾', icon: '🔻', defaultProps: { copyright: '© 2025 My Brand', links: ['Privacy', 'Terms', 'Contact'] }},
        { id: 'sidebar', name: '側邊欄', icon: '📑', defaultProps: { items: ['Dashboard', 'Analytics', 'Settings', 'Profile'] }},
        { id: 'hero', name: 'Hero 區塊', icon: '🚀', defaultProps: { title: 'Build Something Amazing', subtitle: 'The fastest way to create web apps', cta: 'Get Started' }},
        { id: 'container', name: '容器區塊', icon: '📦', defaultProps: { maxWidth: '1200px', padding: '24px' }},
    ],
    'web-sections': [
        { id: 'feature-grid', name: '特色展示', icon: '✨', defaultProps: { cols: 3, items: ['Fast', 'Secure', 'Scalable'] }},
        { id: 'pricing-table', name: '價格方案', icon: '💰', defaultProps: { plans: ['Free', 'Pro', 'Enterprise'] }},
        { id: 'testimonial', name: '用戶評價', icon: '💬', defaultProps: { name: 'John D.', role: 'CEO', text: 'Amazing product!' }},
        { id: 'cta-section', name: 'CTA 區塊', icon: '📢', defaultProps: { title: 'Ready to Start?', btnText: 'Sign Up Now' }},
        { id: 'faq-section', name: 'FAQ 區塊', icon: '❓', defaultProps: { items: ['What is it?', 'How much?', 'Is it free?'] }},
        { id: 'card-grid', name: '卡片網格', icon: '🃏', defaultProps: { cols: 3, items: ['Card 1', 'Card 2', 'Card 3'] }},
        { id: 'stats-section', name: '統計展示', icon: '📊', defaultProps: { items: ['10K+ Users', '99.9% Uptime', '500+ Projects'] }},
        { id: 'team-section', name: '團隊展示', icon: '👥', defaultProps: { members: ['Alice', 'Bob', 'Charlie'] }},
    ],
    'web-forms': [
        { id: 'contact-form', name: '聯繫表單', icon: '📧', defaultProps: { fields: ['Name', 'Email', 'Message'] }},
        { id: 'newsletter', name: '訂閱區', icon: '📨', defaultProps: { placeholder: 'Enter your email' }},
        { id: 'search-bar', name: '搜尋欄', icon: '🔍', defaultProps: { placeholder: 'Search...' }},
        { id: 'login-form', name: '登入表單', icon: '🔐', defaultProps: { showRegister: true }},
    ],
    'web-media': [
        { id: 'image-gallery', name: '圖片畫廊', icon: '🖼️', defaultProps: { cols: 3, count: 6 }},
        { id: 'video-hero', name: '影片 Banner', icon: '🎬', defaultProps: { placeholder: 'Video embed area' }},
        { id: 'logo-strip', name: 'Logo 條', icon: '🏢', defaultProps: { count: 5 }},
        { id: 'icon-grid', name: '圖示網格', icon: '🔷', defaultProps: { cols: 4, count: 8 }},
    ]
};

const WebApp = {
    pages: [{ id: 'page-1', name: 'Home' }],
    currentPage: 'page-1',
    components: {},  // pageId -> [{ id, type, props, x, y }]

    init() {
        this.renderPalette();
        this.bindEvents();
        this.pages.forEach(p => { this.components[p.id] = []; });
    },

    renderPalette() {
        Object.entries(WEB_COMPONENTS).forEach(([category, items]) => {
            const container = document.getElementById(`wc-category-${category}`);
            if (!container) return;
            items.forEach(comp => {
                const el = document.createElement('div');
                el.className = 'wc-palette-item';
                el.draggable = true;
                el.dataset.componentId = comp.id;
                el.innerHTML = `<span class="wc-palette-icon">${comp.icon}</span><span class="wc-palette-name">${comp.name}</span>`;
                el.addEventListener('dragstart', (e) => {
                    e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'web-component', componentId: comp.id, defaultProps: comp.defaultProps }));
                });
                container.appendChild(el);
            });
        });
    },

    bindEvents() {
        // Drop on web viewport
        const viewport = document.getElementById('webViewport');
        if (!viewport) return;
        viewport.addEventListener('dragover', (e) => { e.preventDefault(); viewport.classList.add('drag-over'); });
        viewport.addEventListener('dragleave', () => { viewport.classList.remove('drag-over'); });
        viewport.addEventListener('drop', (e) => {
            e.preventDefault();
            viewport.classList.remove('drag-over');
            try {
                const data = JSON.parse(e.dataTransfer.getData('text/plain'));
                if (data.type === 'web-component') this.addComponent(data.componentId, data.defaultProps);
            } catch(err) {}
        });

        // Add page button
        const addPageBtn = document.getElementById('addPageBtn');
        if (addPageBtn) {
            addPageBtn.addEventListener('click', () => this.addPage());
        }
        this.renderPageTabs();

        // Responsive breakpoints
        document.querySelectorAll('.bp-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.bp-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const bp = btn.dataset.bp;
                const workspace = document.getElementById('workspace');
                workspace.removeAttribute('data-bp');
                if (bp !== 'desktop') workspace.setAttribute('data-bp', bp);
            });
        });
    },

    addPage() {
        const id = 'page-' + (this.pages.length + 1);
        const name = 'Page ' + (this.pages.length + 1);
        this.pages.push({ id, name });
        this.components[id] = [];
        this.currentPage = id;
        this.renderPageTabs();
        this.renderViewport();
    },

    renderPageTabs() {
        const tabs = document.getElementById('webPageTabs');
        if (!tabs) return;
        tabs.innerHTML = '';
        this.pages.forEach(page => {
            const tab = document.createElement('div');
            tab.className = 'screen-tab' + (page.id === this.currentPage ? ' active' : '');
            tab.textContent = page.name;
            tab.addEventListener('click', () => { this.currentPage = page.id; this.renderPageTabs(); this.renderViewport(); });
            tabs.appendChild(tab);
        });
    },

    addComponent(componentId, defaultProps) {
        const comp = { id: 'wc-' + Date.now(), type: componentId, props: { ...defaultProps } };
        if (!this.components[this.currentPage]) this.components[this.currentPage] = [];
        this.components[this.currentPage].push(comp);
        this.renderViewport();
    },

    renderViewport() {
        const viewport = document.getElementById('webViewport');
        if (!viewport) return;
        const comps = this.components[this.currentPage] || [];
        if (comps.length === 0) {
            viewport.innerHTML = '<div class="empty-state" id="webEmptyState"><div class="empty-icon">🌐</div><p>從左側拖拽網頁元件到此處</p><p class="empty-hint">或使用 AI 生成整個頁面</p></div>';
            return;
        }
        viewport.innerHTML = comps.map(c => this.renderComponent(c)).join('');
    },

    renderComponent(comp) {
        const p = comp.props;
        switch (comp.type) {
            case 'navbar':
                return `<div class="web-comp" data-id="${comp.id}" style="display:flex;justify-content:space-between;align-items:center;padding:16px 32px;background:#f8f9fa;border-bottom:1px solid #e0e0e0;">
                    <div style="font-weight:700;font-size:18px;color:#333;">${p.brand}</div>
                    <div style="display:flex;gap:24px;">${p.links.map(l => `<a style="text-decoration:none;color:#555;font-size:14px;">${l}</a>`).join('')}</div>
                </div>`;
            case 'hero':
                return `<div class="web-comp" data-id="${comp.id}" style="text-align:center;padding:80px 40px;background:linear-gradient(135deg,#667eea,#764ba2);color:#fff;">
                    <h1 style="font-size:48px;margin:0 0 16px;">${p.title}</h1>
                    <p style="font-size:20px;opacity:0.9;margin-bottom:32px;">${p.subtitle}</p>
                    <button style="padding:14px 32px;background:#fff;color:#667eea;border:none;border-radius:8px;font-size:16px;font-weight:600;cursor:pointer;">${p.cta}</button>
                </div>`;
            case 'footer':
                return `<div class="web-comp" data-id="${comp.id}" style="padding:24px 32px;background:#f1f3f4;text-align:center;color:#777;font-size:13px;">
                    <div style="display:flex;gap:24px;justify-content:center;margin-bottom:12px;">${p.links.map(l => `<a style="color:#555;text-decoration:none;">${l}</a>`).join('')}</div>
                    <p>${p.copyright}</p>
                </div>`;
            case 'feature-grid':
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;background:#fff;">
                    <div style="display:grid;grid-template-columns:repeat(${p.cols},1fr);gap:24px;">${p.items.map(item => `
                    <div style="text-align:center;padding:24px;">
                        <div style="font-size:32px;margin-bottom:12px;">⚡</div>
                        <h3 style="margin:0 0 8px;color:#333;">${item}</h3>
                        <p style="color:#777;font-size:14px;margin:0;">Lorem ipsum dolor sit amet</p>
                    </div>`).join('')}</div>
                </div>`;
            case 'pricing-table':
                const colors = ['#667eea','#764ba2','#f093fb'];
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;background:#fff;text-align:center;">
                    <h2 style="margin-bottom:32px;color:#333;">Pricing</h2>
                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;max-width:900px;margin:0 auto;">
                    ${p.plans.map((plan, i) => `<div style="border:1px solid #e0e0e0;border-radius:12px;padding:32px;background:#fff;${i===1?'border-color:'+colors[1]+';transform:scale(1.05);':''}">
                        <h3 style="color:#333;">${plan}</h3>
                        <div style="font-size:36px;font-weight:700;color:${colors[i]};margin:16px 0;">$${(i+1)*9}/mo</div>
                        <ul style="list-style:none;padding:0;text-align:left;color:#555;font-size:14px;">${'<li style="padding:4px 0;">✓ Feature ${i+1}</li>'.repeat(3)}</ul>
                    </div>`).join('')}</div>
                </div>`;
            case 'testimonial':
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;background:#f8f9fa;text-align:center;">
                    <div style="font-size:48px;color:#667eea;">❝</div>
                    <p style="font-size:20px;color:#333;max-width:600px;margin:16px auto;">"${p.text}"</p>
                    <div style="font-weight:600;color:#333;">${p.name}</div>
                    <div style="color:#777;font-size:14px;">${p.role}</div>
                </div>`;
            case 'cta-section':
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;background:linear-gradient(135deg,#667eea,#764ba2);text-align:center;color:#fff;">
                    <h2 style="font-size:32px;margin:0 0 16px;">${p.title}</h2>
                    <button style="padding:14px 32px;background:#fff;color:#667eea;border:none;border-radius:8px;font-size:16px;font-weight:600;cursor:pointer;">${p.btnText}</button>
                </div>`;
            case 'faq-section':
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;max-width:700px;margin:0 auto;">
                    <h2 style="text-align:center;color:#333;margin-bottom:32px;">FAQ</h2>
                    ${p.items.map((q, i) => `<div style="border-bottom:1px solid #e0e0e0;padding:16px 0;">
                        <div style="font-weight:600;color:#333;cursor:pointer;">${q}</div>
                        <div style="color:#777;font-size:14px;margin-top:8px;display:${i===0?'block':'none'};">Answer to: ${q}. Lorem ipsum dolor sit amet.</div>
                    </div>`).join('')}
                </div>`;
            case 'card-grid':
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;">
                    <div style="display:grid;grid-template-columns:repeat(${p.cols},1fr);gap:24px;">
                    ${p.items.map(item => `<div style="background:#fff;border:1px solid #e0e0e0;border-radius:12px;overflow:hidden;">
                        <div style="height:120px;background:linear-gradient(135deg,#667eea20,#764ba220);"></div>
                        <div style="padding:16px;"><h3 style="margin:0 0 8px;color:#333;">${item}</h3><p style="color:#777;font-size:14px;margin:0;">Description text</p></div>
                    </div>`).join('')}</div>
                </div>`;
            case 'stats-section':
                const numbers = ['10K+', '99.9%', '500+', '24/7'];
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;background:#fff;">
                    <div style="display:grid;grid-template-columns:repeat(${Math.min(p.items.length,4)},1fr);gap:24px;text-align:center;">
                    ${p.items.map((item, i) => `<div><div style="font-size:36px;font-weight:700;color:#667eea;">${numbers[i]||'100+'}</div><div style="color:#777;margin-top:8px;">${item}</div></div>`).join('')}</div>
                </div>`;
            case 'contact-form':
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;max-width:500px;margin:0 auto;">
                    <div style="display:flex;flex-direction:column;gap:16px;">
                        ${p.fields.map(f => `<div><label style="display:block;font-size:13px;font-weight:600;color:#555;margin-bottom:4px;">${f}</label><input style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;font-size:14px;box-sizing:border-box;" placeholder="${f}"></div>`).join('')}
                        <button style="padding:12px;background:#667eea;color:#fff;border:none;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer;">Send Message</button>
                    </div>
                </div>`;
            case 'newsletter':
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;background:#f8f9fa;text-align:center;">
                    <h3 style="color:#333;margin-bottom:16px;">Subscribe to Newsletter</h3>
                    <div style="display:flex;gap:8px;max-width:400px;margin:0 auto;">
                        <input style="flex:1;padding:10px;border:1px solid #ddd;border-radius:8px;font-size:14px;box-sizing:border-box;" placeholder="${p.placeholder}">
                        <button style="padding:10px 24px;background:#667eea;color:#fff;border:none;border-radius:8px;font-size:14px;cursor:pointer;">Subscribe</button>
                    </div>
                </div>`;
            case 'team-section':
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;text-align:center;">
                    <h2 style="color:#333;margin-bottom:32px;">Our Team</h2>
                    <div style="display:flex;gap:32px;justify-content:center;">
                    ${p.members.map(m => `<div><div style="width:80px;height:80px;border-radius:50%;background:linear-gradient(135deg,#667eea,#764ba2);margin:0 auto 12px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:28px;font-weight:700;">${m[0]}</div><div style="font-weight:600;color:#333;">${m}</div><div style="color:#777;font-size:13px;">Developer</div></div>`).join('')}</div>
                </div>`;
            case 'image-gallery':
                const colors2 = ['#ff6b6b','#feca57','#48dbfb','#ff9ff3','#54a0ff','#5f27cd','#01a3a4','#f368e0'];
                return `<div class="web-comp" data-id="${comp.id}" style="padding:48px 32px;">
                    <div style="display:grid;grid-template-columns:repeat(${p.cols},1fr);gap:16px;">
                    ${Array.from({length:p.count},(_, i) => `<div style="aspect-ratio:1;background:${colors2[i%colors2.length]};border-radius:8px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px;">📷</div>`).join('')}
                    </div>
                </div>`;
            case 'sidebar':
                return `<div class="web-comp" data-id="${comp.id}" style="width:240px;background:#f8f9fa;padding:16px;border-right:1px solid #e0e0e0;">
                    ${p.items.map((item, i) => `<div style="padding:10px 12px;border-radius:6px;cursor:pointer;${i===0?'background:#667eea;color:#fff;':'color:#555;margin-bottom:4px;'}">${item}</div>`).join('')}
                </div>`;
            default:
                return `<div class="web-comp" data-id="${comp.id}" style="padding:32px;text-align:center;color:#999;border:1px dashed #ddd;border-radius:8px;margin:16px;">${comp.type}</div>`;
        }
    }
};
