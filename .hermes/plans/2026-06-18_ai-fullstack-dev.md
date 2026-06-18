# AppForge Studio → AI Full Stack Dev Platform

> **For Hermes:** Execute using subagent-driven-development with 3 parallel subagents.

**Goal:** Upgrade AppForge Studio from a mobile app builder to an AI-powered Full Stack Development Platform — frontend + backend + database + deployment, all generated from natural language.

**Architecture:** 
- Expand the 4-panel layout into a full IDE-like workspace with file tree, multi-tab code editor, integrated terminal, and AI chat
- AI generates complete full-stack projects (React/Next.js frontend + Express/FastAPI backend + Prisma/SQLAlchemy ORM + Docker)
- New project type system: Mobile App / Web App / API Server / Dashboard / Full Stack
- Monaco Editor (VS Code engine) for code editing with syntax highlighting
- In-browser preview via iframe sandbox
- Existing build system extended for web apps + Docker Compose generation

**Tech Stack:** Vanilla JS (no build tools), Monaco Editor CDN, existing DGX LLM integration

---

## Task Groups (parallel subagents)

### Agent A: AI Full Stack Generator (js/ai-fullstack.js)
New AI module that generates complete full-stack projects from natural language.

**Create:** `js/ai-fullstack.js` (~800 lines)

Features:
- `AIFullStack.generateProject(prompt, projectType)` — generates complete project structure
- Project types: `web-app`, `api-server`, `dashboard`, `full-stack`, `mobile-app` (existing)
- System prompt teaches LLM to output multi-file project JSON
- Response parser creates file tree with code content per file
- Templates for: Next.js + Express/FastAPI + Prisma + Docker
- Integration with existing `AIGenerator` config (DGX / custom API)

Response format:
```json
{
  "name": "My E-Commerce App",
  "type": "full-stack",
  "files": {
    "frontend/package.json": "...",
    "frontend/src/App.tsx": "...",
    "backend/main.py": "...",
    "backend/models.py": "...",
    "docker-compose.yml": "...",
    "README.md": "..."
  }
}
```

### Agent B: Full Stack Studio UI (index.html + css/studio.css)
Redesign the workspace for full-stack development.

**Modify:** `index.html` — major restructure
**Modify:** `css/studio.css` — add full-stack layout styles

Changes:
1. Replace view toggle (編輯/預覽/程式碼/Build) with **Project Type Selector** dropdown (Mobile / Web App / API / Dashboard / Full Stack)
2. Add **File Tree** panel (left sidebar, below components)
3. Add **Code Editor** panel with Monaco Editor (iframe sandbox or direct embed)
4. Add **Project Structure** view replacing phone frame for non-mobile projects
5. Add **Terminal** panel at bottom (collapsible)
6. Update AI panel — new quick prompts for full-stack projects
7. Keep existing mobile drag-drop editor when project type = mobile

### Agent C: Full Stack Code Generator + Editor (js/codegen.js + js/studio.js + js/editor.js)
Multi-file code generation and editing support.

**Create:** `js/editor.js` (~400 lines) — Monaco Editor integration + file management
**Modify:** `js/codegen.js` — add full-stack generation templates
**Modify:** `js/studio.js` — project type switching, file tree, editor integration

Features:
- `ProjectManager` object — manages files, tabs, active file
- Monaco Editor embedded via iframe or direct script (https://cdn.jsdelivr.net/npm/monaco-editor)
- File tree rendering with icons per file type
- Tab bar for open files
- Code generation templates for:
  - React + Vite (web frontend)
  - Next.js (full-stack frontend) 
  - Express.js (API server)
  - FastAPI (Python API)
  - Prisma / SQLAlchemy schemas
  - Docker Compose for full-stack projects
- Export project as ZIP (using JSZip or FileSaver)

## Verification

1. Navigate to http://localhost:8888
2. Verify project type selector appears
3. Select "Full Stack" → verify file tree + editor panels appear
4. Type "做一個部落格系統" in AI chat → verify multi-file generation
5. Click files in tree → verify Monaco editor opens with content
6. Switch to "Mobile" → verify existing drag-drop editor still works
7. Test code export still works for all 4 frameworks

## Files to change

| File | Action | Lines |
|------|--------|-------|
| `js/ai-fullstack.js` | CREATE | ~800 |
| `js/editor.js` | CREATE | ~400 |
| `index.html` | MODIFY | +300 lines |
| `css/studio.css` | MODIFY | +600 lines |
| `js/codegen.js` | MODIFY | +400 lines |
| `js/studio.js` | MODIFY | +300 lines |
