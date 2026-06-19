/**
 * SDLCGitHub — SDLC Automation with GitHub Integration
 * Part of AppForge Studio
 *
 * Manages the full Software Development Life Cycle by generating structured
 * GitHub issues for each phase (planning → deployment), syncing state, and
 * providing auto-fix capabilities.
 *
 * Depends on (optional, gracefully degraded):
 *   AIGenerator, Studio, BuildAPI
 *
 * Author: AppForge Studio
 */

const SDLCGitHub = {
    // ── State ──────────────────────────────────────────────
    projectConfig: null,   // current project wizard config
    githubRepo: null,      // {owner, repo, url}
    issues: [],            // tracked SDLC issues
    currentPhase: 0,       // index into phases
    isAutoFixing: false,

    // ── Backend proxy base ─────────────────────────────────
    backendUrl: 'http://localhost:5050',

    // ── SDLC Phase Definitions ─────────────────────────────
    phases: [
        {
            id: 'planning', name: '📋 需求規劃', icon: '📋',
            description: '定義專案目標、範圍和核心功能',
            labels: ['phase:planning', 'priority:high'],
            issueTemplates: [
                { title: 'Define project scope and objectives for {name}',
                  criteria: ['Document the core problem being solved', 'List primary success metrics', 'Define MVP boundary vs. future scope'] },
                { title: 'Identify target platforms and tech stack',
                  criteria: ['Confirm target platforms ({platforms})', 'Finalise framework / language choice ({techStack})', 'Document version requirements'] },
                { title: 'Create project stakeholder map',
                  criteria: ['Identify product owner', 'Identify technical lead', 'Identify end-user personas'] },
            ],
        },
        {
            id: 'requirements', name: '📝 需求分析', icon: '📝',
            description: '細化功能需求、使用者故事',
            labels: ['phase:requirements', 'priority:high'],
            issueTemplates: [
                { title: 'User Story: {feature.name} — {feature.description}',
                  criteria: ['As a user I can {feature.description}', 'Feature is accessible from main navigation', 'Error states are handled gracefully'],
                  perFeature: true },
                { title: 'Define non-functional requirements',
                  criteria: ['Performance targets defined (load time < 3s)', 'Accessibility requirements documented', 'Security & data-privacy requirements listed'] },
            ],
        },
        {
            id: 'design', name: '🎨 架構設計', icon: '🎨',
            description: 'UI/UX 設計、技術架構',
            labels: ['phase:design', 'priority:medium'],
            issueTemplates: [
                { title: 'Design {name} UI wireframes',
                  criteria: ['Low-fidelity wireframes for every primary screen', 'Wireframes reviewed by product owner', 'Design tokens / colour palette proposed'] },
                { title: 'Set up project architecture and folder structure',
                  criteria: ['Folder layout documented in README', 'Module boundaries defined', 'Shared utilities / hooks extracted'] },
                { title: 'Design data model and API contracts',
                  criteria: ['Entity-relationship diagram created', 'REST / GraphQL endpoints listed', 'Authentication flow documented'] },
            ],
        },
        {
            id: 'implementation', name: '💻 功能實作', icon: '💻',
            description: '核心功能開發',
            labels: ['phase:implementation', 'priority:high'],
            issueTemplates: [
                { title: 'Implement: {feature.name} — {feature.description}',
                  criteria: ['Core logic implemented and unit-tested', 'UI component(s) created', 'Integrated into navigation / routing', 'Code reviewed and merged'],
                  perFeature: true },
                { title: 'Set up shared infrastructure (state, routing, theming)',
                  criteria: ['State management solution configured', 'Router with all base routes registered', 'Theme provider wired up'] },
            ],
        },
        {
            id: 'testing', name: '🧪 測試驗證', icon: '🧪',
            description: '單元測試、整合測試、E2E',
            labels: ['phase:testing', 'priority:medium'],
            issueTemplates: [
                { title: 'Write unit tests for core modules',
                  criteria: ['Coverage ≥ 70 % for business logic', 'Critical edge cases covered', 'CI runs tests on every PR'] },
                { title: 'Set up CI/CD pipeline',
                  criteria: ['GitHub Actions workflow created', 'Lint + test gates enforced', 'Build artefact published on main'] },
                { title: 'End-to-end smoke tests',
                  criteria: ['Happy-path E2E for each primary feature', 'E2E runs in CI on staging build'] },
            ],
        },
        {
            id: 'deployment', name: '🚀 部署上線', icon: '🚀',
            description: '環境設定、CI/CD、部署',
            labels: ['phase:deployment', 'priority:medium'],
            issueTemplates: [
                { title: 'Configure production environment',
                  criteria: ['Production secrets configured', 'Domain / app-store listing prepared', 'Monitoring & alerting set up'] },
                { title: 'Create deployment documentation',
                  criteria: ['Step-by-step deploy guide written', 'Rollback procedure documented', 'Runbook for common incidents'] },
                { title: 'Release v1.0.0',
                  criteria: ['All P0 issues closed', 'Smoke tests green on production', 'Release notes published'] },
            ],
        },
    ],

    // ═══════════════════════════════════════════════════════
    //  Initialisation
    // ═══════════════════════════════════════════════════════

    /**
     * Initialise from the project-wizard output.
     * @param {Object} config — wizard result
     */
    initFromWizard(config) {
        this.projectConfig = config;
        this.issues = [];
        this.currentPhase = 0;

        if (config.githubRepo && typeof config.githubRepo === 'object') {
            this.githubRepo = config.githubRepo;
        } else if (config.autoCreateRepo) {
            this.githubRepo = null; // will be created by createGitHubRepo()
        }

        // Persist for later sessions
        try {
            localStorage.setItem('sdlc_project_config', JSON.stringify(config));
        } catch (_) { /* localStorage may be unavailable */ }

        console.log('[SDLCGitHub] Initialised from wizard:', config.name || 'unnamed');
        return this;
    },

    // ═══════════════════════════════════════════════════════
    //  GitHub repository creation
    // ═══════════════════════════════════════════════════════

    /**
     * Resolve a usable GitHub token.
     * Order: localStorage('github_token') → backend env.
     */
    async _getToken() {
        let token = null;
        try { token = localStorage.getItem('github_token'); } catch (_) {}
        if (token) return token;

        // Ask the backend for the server-side token (gh CLI auth)
        try {
            const res = await fetch(`${this.backendUrl}/api/github/token`);
            if (res.ok) {
                const data = await res.json();
                if (data.token) {
                    try { localStorage.setItem('github_token', data.token); } catch (_) {}
                    return data.token;
                }
            }
        } catch (_) { /* backend may be offline */ }

        // Last resort: interactive prompt
        token = typeof prompt === 'function'
            ? prompt('Enter your GitHub Personal Access Token (stored locally only):')
            : null;
        if (token) {
            try { localStorage.setItem('github_token', token); } catch (_) {}
        }
        return token;
    },

    /**
     * Create the GitHub repository described by projectConfig.
     * Tries backend proxy first, falls back to direct API.
     * @returns {Promise<{owner,repo,url}>}
     */
    async createGitHubRepo() {
        if (!this.projectConfig) throw new Error('No projectConfig — call initFromWizard first');
        const cfg = this.projectConfig;
        const repoName = (cfg.name || 'appforge-project').toLowerCase().replace(/[^a-z0-9-_]/g, '-');
        const visibility = cfg.visibility || 'private';
        const description = cfg.description || 'Generated by AppForge Studio';

        // ---- Attempt 1: backend proxy (may use gh CLI on server) ----
        try {
            const res = await fetch(`${this.backendUrl}/api/github/create-repo`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: repoName, description, visibility, auto_init: true }),
            });
            if (res.ok) {
                const data = await res.json();
                if (data && data.html_url) {
                    this.githubRepo = {
                        owner: data.owner?.login || cfg.githubRepo?.owner || '',
                        repo: data.name || repoName,
                        url: data.html_url,
                    };
                    await this._seedRepoFiles();
                    console.log('[SDLCGitHub] Repo created via backend:', this.githubRepo.url);
                    return this.githubRepo;
                }
            }
        } catch (err) {
            console.warn('[SDLCGitHub] Backend proxy unavailable, falling back to direct API:', err.message);
        }

        // ---- Attempt 2: direct GitHub API ----
        const token = await this._getToken();
        if (!token) throw new Error('No GitHub token available. Configure github_token or run gh auth on the backend.');

        const ownerInfo = cfg.githubRepo && cfg.githubRepo.owner ? cfg.githubRepo.owner : null;
        let apiUrl;
        if (ownerInfo && ownerInfo !== (await this._getAuthUser(token))) {
            // Looks like an org
            apiUrl = `https://api.github.com/orgs/${ownerInfo}/repos`;
        } else {
            apiUrl = 'https://api.github.com/user/repos';
        }

        const res = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Authorization': `token ${token}`,
                'Accept': 'application/vnd.github+json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                name: repoName,
                description,
                private: visibility === 'private',
                auto_init: true,
            }),
        });

        if (!res.ok) {
            const errBody = await res.text();
            throw new Error(`GitHub API error ${res.status}: ${errBody}`);
        }

        const repo = await res.json();
        this.githubRepo = {
            owner: repo.owner.login,
            repo: repo.name,
            url: repo.html_url,
        };

        await this._seedRepoFiles();
        console.log('[SDLCGitHub] Repo created via direct API:', this.githubRepo.url);
        return this.githubRepo;
    },

    /** Return the authenticated GitHub username. */
    async _getAuthUser(token) {
        try {
            const res = await fetch('https://api.github.com/user', {
                headers: { 'Authorization': `token ${token}`, 'Accept': 'application/vnd.github+json' },
            });
            if (res.ok) {
                const u = await res.json();
                return u.login;
            }
        } catch (_) {}
        return null;
    },

    /** Push README / .gitignore / LICENSE via the contents API. */
    async _seedRepoFiles() {
        const token = await this._getToken();
        if (!token || !this.githubRepo) return;
        const { owner, repo } = this.githubRepo;
        const cfg = this.projectConfig;
        const headers = {
            'Authorization': `token ${token}`,
            'Accept': 'application/vnd.github+json',
            'Content-Type': 'application/json',
        };
        const base = `https://api.github.com/repos/${owner}/${repo}/contents`;

        const files = {
            'README.md': this._readme(),
            '.gitignore': this._gitignore(),
            'LICENSE': this._license(),
        };

        for (const [path, content] of Object.entries(files)) {
            try {
                await fetch(`${base}/${path}`, {
                    method: 'PUT',
                    headers,
                    body: JSON.stringify({
                        message: `chore: add ${path}`,
                        content: btoa(unescape(encodeURIComponent(content))),
                    }),
                });
            } catch (err) {
                console.warn(`[SDLCGitHub] Failed to seed ${path}:`, err.message);
            }
        }
    },

    _readme() {
        const c = this.projectConfig;
        const feats = (c.features || []).map(f => `- ${typeof f === 'string' ? f : f.name}`).join('\n');
        return `# ${c.name || 'Project'}\n\n${c.description || ''}\n\n## 🚀 Features\n${feats}\n\n## 🛠 Tech Stack\n${(c.techStack || []).join(', ')}\n\n## 📦 Platforms\n${(c.platforms || []).join(', ')}\n\n---\n_Generated by AppForge Studio_`;
    },

    _gitignore() {
        const t = this.projectConfig.type || 'web';
        const common = ['node_modules/', 'dist/', 'build/', '.env', '.env.local', '*.log', '.DS_Store'];
        const mobile = ['android/app/debug/', 'ios/Pods/', '*.apk', '*.ipa'];
        const node = ['npm-debug.log*', 'yarn-error.log', '.cache/'];
        const lines = [...common, ...(t === 'mobile' ? mobile : node)];
        return lines.join('\n') + '\n';
    },

    _license() {
        return 'MIT License\n\nCopyright (c) ' + new Date().getFullYear() + ' ' + (this.projectConfig.name || '') + '\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software and associated documentation files (the "Software"), to deal\nin the Software without restriction, including without limitation the rights\nto use, copy, modify, merge, publish, distribute, sublicense, and/or sell\ncopies of the Software, and to permit persons to whom the Software is\nfurnished to do so, subject to the following conditions:\n\nThe above copyright notice and this permission notice shall be included in all\ copies or substantial portions of the Software.\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.\n';
    },

    // ═══════════════════════════════════════════════════════
    //  Issue generation
    // ═══════════════════════════════════════════════════════

    /** Expand a template string with config / feature values. */
    _fill(template, feature) {
        const c = this.projectConfig || {};
        return template
            .replace(/{name}/g, c.name || 'Project')
            .replace(/{platforms}/g, (c.platforms || []).join(', '))
            .replace(/{techStack}/g, (c.techStack || []).join(', '))
            .replace(/{feature\.name}/g, feature ? (feature.name || '') : '')
            .replace(/{feature\.description}/g, feature ? (feature.description || '') : '');
    },

    /** Build the full list of issue objects (not yet posted) for all phases. */
    _buildAllIssues() {
        const c = this.projectConfig || {};
        const features = c.features || [];
        const out = [];

        for (const phase of this.phases) {
            for (const tpl of phase.issueTemplates) {
                if (tpl.perFeature && features.length) {
                    for (const f of features) {
                        const feat = typeof f === 'string' ? { name: f, description: f } : f;
                        out.push(this._makeIssue(phase, tpl, feat));
                    }
                } else {
                    out.push(this._makeIssue(phase, tpl, null));
                }
            }
        }
        return out;
    },

    _makeIssue(phase, tpl, feature) {
        const c = this.projectConfig || {};
        const title = this._fill(tpl.title, feature);
        const criteria = (tpl.criteria || []).map(cr => `- [ ] ${this._fill(cr, feature)}`).join('\n');
        const body =
            `## Objective\n\n${this._fill(tpl.title, feature)}\n\n` +
            `## Acceptance Criteria\n${criteria}\n\n` +
            `## Phase\n${phase.name}\n\n` +
            `## Project\n${c.name || 'Project'}\n`;

        return {
            title,
            body,
            labels: [...(phase.labels || [])],
            phase: phase.id,
            _template: tpl,
            _feature: feature,
        };
    },

    /**
     * Create GitHub issues for every SDLC phase.
     * @returns {Promise<number>} count of issues created
     */
    async generateSDLCIssues() {
        if (!this.githubRepo) throw new Error('No GitHub repo bound — call createGitHubRepo() first.');
        const issues = this._buildAllIssues();
        const token = await this._getToken();
        if (!token) throw new Error('No GitHub token available.');
        const { owner, repo } = this.githubRepo;
        const url = `https://api.github.com/repos/${owner}/${repo}/issues`;
        const headers = {
            'Authorization': `token ${token}`,
            'Accept': 'application/vnd.github+json',
            'Content-Type': 'application/json',
        };

        // Ensure labels exist
        await this._ensureLabels([...new Set(issues.flatMap(i => i.labels))]);

        let created = 0;
        for (const issue of issues) {
            try {
                const res = await fetch(url, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify({ title: issue.title, body: issue.body, labels: issue.labels }),
                });
                if (res.ok) {
                    const gh = await res.json();
                    this.issues.push({
                        number: gh.number,
                        title: gh.title,
                        body: gh.body,
                        labels: issue.labels,
                        phase: issue.phase,
                        state: 'open',
                        url: gh.html_url,
                    });
                    created++;
                } else {
                    console.warn(`[SDLCGitHub] Failed to create "${issue.title}":`, res.status);
                }
            } catch (err) {
                console.warn(`[SDLCGitHub] Error creating "${issue.title}":`, err.message);
            }
        }
        console.log(`[SDLCGitHub] Created ${created}/${issues.length} issues.`);
        return created;
    },

    /** Create labels that don't yet exist on the repo. */
    async _ensureLabels(names) {
        const token = await this._getToken();
        if (!token || !this.githubRepo) return;
        const { owner, repo } = this.githubRepo;
        const headers = {
            'Authorization': `token ${token}`,
            'Accept': 'application/vnd.github+json',
            'Content-Type': 'application/json',
        };
        const colours = { high: 'd73a4a', medium: 'fbca04', low: '0e8a16' };
        for (const name of names) {
            let colour = '0075ca';
            if (name.startsWith('priority:')) colour = colours[name.split(':')[1]] || colour;
            else if (name.startsWith('phase:')) colour = '1d76db';
            try {
                await fetch(`https://api.github.com/repos/${owner}/${repo}/labels`, {
                    method: 'POST', headers,
                    body: JSON.stringify({ name, color: colour, description: 'SDLC auto-label' }),
                });
            } catch (_) { /* label may already exist — ignore 422 */ }
        }
    },

    // ═══════════════════════════════════════════════════════
    //  Issue sync & progress
    // ═══════════════════════════════════════════════════════

    /** Fetch all issues (open + closed) from GitHub and reconcile local state. */
    async syncIssues() {
        if (!this.githubRepo) throw new Error('No GitHub repo bound.');
        const token = await this._getToken();
        if (!token) throw new Error('No GitHub token available.');
        const { owner, repo } = this.githubRepo;
        const headers = { 'Authorization': `token ${token}`, 'Accept': 'application/vnd.github+json' };

        const all = [];
        for (const state of ['open', 'closed']) {
            let page = 1;
            while (true) {
                const res = await fetch(
                    `https://api.github.com/repos/${owner}/${repo}/issues?state=${state}&per_page=100&page=${page}&filter=all`,
                    { headers },
                );
                if (!res.ok) break;
                const items = await res.json();
                if (!Array.isArray(items) || items.length === 0) break;
                for (const it of items) {
                    if (it.pull_request) continue; // skip PRs
                    const phaseLabel = (it.labels || []).find(l => (l.name || '').startsWith('phase:'));
                    all.push({
                        number: it.number,
                        title: it.title,
                        body: it.body,
                        labels: (it.labels || []).map(l => l.name),
                        phase: phaseLabel ? phaseLabel.name.split(':')[1] : 'implementation',
                        state: it.state,
                        url: it.html_url,
                    });
                }
                if (items.length < 100) break;
                page++;
            }
        }
        this.issues = all;
        console.log(`[SDLCGitHub] Synced ${all.length} issues.`);
        return all;
    },

    /** Compute progress statistics. */
    getProgress() {
        const total = this.issues.length;
        const open = this.issues.filter(i => i.state === 'open').length;
        const closed = this.issues.filter(i => i.state === 'closed').length;

        const byPhase = {};
        for (const phase of this.phases) {
            const phaseIssues = this.issues.filter(i => i.phase === phase.id);
            byPhase[phase.id] = {
                open: phaseIssues.filter(i => i.state === 'open').length,
                closed: phaseIssues.filter(i => i.state === 'closed').length,
                total: phaseIssues.length,
            };
        }
        return { totalIssues: total, openIssues: open, closedIssues: closed, byPhase };
    },

    // ═══════════════════════════════════════════════════════
    //  Auto-fix
    // ═══════════════════════════════════════════════════════

    /**
     * Attempt an automated fix for an issue:
     *   1. Fetch issue details.
     *   2. Use AIGenerator (if available) to propose a solution.
     *   3. Create a branch + commit a template fix.
     *   4. Post a comment describing what was attempted.
     * @param {number} issueNumber
     */
    async autoFixIssue(issueNumber) {
        if (this.isAutoFixing) { console.warn('[SDLCGitHub] Already auto-fixing.'); return null; }
        if (!this.githubRepo) throw new Error('No GitHub repo bound.');
        this.isAutoFixing = true;

        const token = await this._getToken();
        const { owner, repo } = this.githubRepo;
        const headers = {
            'Authorization': `token ${token}`,
            'Accept': 'application/vnd.github+json',
            'Content-Type': 'application/json',
        };

        try {
            // 1. Fetch issue
            const issueRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}`, { headers });
            if (!issueRes.ok) throw new Error(`Cannot fetch issue #${issueNumber}`);
            const issue = await issueRes.json();

            // 2. AI suggestion (optional)
            let suggestion = null;
            if (typeof AIGenerator !== 'undefined' && AIGenerator.generate) {
                try {
                    const prompt = `You are a senior engineer. Propose a concrete code-level fix for this GitHub issue.\n\nTitle: ${issue.title}\n\nDescription:\n${issue.body || '(no body)'}\n\nReturn a concise implementation plan and a code snippet.`;
                    suggestion = await AIGenerator.generate(prompt);
                } catch (err) {
                    console.warn('[SDLCGitHub] AIGenerator unavailable, using template fix:', err.message);
                }
            }

            // 3. Create branch + template commit
            const branchName = `autofix/issue-${issueNumber}-${Date.now()}`;
            const mainRef = await fetch(`https://api.github.com/repos/${owner}/${repo}/git/refs/heads/${this._mainBranch()}`, { headers });
            let mainSha = null;
            if (mainRef.ok) {
                const refData = await mainRef.json();
                mainSha = refData.object.sha;
            }
            if (mainSha) {
                await fetch(`https://api.github.com/repos/${owner}/${repo}/git/refs`, {
                    method: 'POST', headers,
                    body: JSON.stringify({ ref: `refs/heads/${branchName}`, sha: mainSha }),
                });

                // Commit a FIX_NOTES.md
                const notes = `# Auto-fix notes for #${issueNumber}\n\n## Issue\n${issue.title}\n\n## Proposed approach\n${suggestion || 'Template fix — manual review required.'}\n\n## Generated\n${new Date().toISOString()}\n`;
                await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/FIX_NOTES.md`, {
                    method: 'PUT', headers,
                    body: JSON.stringify({
                        message: `fix: automated attempt for #${issueNumber}`,
                        branch: branchName,
                        content: btoa(unescape(encodeURIComponent(notes))),
                    }),
                });
            }

            // 4. Comment
            const commentBody =
                `🤖 **Auto-fix attempt**\n\n` +
                `Branch: \`${branchName}\`\n\n` +
                (suggestion
                    ? `**AI suggestion:**\n\n\`\`\`\n${suggestion.slice(0, 1500)}\n\`\`\`\n`
                    : `A template branch with fix notes was created. Please review and complete manually.\n`) +
                `\n_Please review the branch, add tests, and open a PR._`;

            await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${issueNumber}/comments`, {
                method: 'POST', headers,
                body: JSON.stringify({ body: commentBody }),
            });

            console.log(`[SDLCGitHub] Auto-fix completed for #${issueNumber}`);
            return { branch: branchName, suggestion, commented: true };
        } finally {
            this.isAutoFixing = false;
        }
    },

    /** Best-effort guess of the default branch name. */
    _mainBranch() {
        return (this.githubRepo && this.githubRepo.defaultBranch) || 'main';
    },

    // ═══════════════════════════════════════════════════════
    //  Rendering
    // ═══════════════════════════════════════════════════════

    /** Render the SDLC Kanban board as an HTML string. */
    renderPhaseBoard() {
        const progress = this.getProgress();
        const cfg = this.projectConfig || {};

        const columns = this.phases.map((phase, idx) => {
            const stats = progress.byPhase[phase.id] || { open: 0, closed: 0, total: 0 };
            const pct = stats.total ? Math.round((stats.closed / stats.total) * 100) : 0;
            const isCurrent = idx === this.currentPhase;

            const cards = this.issues
                .filter(i => i.phase === phase.id)
                .map(i => {
                    const badge = i.state === 'closed' ? '✅' : '🔵';
                    return `<div class="sdlc-card ${i.state}" title="${this._esc(i.title)}">
                        <span class="sdlc-card-badge">${badge}</span>
                        <span class="sdlc-card-num">#${i.number}</span>
                        <span class="sdlc-card-title">${this._esc(i.title)}</span>
                    </div>`;
                }).join('');

            return `
            <div class="sdlc-column ${isCurrent ? 'current' : ''}" data-phase="${phase.id}">
                <div class="sdlc-column-header">
                    <span class="sdlc-phase-icon">${phase.icon}</span>
                    <span class="sdlc-phase-name">${phase.name}</span>
                </div>
                <div class="sdlc-column-desc">${phase.description}</div>
                <div class="sdlc-progress">
                    <div class="sdlc-progress-bar" style="width:${pct}%"></div>
                    <span class="sdlc-progress-label">${stats.closed}/${stats.total} (${pct}%)</span>
                </div>
                <div class="sdlc-cards">${cards || '<div class="sdlc-empty">No issues</div>'}</div>
            </div>`;
        }).join('');

        const overallPct = progress.totalIssues
            ? Math.round((progress.closedIssues / progress.totalIssues) * 100)
            : 0;

        return `
        <div class="sdlc-board">
            <div class="sdlc-board-header">
                <h2>🔄 SDLC Pipeline — ${this._esc(cfg.name || 'Project')}</h2>
                <div class="sdlc-overall">
                    <span>Overall: ${progress.closedIssues}/${progress.totalIssues} (${overallPct}%)</span>
                    <div class="sdlc-progress"><div class="sdlc-progress-bar" style="width:${overallPct}%"></div></div>
                </div>
            </div>
            <div class="sdlc-columns">${columns}</div>
        </div>`;
    },

    /** Minimal HTML escaper. */
    _esc(s) {
        return String(s || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    },

    // ═══════════════════════════════════════════════════════
    //  Convenience
    // ═══════════════════════════════════════════════════════

    /** Advance to the next SDLC phase. */
    advancePhase() {
        if (this.currentPhase < this.phases.length - 1) {
            this.currentPhase++;
            console.log(`[SDLCGitHub] Advanced to phase: ${this.phases[this.currentPhase].name}`);
        }
        return this.phases[this.currentPhase];
    },

    /** Get the current phase object. */
    getCurrentPhase() {
        return this.phases[this.currentPhase];
    },

    /** Restore config from localStorage if present. */
    restore() {
        try {
            const saved = localStorage.getItem('sdlc_project_config');
            if (saved) {
                this.projectConfig = JSON.parse(saved);
                console.log('[SDLCGitHub] Restored config for:', this.projectConfig.name);
            }
        } catch (_) {}
        return this;
    },
};

// Expose globally (browser / non-module context)
if (typeof window !== 'undefined') window.SDLCGitHub = SDLCGitHub;
if (typeof globalThis !== 'undefined') globalThis.SDLCGitHub = SDLCGitHub;
