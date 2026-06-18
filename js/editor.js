/* ═══════════════════════════════════════════════════════════════
   AppForge Studio — Full Stack Editor & Project Manager
   Virtual file system, file tree, Monaco Editor integration
   ═══════════════════════════════════════════════════════════════ */

const ProjectManager = {

    // ── Virtual File System ──
    files: {},           // { "frontend/src/App.tsx": "content..." }
    tree: null,         // nested tree structure
    openTabs: [],       // ordered open file paths
    activeFile: null,   // current active file path
    monacoEditor: null, // Monaco editor instance
    monacoLoaded: false,
    projectName: '',

    // ════════════════════════════════════════
    // INITIALIZATION
    // ════════════════════════════════════════

    init() {
        this.renderFileTree();
        this.renderTabs();
        this.setupShortcuts();
    },

    // ════════════════════════════════════════
    // PROJECT MANAGEMENT
    // ════════════════════════════════════════

    setProject(projectData) {
        this.files = projectData.files || {};
        this.projectName = projectData.name || 'Untitled';
        this.openTabs = [];
        this.activeFile = null;

        // Build tree
        this.tree = this.buildTree(Object.keys(this.files));

        // Render
        this.renderFileTree();
        this.renderTabs();
        this.showEmptyState();

        // Auto-open first code file
        const codeFile = Object.keys(this.files).find(function(p) {
            const ext = p.split('.').pop().toLowerCase();
            return ['tsx', 'jsx', 'ts', 'js', 'py', 'css', 'html', 'json', 'yml', 'yaml', 'md', 'sql', 'swift', 'dart'].indexOf(ext) !== -1;
        });
        if (codeFile) {
            this.openFile(codeFile);
        }

        // Dispatch custom event
        document.dispatchEvent(new CustomEvent('projectLoaded', { detail: projectData }));
    },

    getFile(path) {
        return this.files[path] || null;
    },

    updateFile(path, content) {
        if (this.files.hasOwnProperty(path)) {
            this.files[path] = content;
            return true;
        }
        return false;
    },

    deleteFile(path) {
        if (this.files.hasOwnProperty(path)) {
            delete this.files[path];
            if (this.activeFile === path) {
                this.closeTab(path);
            }
            this.tree = this.buildTree(Object.keys(this.files));
            this.renderFileTree();
            return true;
        }
        return false;
    },

    createFile(path, content) {
        this.files[path] = content || '';
        this.tree = this.buildTree(Object.keys(this.files));
        this.renderFileTree();
        this.openFile(path);
        return true;
    },

    getFiles() {
        return JSON.parse(JSON.stringify(this.files));
    },

    getStats() {
        const fileCount = Object.keys(this.files).length;
        let totalLines = 0;
        const languages = {};
        const self = this;

        Object.keys(this.files).forEach(function(path) {
            const content = self.files[path];
            const lines = content ? content.split('\n').length : 0;
            totalLines += lines;

            const ext = path.split('.').pop().toLowerCase();
            const lang = self.extToLanguage(ext);
            if (!lang) return;
            languages[lang] = (languages[lang] || 0) + lines;
        });

        return { fileCount: fileCount, totalLines: totalLines, languages: languages };
    },

    // ════════════════════════════════════════
    // FILE TREE
    // ════════════════════════════════════════

    buildTree(paths) {
        const root = {};
        paths.forEach(function(path) {
            const parts = path.split('/').filter(Boolean);
            let node = root;
            parts.forEach(function(part, idx) {
                if (!node[part]) {
                    node[part] = (idx === parts.length - 1) ? null : {};
                }
                if (idx < parts.length - 1) {
                    node = node[part];
                }
            });
        });
        return root;
    },

    renderFileTree() {
        const container = document.getElementById('fileTreeContainer');
        if (!container) return;

        if (!this.tree || Object.keys(this.tree).length === 0) {
            container.innerHTML = '<div class="file-tree-empty">尚未載入專案</div>';
            return;
        }

        const html = this._renderTreeLevel(this.tree, '');
        container.innerHTML = html;

        // Bind click events
        container.querySelectorAll('.tree-file').forEach(function(el) {
            el.addEventListener('click', function() {
                const path = this.dataset.path;
                ProjectManager.openFile(path);
            });
        });

        container.querySelectorAll('.tree-folder-header').forEach(function(el) {
            el.addEventListener('click', function() {
                this.classList.toggle('collapsed');
                const children = this.nextElementSibling;
                if (children) {
                    children.style.display = this.classList.contains('collapsed') ? 'none' : 'block';
                }
            });
        });
    },

    _renderTreeLevel(node, parentPath) {
        let html = '';
        const self = this;
        const sortedKeys = Object.keys(node).sort(function(a, b) {
            const aIsDir = node[a] !== null;
            const bIsDir = node[b] !== null;
            if (aIsDir && !bIsDir) return -1;
            if (!aIsDir && bIsDir) return 1;
            return a.localeCompare(b);
        });

        sortedKeys.forEach(function(key) {
            const fullPath = parentPath ? parentPath + '/' + key : key;
            const isDir = node[key] !== null;

            if (isDir) {
                html += '<div class="tree-folder">';
                html += '<div class="tree-folder-header">';
                html += '<span class="tree-icon">📁</span>';
                html += '<span class="tree-name">' + key + '</span>';
                html += '<svg class="tree-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg>';
                html += '</div>';
                html += '<div class="tree-folder-children">';
                html += self._renderTreeLevel(node[key], fullPath);
                html += '</div></div>';
            } else {
                const icon = self.getFileIcon(key);
                const active = (self.activeFile === fullPath) ? ' active' : '';
                html += '<div class="tree-file' + active + '" data-path="' + fullPath + '">';
                html += '<span class="tree-icon">' + icon + '</span>';
                html += '<span class="tree-name">' + key + '</span>';
                html += '</div>';
            }
        });

        return html;
    },

    getFileIcon(filename) {
        const ext = filename.split('.').pop().toLowerCase();
        const icons = {
            'tsx': '⚛️', 'jsx': '⚛️', 'ts': '💎', 'js': '📜', 'mjs': '📜',
            'py': '🐍', 'json': '📋', 'css': '🎨', 'scss': '🎨',
            'html': '🌐', 'yml': '⚙️', 'yaml': '⚙️', 'md': '📝',
            'sql': '🗄️', 'dockerfile': '🐳', 'sh': '🔧',
            'toml': '⚙️', 'dart': '🎯', 'swift': '🍎',
            'txt': '📄', 'env': '🔐', 'gitignore': '🚫',
        };
        return icons[ext] || '📄';
    },

    // ════════════════════════════════════════
    // EDITOR TABS
    // ════════════════════════════════════════

    renderTabs() {
        const tabBar = document.getElementById('editorTabsBar');
        if (!tabBar) return;

        if (this.openTabs.length === 0) {
            tabBar.innerHTML = '';
            return;
        }

        let html = '';
        const self = this;
        this.openTabs.forEach(function(path) {
            const filename = path.split('/').pop();
            const isActive = (path === self.activeFile) ? ' active' : '';
            html += '<div class="editor-tab' + isActive + '" data-path="' + path + '">';
            html += '<span class="tab-filename">' + filename + '</span>';
            html += '<button class="tab-close" data-close="' + path + '" title="關閉">&times;</button>';
            html += '</div>';
        });
        tabBar.innerHTML = html;

        // Tab click events
        tabBar.querySelectorAll('.editor-tab').forEach(function(el) {
            el.addEventListener('click', function(e) {
                if (e.target.classList.contains('tab-close')) return;
                ProjectManager.switchTab(this.dataset.path);
            });
        });

        tabBar.querySelectorAll('.tab-close').forEach(function(el) {
            el.addEventListener('click', function(e) {
                e.stopPropagation();
                ProjectManager.closeTab(this.dataset.close);
            });
        });
    },

    switchTab(path) {
        if (this.openTabs.indexOf(path) === -1) return;
        this.activeFile = path;

        // Update editor content
        const content = this.files[path] || '';
        if (this.monacoEditor) {
            const lang = this.extToLanguage(path.split('.').pop().toLowerCase());
            const model = this.monacoEditor.getModel();
            if (model) {
                monaco.editor.setModelLanguage(model, lang);
            }
            this.monacoEditor.setValue(content);
        } else {
            // Fallback: show plain text in textarea
            const textarea = document.getElementById('fallbackEditor');
            if (textarea) textarea.value = content;
        }

        this.renderTabs();
        this.renderFileTree(); // update active state
        document.dispatchEvent(new CustomEvent('fileSwitched', { detail: { path: path } }));
    },

    closeTab(path) {
        const idx = this.openTabs.indexOf(path);
        if (idx === -1) return;
        this.openTabs.splice(idx, 1);

        if (this.activeFile === path) {
            if (this.openTabs.length > 0) {
                const nextIdx = Math.min(idx, this.openTabs.length - 1);
                this.switchTab(this.openTabs[nextIdx]);
            } else {
                this.activeFile = null;
                this.showEmptyState();
            }
        }

        this.renderTabs();
    },

    openFile(path) {
        if (!this.files.hasOwnProperty(path)) return;

        // Add to tabs if not already open
        if (this.openTabs.indexOf(path) === -1) {
            this.openTabs.push(path);
        }

        this.switchTab(path);

        // Ensure editor is initialized
        if (!this.monacoEditor && !this.monacoLoaded) {
            this.initEditor();
        }
    },

    // ════════════════════════════════════════
    // MONACO EDITOR
    // ════════════════════════════════════════

    initEditor() {
        if (this.monacoLoaded) return;
        this.monacoLoaded = true;

        const self = this;
        loadMonaco(function() {
            const container = document.getElementById('editorContainer');
            if (!container) return;

            // Hide empty state
            const emptyState = document.getElementById('emptyEditorState');
            if (emptyState) emptyState.style.display = 'none';
            container.style.display = 'block';

            // Define custom dark theme
            monaco.editor.defineTheme('appforge-dark', {
                base: 'vs-dark',
                inherit: true,
                rules: [],
                colors: {
                    'editor.background': '#1a1b26',
                    'editor.foreground': '#a9b1d6',
                    'editor.lineHighlightBackground': '#24283b',
                    'editorLineNumber.foreground': '#3b4261',
                    'editor.selectionBackground': '#33467c',
                    'editor.inactiveSelectionBackground': '#2f3857',
                    'editorCursor.foreground': '#c0caf5',
                }
            });

            self.monacoEditor = monaco.editor.create(container, {
                value: self.files[self.activeFile] || '',
                language: self.activeFile ? self.extToLanguage(self.activeFile.split('.').pop().toLowerCase()) : 'plaintext',
                theme: 'appforge-dark',
                fontSize: 14,
                fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
                fontLigatures: true,
                minimap: { enabled: true, maxColumn: 80 },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                automaticLayout: true,
                padding: { top: 12 },
                lineNumbers: 'on',
                renderWhitespace: 'selection',
                bracketPairColorization: { enabled: true },
                smoothScrolling: true,
                cursorSmoothCaretAnimation: 'on',
                tabSize: 2,
            });

            // Sync edits back to virtual FS on save (Ctrl+S) or with debounce
            let saveTimeout = null;
            self.monacoEditor.onDidChangeModelContent(function() {
                clearTimeout(saveTimeout);
                saveTimeout = setTimeout(function() {
                    if (self.activeFile) {
                        self.files[self.activeFile] = self.monacoEditor.getValue();
                    }
                }, 1000);
            });

            // Ctrl+S immediate save
            self.monacoEditor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, function() {
                if (self.activeFile) {
                    self.files[self.activeFile] = self.monacoEditor.getValue();
                    // Visual feedback
                    document.dispatchEvent(new CustomEvent('fileSaved', { detail: { path: self.activeFile } }));
                }
            });

            // Ctrl+W close tab
            self.monacoEditor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyW, function() {
                if (self.activeFile) self.closeTab(self.activeFile);
            });
        });
    },

    // ════════════════════════════════════════
    // EMPTY STATE
    // ════════════════════════════════════════

    showEmptyState() {
        const emptyState = document.getElementById('emptyEditorState');
        const container = document.getElementById('editorContainer');
        if (emptyState) emptyState.style.display = 'flex';
        if (container && !this.monacoEditor) container.style.display = 'none';
    },

    // ════════════════════════════════════════
    // EXPORT
    // ════════════════════════════════════════

    exportAsZip() {
        // Try JSZip if available, else download individual files
        if (typeof JSZip !== 'undefined') {
            this._exportZipJSZip();
        } else {
            this._exportFallback();
        }
    },

    _exportZipJSZip() {
        const zip = new JSZip();
        const self = this;
        Object.keys(this.files).forEach(function(path) {
            zip.file(path, self.files[path]);
        });
        zip.generateAsync({ type: 'blob' }).then(function(blob) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = (self.projectName || 'project') + '.zip';
            a.click();
            URL.revokeObjectURL(url);
        });
    },

    _exportFallback() {
        // Download each file individually
        const self = this;
        const files = Object.keys(this.files);
        if (files.length === 1) {
            // Single file — direct download
            const path = files[0];
            const blob = new Blob([self.files[path]], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = path.split('/').pop();
            a.click();
            URL.revokeObjectURL(url);
        } else {
            // Multiple files — download as concatenated text with headers
            let content = '';
            files.forEach(function(path) {
                content += '// ══════════════════════════════════\n';
                content += '// FILE: ' + path + '\n';
                content += '// ══════════════════════════════════\n\n';
                content += self.files[path] + '\n\n';
            });
            const blob = new Blob([content], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = (self.projectName || 'project') + '-all.txt';
            a.click();
            URL.revokeObjectURL(url);
        }
    },

    // ════════════════════════════════════════
    // LANGUAGE MAPPING
    // ════════════════════════════════════════

    extToLanguage(ext) {
        var map = {
            'tsx': 'typescript', 'jsx': 'typescript', 'ts': 'typescript',
            'js': 'javascript', 'mjs': 'javascript', 'cjs': 'javascript',
            'py': 'python', 'json': 'json', 'css': 'css', 'scss': 'css',
            'html': 'html', 'htm': 'html', 'yml': 'yaml', 'yaml': 'yaml',
            'md': 'markdown', 'sql': 'sql', 'sh': 'shell', 'bash': 'shell',
            'dockerfile': 'dockerfile', 'toml': 'ini', 'ini': 'ini',
            'dart': 'dart', 'swift': 'swift',
            'graphql': 'graphql', 'gql': 'graphql',
            'xml': 'xml', 'svg': 'xml',
            'rs': 'rust', 'go': 'go', 'java': 'java',
            'vue': 'html', 'svelte': 'html',
        };
        return map[ext] || 'plaintext';
    },

    // ════════════════════════════════════════
    // KEYBOARD SHORTCUTS
    // ════════════════════════════════════════

    setupShortcuts() {
        document.addEventListener('keydown', function(e) {
            // Ctrl+B — toggle file tree
            if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
                e.preventDefault();
                var tree = document.getElementById('fileTreePanel');
                if (tree) tree.classList.toggle('collapsed');
            }
        });
    },

};


/* ═══════════════════════════════════════════════════════════════
   Monaco Editor Loader (AMD)
   ═══════════════════════════════════════════════════════════════ */

function loadMonaco(callback) {
    if (window.monaco) {
        callback();
        return;
    }

    // Check if loader is already being loaded
    if (window._monacoLoading) {
        window._monacoCallbacks.push(callback);
        return;
    }
    window._monacoLoading = true;
    window._monacoCallbacks = [callback];

    var script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs/loader.js';
    script.onload = function() {
        require.config({
            paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' }
        });
        require(['vs/editor/editor.main'], function() {
            window._monacoLoading = false;
            window._monacoCallbacks.forEach(function(cb) { cb(); });
            window._monacoCallbacks = [];
        });
    };
    script.onerror = function() {
        console.error('Failed to load Monaco Editor');
        window._monacoLoading = false;
    };
    document.head.appendChild(script);
}
