/* ═══════════════════════════════════════════════════════════════
   AppForge Studio — Component Library
   Defines all draggable mobile UI components with their
   properties, rendering, and property schemas.
   ═══════════════════════════════════════════════════════════════ */

const COMPONENTS = {
    // ═════════ BASIC COMPONENTS ═════════
    text: {
        type: 'text',
        label: '文字',
        icon: '📝',
        category: 'basic',
        description: '段落文字',
        defaultProps: {
            text: '這是一段文字內容。',
            fontSize: 14,
            fontWeight: '400',
            color: '#374151',
            textAlign: 'left',
            lineHeight: 1.5,
            letterSpacing: 0,
            padding: { top: 8, right: 16, bottom: 8, left: 16 },
            margin: { top: 0, right: 0, bottom: 0, left: 0 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'text', label: '文字', type: 'textarea' },
            ]},
            { group: '文字樣式', props: [
                { key: 'fontSize', label: '大小', type: 'range', min: 8, max: 48, unit: 'px' },
                { key: 'fontWeight', label: '粗細', type: 'select', options: [
                    { v: '300', l: '細體' }, { v: '400', l: '正常' },
                    { v: '500', l: '中等' }, { v: '600', l: '半粗' },
                    { v: '700', l: '粗體' }, { v: '800', l: '特粗' },
                ]},
                { key: 'color', label: '顏色', type: 'color' },
                { key: 'textAlign', label: '對齊', type: 'select', options: [
                    { v: 'left', l: '靠左' }, { v: 'center', l: '置中' },
                    { v: 'right', l: '靠右' }, { v: 'justify', l: '兩端' },
                ]},
                { key: 'lineHeight', label: '行高', type: 'range', min: 1, max: 3, step: 0.1 },
                { key: 'letterSpacing', label: '字距', type: 'range', min: -2, max: 10, step: 0.5, unit: 'px' },
            ]},
            { group: '間距', type: 'spacing' },
        ],
        render(props) {
            const s = this.buildStyle(props);
            return `<div class="comp-text" style="${s}">${this.escapeHtml(props.text)}</div>`;
        },
        buildStyle(p) {
            return `font-size:${p.fontSize}px;font-weight:${p.fontWeight};color:${p.color};text-align:${p.textAlign};line-height:${p.lineHeight};letter-spacing:${p.letterSpacing}px;padding:${p.padding.top}px ${p.padding.right}px ${p.padding.bottom}px ${p.padding.left}px;margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;`;
        },
        escapeHtml(s) {
            return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        },
    },

    heading: {
        type: 'heading',
        label: '標題',
        icon: '🔍',
        category: 'basic',
        description: '大標題文字',
        defaultProps: {
            text: '標題',
            level: 'h1',
            fontSize: 28,
            fontWeight: '700',
            color: '#111827',
            textAlign: 'left',
            padding: { top: 12, right: 16, bottom: 4, left: 16 },
            margin: { top: 0, right: 0, bottom: 0, left: 0 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'text', label: '文字', type: 'text' },
                { key: 'level', label: '層級', type: 'select', options: [
                    { v: 'h1', l: 'H1' }, { v: 'h2', l: 'H2' }, { v: 'h3', l: 'H3' },
                ]},
            ]},
            { group: '樣式', props: [
                { key: 'fontSize', label: '大小', type: 'range', min: 16, max: 48, unit: 'px' },
                { key: 'fontWeight', label: '粗細', type: 'select', options: [
                    { v: '400', l: '正常' }, { v: '600', l: '半粗' }, { v: '700', l: '粗體' }, { v: '800', l: '特粗' },
                ]},
                { key: 'color', label: '顏色', type: 'color' },
                { key: 'textAlign', label: '對齊', type: 'select', options: [
                    { v: 'left', l: '靠左' }, { v: 'center', l: '置中' }, { v: 'right', l: '靠右' },
                ]},
            ]},
            { group: '間距', type: 'spacing' },
        ],
        render(props) {
            const p = props;
            const s = `font-size:${p.fontSize}px;font-weight:${p.fontWeight};color:${p.color};text-align:${p.textAlign};padding:${p.padding.top}px ${p.padding.right}px ${p.padding.bottom}px ${p.padding.left}px;margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;line-height:1.2;`;
            return `<${p.level} style="${s}">${COMPONENTS.text.escapeHtml(p.text)}</${p.level}>`;
        },
    },

    button: {
        type: 'button',
        label: '按鈕',
        icon: '🔘',
        category: 'basic',
        description: '可點擊按鈕',
        defaultProps: {
            text: '按鈕',
            fontSize: 16,
            fontWeight: '600',
            textColor: '#ffffff',
            bgColor: '#6366f1',
            borderRadius: 12,
            paddingV: 14,
            paddingH: 24,
            fullWidth: true,
            icon: '',
            shadow: true,
            margin: { top: 8, right: 16, bottom: 8, left: 16 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'text', label: '文字', type: 'text' },
                { key: 'icon', label: '圖標', type: 'text', placeholder: 'emoji' },
            ]},
            { group: '樣式', props: [
                { key: 'fontSize', label: '字體', type: 'range', min: 10, max: 24, unit: 'px' },
                { key: 'fontWeight', label: '粗細', type: 'select', options: [
                    { v: '400', l: '正常' }, { v: '500', l: '中等' }, { v: '600', l: '半粗' }, { v: '700', l: '粗體' },
                ]},
                { key: 'textColor', label: '文字色', type: 'color' },
                { key: 'bgColor', label: '背景色', type: 'color' },
                { key: 'borderRadius', label: '圓角', type: 'range', min: 0, max: 30, unit: 'px' },
                { key: 'paddingV', label: '上下間距', type: 'range', min: 4, max: 30, unit: 'px' },
                { key: 'paddingH', label: '左右間距', type: 'range', min: 4, max: 40, unit: 'px' },
                { key: 'fullWidth', label: '全寬', type: 'toggle' },
                { key: 'shadow', label: '陰影', type: 'toggle' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            const shadow = p.shadow ? `box-shadow:0 4px 12px ${p.bgColor}44;` : '';
            const width = p.fullWidth ? 'width:100%;' : 'display:inline-flex;';
            const iconHtml = p.icon ? `<span style="margin-right:6px;">${p.icon}</span>` : '';
            return `<div style="padding:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;">
                <div style="${width}display:flex;align-items:center;justify-content:center;font-size:${p.fontSize}px;font-weight:${p.fontWeight};color:${p.textColor};background:${p.bgColor};border-radius:${p.borderRadius}px;padding:${p.paddingV}px ${p.paddingH}px;cursor:pointer;${shadow}transition:transform 0.15s;">${iconHtml}${COMPONENTS.text.escapeHtml(p.text)}</div>
            </div>`;
        },
    },

    // ═════════ LAYOUT COMPONENTS ═════════
    container: {
        type: 'container',
        label: '容器',
        icon: '🔲',
        category: 'layout',
        description: '彈性佈局容器',
        defaultProps: {
            direction: 'column',
            justify: 'flex-start',
            align: 'stretch',
            gap: 8,
            bgColor: 'transparent',
            borderRadius: 0,
            padding: { top: 12, right: 12, bottom: 12, left: 12 },
            margin: { top: 0, right: 16, bottom: 0, left: 16 },
        },
        propsSchema: [
            { group: '佈局', props: [
                { key: 'direction', label: '方向', type: 'select', options: [
                    { v: 'row', l: '水平' }, { v: 'column', l: '垂直' },
                ]},
                { key: 'justify', label: '主軸', type: 'select', options: [
                    { v: 'flex-start', l: '起始' }, { v: 'center', l: '置中' },
                    { v: 'flex-end', l: '結束' }, { v: 'space-between', l: '兩端' }, { v: 'space-around', l: '環繞' },
                ]},
                { key: 'align', label: '交叉軸', type: 'select', options: [
                    { v: 'flex-start', l: '起始' }, { v: 'center', l: '置中' },
                    { v: 'flex-end', l: '結束' }, { v: 'stretch', l: '拉伸' },
                ]},
                { key: 'gap', label: '間距', type: 'range', min: 0, max: 40, unit: 'px' },
            ]},
            { group: '外觀', props: [
                { key: 'bgColor', label: '背景色', type: 'color' },
                { key: 'borderRadius', label: '圓角', type: 'range', min: 0, max: 30, unit: 'px' },
            ]},
            { group: '間距', type: 'spacing' },
        ],
        render(props) {
            const p = props;
            const bg = p.bgColor !== 'transparent' ? `background:${p.bgColor};` : '';
            return `<div style="display:flex;flex-direction:${p.direction};justify-content:${p.justify};align-items:${p.align};gap:${p.gap}px;${bg}border-radius:${p.borderRadius}px;padding:${p.padding.top}px ${p.padding.right}px ${p.padding.bottom}px ${p.padding.left}px;margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;">${p.children || '<div style="color:#9ca3af;font-size:12px;text-align:center;padding:20px;">放入子元件</div>'}</div>`;
        },
    },

    card: {
        type: 'card',
        label: '卡片',
        icon: '🃏',
        category: 'layout',
        description: '陰影卡片容器',
        defaultProps: {
            title: '卡片標題',
            subtitle: '',
            bgColor: '#ffffff',
            borderRadius: 16,
            shadow: true,
            borderColor: '#e5e7eb',
            borderWidth: 0,
            padding: 16,
            margin: { top: 8, right: 16, bottom: 8, left: 16 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'title', label: '標題', type: 'text' },
                { key: 'subtitle', label: '副標題', type: 'text' },
            ]},
            { group: '樣式', props: [
                { key: 'bgColor', label: '背景色', type: 'color' },
                { key: 'borderRadius', label: '圓角', type: 'range', min: 0, max: 30, unit: 'px' },
                { key: 'borderWidth', label: '邊框', type: 'range', min: 0, max: 5, unit: 'px' },
                { key: 'borderColor', label: '邊框色', type: 'color' },
                { key: 'shadow', label: '陰影', type: 'toggle' },
                { key: 'padding', label: '內距', type: 'range', min: 0, max: 40, unit: 'px' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            const shadow = p.shadow ? 'box-shadow:0 2px 12px rgba(0,0,0,0.08);' : '';
            const border = p.borderWidth > 0 ? `border:${p.borderWidth}px solid ${p.borderColor};` : '';
            const subtitleHtml = p.subtitle ? `<div style="font-size:13px;color:#6b7280;margin-top:2px;">${COMPONENTS.text.escapeHtml(p.subtitle)}</div>` : '';
            const titleHtml = p.title ? `<div style="font-size:16px;font-weight:700;color:#111827;margin-bottom:8px;">${COMPONENTS.text.escapeHtml(p.title)}</div>${subtitleHtml}` : '';
            return `<div style="background:${p.bgColor};border-radius:${p.borderRadius}px;${shadow}${border}padding:${p.padding}px;margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;">${titleHtml}<div style="font-size:14px;color:#374151;">卡片內容區域</div></div>`;
        },
    },

    divider: {
        type: 'divider',
        label: '分隔線',
        icon: '➖',
        category: 'layout',
        description: '水平分隔線',
        defaultProps: {
            color: '#e5e7eb',
            thickness: 1,
            margin: { top: 8, right: 16, bottom: 8, left: 16 },
        },
        propsSchema: [
            { group: '樣式', props: [
                { key: 'color', label: '顏色', type: 'color' },
                { key: 'thickness', label: '粗細', type: 'range', min: 1, max: 10, unit: 'px' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            return `<hr style="border:none;border-top:${p.thickness}px solid ${p.color};margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;">`;
        },
    },

    spacer: {
        type: 'spacer',
        label: '間距',
        icon: '↕️',
        category: 'layout',
        description: '垂直空白間距',
        defaultProps: {
            height: 24,
        },
        propsSchema: [
            { group: '樣式', props: [
                { key: 'height', label: '高度', type: 'range', min: 4, max: 100, unit: 'px' },
            ]},
        ],
        render(props) {
            return `<div style="height:${props.height}px;"></div>`;
        },
    },

    // ═════════ FORM COMPONENTS ═════════
    textInput: {
        type: 'textInput',
        label: '文字輸入',
        icon: '⌨️',
        category: 'form',
        description: '單行文字輸入框',
        defaultProps: {
            placeholder: '請輸入...',
            label: '標籤',
            bgColor: '#f9fafb',
            borderColor: '#e5e7eb',
            borderRadius: 10,
            textColor: '#111827',
            fontSize: 15,
            margin: { top: 8, right: 16, bottom: 8, left: 16 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'label', label: '標籤', type: 'text' },
                { key: 'placeholder', label: '佔位文字', type: 'text' },
            ]},
            { group: '樣式', props: [
                { key: 'bgColor', label: '背景色', type: 'color' },
                { key: 'borderColor', label: '邊框色', type: 'color' },
                { key: 'textColor', label: '文字色', type: 'color' },
                { key: 'borderRadius', label: '圓角', type: 'range', min: 0, max: 20, unit: 'px' },
                { key: 'fontSize', label: '字體', type: 'range', min: 10, max: 20, unit: 'px' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            const labelHtml = p.label ? `<div style="font-size:13px;font-weight:600;color:#374151;margin-bottom:6px;">${COMPONENTS.text.escapeHtml(p.label)}</div>` : '';
            return `<div style="margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;">${labelHtml}
                <div style="background:${p.bgColor};border:1.5px solid ${p.borderColor};border-radius:${p.borderRadius}px;padding:12px 14px;font-size:${p.fontSize}px;color:${p.textColor};">${COMPONENTS.text.escapeHtml(p.placeholder)}</div>
            </div>`;
        },
    },

    textArea: {
        type: 'textArea',
        label: '多行輸入',
        icon: '📋',
        category: 'form',
        description: '多行文字輸入框',
        defaultProps: {
            placeholder: '請輸入內容...',
            label: '備註',
            rows: 3,
            bgColor: '#f9fafb',
            borderColor: '#e5e7eb',
            borderRadius: 10,
            margin: { top: 8, right: 16, bottom: 8, left: 16 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'label', label: '標籤', type: 'text' },
                { key: 'placeholder', label: '佔位文字', type: 'text' },
                { key: 'rows', label: '行數', type: 'range', min: 1, max: 8 },
            ]},
            { group: '樣式', props: [
                { key: 'bgColor', label: '背景色', type: 'color' },
                { key: 'borderColor', label: '邊框色', type: 'color' },
                { key: 'borderRadius', label: '圓角', type: 'range', min: 0, max: 20, unit: 'px' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            const labelHtml = p.label ? `<div style="font-size:13px;font-weight:600;color:#374151;margin-bottom:6px;">${COMPONENTS.text.escapeHtml(p.label)}</div>` : '';
            return `<div style="margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;">${labelHtml}
                <div style="background:${p.bgColor};border:1.5px solid ${p.borderColor};border-radius:${p.borderRadius}px;padding:12px 14px;min-height:${p.rows * 22}px;font-size:15px;color:#9ca3af;">${COMPONENTS.text.escapeHtml(p.placeholder)}</div>
            </div>`;
        },
    },

    switch: {
        type: 'switch',
        label: '開關',
        icon: '🎚️',
        category: 'form',
        description: '開關切換器',
        defaultProps: {
            label: '通知',
            checked: true,
            activeColor: '#6366f1',
            margin: { top: 8, right: 16, bottom: 8, left: 16 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'label', label: '標籤', type: 'text' },
                { key: 'checked', label: '已開啟', type: 'toggle' },
            ]},
            { group: '樣式', props: [
                { key: 'activeColor', label: '啟用色', type: 'color' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            const bg = p.checked ? p.activeColor : '#d1d5db';
            const pos = p.checked ? 'translateX(22px)' : 'translateX(0)';
            return `<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;">
                <span style="font-size:15px;color:#374151;font-weight:500;">${COMPONENTS.text.escapeHtml(p.label)}</span>
                <div style="width:48px;height:28px;background:${bg};border-radius:14px;position:relative;transition:background 0.3s;">
                    <div style="position:absolute;top:2px;left:2px;width:24px;height:24px;background:#fff;border-radius:50%;box-shadow:0 2px 4px rgba(0,0,0,0.2);transition:transform 0.3s;transform:${pos};"></div>
                </div>
            </div>`;
        },
    },

    // ═════════ MEDIA COMPONENTS ═════════
    image: {
        type: 'image',
        label: '圖片',
        icon: '🖼️',
        category: 'media',
        description: '網路圖片',
        defaultProps: {
            src: 'https://picsum.photos/400/200',
            alt: '圖片',
            width: '100%',
            height: 200,
            borderRadius: 12,
            objectFit: 'cover',
            margin: { top: 8, right: 16, bottom: 8, left: 16 },
        },
        propsSchema: [
            { group: '來源', props: [
                { key: 'src', label: '網址', type: 'text' },
                { key: 'alt', label: '替代文字', type: 'text' },
            ]},
            { group: '尺寸', props: [
                { key: 'width', label: '寬度', type: 'select', options: [
                    { v: '100%', l: '滿寬' }, { v: 'auto', l: '自動' },
                ]},
                { key: 'height', label: '高度', type: 'range', min: 50, max: 500, unit: 'px' },
                { key: 'objectFit', label: '裁切', type: 'select', options: [
                    { v: 'cover', l: '填滿' }, { v: 'contain', l: '包含' },
                    { v: 'fill', l: '拉伸' }, { v: 'none', l: '原始' },
                ]},
                { key: 'borderRadius', label: '圓角', type: 'range', min: 0, max: 50, unit: 'px' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            return `<div style="margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;">
                <img src="${p.src}" alt="${COMPONENTS.text.escapeHtml(p.alt)}" style="width:${p.width};height:${p.height}px;object-fit:${p.objectFit};border-radius:${p.borderRadius}px;display:block;" onerror="this.src='https://via.placeholder.com/400x200/e5e7eb/9ca3af?text=Image'">
            </div>`;
        },
    },

    avatar: {
        type: 'avatar',
        label: '頭像',
        icon: '👤',
        category: 'media',
        description: '圓形頭像',
        defaultProps: {
            src: 'https://i.pravatar.cc/150',
            size: 56,
            borderRadius: 28,
            margin: { top: 8, right: 16, bottom: 8, left: 16 },
        },
        propsSchema: [
            { group: '來源', props: [
                { key: 'src', label: '網址', type: 'text' },
            ]},
            { group: '尺寸', props: [
                { key: 'size', label: '大小', type: 'range', min: 32, max: 120, unit: 'px' },
                { key: 'borderRadius', label: '圓角', type: 'range', min: 0, max: 60, unit: 'px' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            return `<div style="margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;">
                <img src="${p.src}" style="width:${p.size}px;height:${p.size}px;border-radius:${p.borderRadius}px;object-fit:cover;display:block;" onerror="this.src='https://via.placeholder.com/56/6366f1/fff?text=A'">
            </div>`;
        },
    },

    icon: {
        type: 'icon',
        label: '圖標',
        icon: '⭐',
        category: 'media',
        description: 'Emoji 圖標',
        defaultProps: {
            emoji: '⭐',
            size: 32,
            margin: { top: 8, right: 16, bottom: 8, left: 16 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'emoji', label: '圖標', type: 'text' },
            ]},
            { group: '尺寸', props: [
                { key: 'size', label: '大小', type: 'range', min: 12, max: 80, unit: 'px' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            return `<div style="margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;font-size:${p.size}px;line-height:1;">${COMPONENTS.text.escapeHtml(p.emoji)}</div>`;
        },
    },

    // ═════════ NAVIGATION COMPONENTS ═════════
    navBar: {
        type: 'navBar',
        label: '導航欄',
        icon: '📊',
        category: 'navigation',
        description: '頂部導航欄',
        defaultProps: {
            title: '首頁',
            leftIcon: '←',
            rightIcon: '⋯',
            bgColor: '#ffffff',
            textColor: '#111827',
            borderBottom: true,
            margin: { top: 0, right: 0, bottom: 0, left: 0 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'title', label: '標題', type: 'text' },
                { key: 'leftIcon', label: '左圖標', type: 'text' },
                { key: 'rightIcon', label: '右圖標', type: 'text' },
            ]},
            { group: '樣式', props: [
                { key: 'bgColor', label: '背景色', type: 'color' },
                { key: 'textColor', label: '文字色', type: 'color' },
                { key: 'borderBottom', label: '底邊框', type: 'toggle' },
            ]},
        ],
        render(props) {
            const p = props;
            const border = p.borderBottom ? 'border-bottom:1px solid #e5e7eb;' : '';
            return `<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:${p.bgColor};${border}">
                <span style="font-size:22px;color:${p.textColor};min-width:32px;">${COMPONENTS.text.escapeHtml(p.leftIcon)}</span>
                <span style="font-size:17px;font-weight:600;color:${p.textColor};">${COMPONENTS.text.escapeHtml(p.title)}</span>
                <span style="font-size:22px;color:${p.textColor};min-width:32px;text-align:right;">${COMPONENTS.text.escapeHtml(p.rightIcon)}</span>
            </div>`;
        },
    },

    tabBar: {
        type: 'tabBar',
        label: '底部分頁',
        icon: '📍',
        category: 'navigation',
        description: '底部 Tab 導航',
        defaultProps: {
            tabs: '🏠 首頁, 🔍 搜尋, ❤️ 收藏, 👤 我的',
            activeIndex: 0,
            bgColor: '#ffffff',
            activeColor: '#6366f1',
            textColor: '#9ca3af',
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'tabs', label: '分頁 (逗號分隔)', type: 'textarea' },
                { key: 'activeIndex', label: '當前頁', type: 'range', min: 0, max: 5 },
            ]},
            { group: '樣式', props: [
                { key: 'bgColor', label: '背景色', type: 'color' },
                { key: 'activeColor', label: '啟用色', type: 'color' },
                { key: 'textColor', label: '文字色', type: 'color' },
            ]},
        ],
        render(props) {
            const p = props;
            const tabs = p.tabs.split(',').map(t => t.trim());
            const tabHtml = tabs.map((t, i) => {
                const parts = t.split(' ');
                const icon = parts[0] || '';
                const label = parts.slice(1).join(' ') || t;
                const active = i === p.activeIndex;
                const color = active ? p.activeColor : p.textColor;
                return `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;">
                    <span style="font-size:22px;">${icon}</span>
                    <span style="font-size:10px;font-weight:${active ? '600' : '400'};color:${color};">${COMPONENTS.text.escapeHtml(label)}</span>
                </div>`;
            }).join('');
            return `<div style="display:flex;background:${p.bgColor};border-top:1px solid #e5e7eb;padding-bottom:4px;">${tabHtml}</div>`;
        },
    },

    list: {
        type: 'list',
        label: '列表項',
        icon: '📋',
        category: 'layout',
        description: '帶圖標的列表項',
        defaultProps: {
            icon: '📧',
            title: '列表項標題',
            subtitle: '副標題描述',
            showChevron: true,
            bgColor: '#ffffff',
            showDivider: true,
            margin: { top: 0, right: 0, bottom: 0, left: 0 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'icon', label: '圖標', type: 'text' },
                { key: 'title', label: '標題', type: 'text' },
                { key: 'subtitle', label: '副標題', type: 'text' },
                { key: 'showChevron', label: '箭頭', type: 'toggle' },
                { key: 'showDivider', label: '分隔線', type: 'toggle' },
            ]},
            { group: '樣式', props: [
                { key: 'bgColor', label: '背景色', type: 'color' },
            ]},
        ],
        render(props) {
            const p = props;
            const chevron = p.showChevron ? '<span style="font-size:18px;color:#d1d5db;">›</span>' : '';
            const divider = p.showDivider ? 'border-bottom:1px solid #f3f4f6;' : '';
            return `<div style="display:flex;align-items:center;padding:14px 16px;background:${p.bgColor};${divider}">
                <span style="font-size:24px;margin-right:12px;">${COMPONENTS.text.escapeHtml(p.icon)}</span>
                <div style="flex:1;">
                    <div style="font-size:15px;font-weight:500;color:#111827;">${COMPONENTS.text.escapeHtml(p.title)}</div>
                    ${p.subtitle ? `<div style="font-size:13px;color:#9ca3af;margin-top:2px;">${COMPONENTS.text.escapeHtml(p.subtitle)}</div>` : ''}
                </div>
                ${chevron}
            </div>`;
        },
    },

    badge: {
        type: 'badge',
        label: '徽章',
        icon: '🏷️',
        category: 'basic',
        description: '標籤徽章',
        defaultProps: {
            text: 'NEW',
            bgColor: '#6366f1',
            textColor: '#ffffff',
            fontSize: 11,
            borderRadius: 8,
            margin: { top: 4, right: 4, bottom: 4, left: 16 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'text', label: '文字', type: 'text' },
            ]},
            { group: '樣式', props: [
                { key: 'bgColor', label: '背景色', type: 'color' },
                { key: 'textColor', label: '文字色', type: 'color' },
                { key: 'fontSize', label: '字體', type: 'range', min: 8, max: 20, unit: 'px' },
                { key: 'borderRadius', label: '圓角', type: 'range', min: 0, max: 20, unit: 'px' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            return `<div style="display:inline-block;background:${p.bgColor};color:${p.textColor};font-size:${p.fontSize}px;font-weight:700;padding:3px 8px;border-radius:${p.borderRadius}px;margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;text-transform:uppercase;letter-spacing:0.5px;">${COMPONENTS.text.escapeHtml(p.text)}</div>`;
        },
    },

    progressBar: {
        type: 'progressBar',
        label: '進度條',
        icon: '📊',
        category: 'form',
        description: '進度條',
        defaultProps: {
            progress: 65,
            barColor: '#6366f1',
            trackColor: '#e5e7eb',
            height: 8,
            borderRadius: 4,
            margin: { top: 8, right: 16, bottom: 8, left: 16 },
        },
        propsSchema: [
            { group: '內容', props: [
                { key: 'progress', label: '進度', type: 'range', min: 0, max: 100, unit: '%' },
            ]},
            { group: '樣式', props: [
                { key: 'barColor', label: '進度色', type: 'color' },
                { key: 'trackColor', label: '軌道色', type: 'color' },
                { key: 'height', label: '高度', type: 'range', min: 2, max: 24, unit: 'px' },
                { key: 'borderRadius', label: '圓角', type: 'range', min: 0, max: 12, unit: 'px' },
            ]},
            { group: '間距', type: 'margin' },
        ],
        render(props) {
            const p = props;
            return `<div style="margin:${p.margin.top}px ${p.margin.right}px ${p.margin.bottom}px ${p.margin.left}px;">
                <div style="width:100%;height:${p.height}px;background:${p.trackColor};border-radius:${p.borderRadius}px;overflow:hidden;">
                    <div style="width:${p.progress}%;height:100%;background:${p.barColor};border-radius:${p.borderRadius}px;transition:width 0.3s;"></div>
                </div>
            </div>`;
        },
    },
};

// Helper: get components by category
function getComponentsByCategory(category) {
    return Object.values(COMPONENTS).filter(c => c.category === category);
}

// Helper: get component by type
function getComponent(type) {
    return COMPONENTS[type];
}

// Helper: deep clone default props
function getDefaultProps(type) {
    const comp = COMPONENTS[type];
    if (!comp) return {};
    return JSON.parse(JSON.stringify(comp.defaultProps));
}
