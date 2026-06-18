"""
AppForge Studio — Build Backend
Docker-based app build orchestration for Flutter, React Native, HTML, SwiftUI.
"""

import asyncio
import json
import os
import shutil
import tarfile
import uuid
from datetime import datetime
from pathlib import Path
from typing import Optional

import docker
import httpx
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel

# ══════════════════════════════════════════════
# CONFIG
# ══════════════════════════════════════════════

BUILDS_DIR = Path("/tmp/appforge-builds")
DOCKERFILES_DIR = Path("/app/docker")  # inside container, mapped to ./docker
BUILD_TIMEOUT = 300  # 5 minutes

# macOS Build Agent (remote Xcode builds)
MACOS_AGENT_URL = os.environ.get("MACOS_AGENT_URL", "")  # e.g. http://192.168.1.x:5060

# Framework → Docker image name mapping
FRAMEWORK_CONFIG = {
    "flutter": {
        "dockerfile": "flutter/Dockerfile",
        "image_tag": "appforge-flutter-builder",
        "target_arg": "apk",          # or "web"
        "input_file": "main.dart",
        "artifact_pattern": "*.apk",  # or directory for web
        "artifact_name": "app-release.apk",
        "content_type": "application/vnd.android.package-archive",
    },
    "react": {
        "dockerfile": "react/Dockerfile",
        "image_tag": "appforge-react-builder",
        "target_arg": "",
        "input_file": "App.js",
        "artifact_pattern": "*",
        "artifact_name": "web-bundle.zip",
        "content_type": "application/zip",
    },
    "html": {
        "dockerfile": "html/Dockerfile",
        "image_tag": "appforge-html-builder",
        "target_arg": "",
        "input_file": "index.html",
        "artifact_pattern": "*",
        "artifact_name": "pwa.zip",
        "content_type": "application/zip",
    },
    "swiftui": {
        "dockerfile": None,  # Routed to macOS agent
        "image_tag": None,
        "target_arg": None,
        "input_file": None,
        "artifact_name": "app.app",
        "content_type": "application/octet-stream",
        "remote": True,  # Flag: uses macOS agent
    },
}

# ══════════════════════════════════════════════
# APP
# ══════════════════════════════════════════════

app = FastAPI(title="AppForge Build Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ══════════════════════════════════════════════
# STATE (in-memory)
# ══════════════════════════════════════════════

builds: dict = {}       # build_id → BuildState
ws_clients: dict = {}  # build_id → list[WebSocket]


class BuildRequest(BaseModel):
    framework: str
    code: str
    project_name: str = "appforge_app"
    build_target: str = ""  # optional: "web" for flutter web


class BuildState(BaseModel):
    build_id: str
    framework: str
    project_name: str
    status: str = "queued"       # queued / building / done / failed
    created_at: str = ""
    finished_at: Optional[str] = None
    logs: list[str] = []
    artifact_path: Optional[str] = None
    artifact_size: Optional[int] = None
    error: Optional[str] = None
    container_id: Optional[str] = None
    build_target: str = ""


# ══════════════════════════════════════════════
# DOCKER CLIENT
# ══════════════════════════════════════════════

def get_docker_client():
    try:
        return docker.from_env()
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Docker 不可用: {e}")


# ══════════════════════════════════════════════
# ROUTES
# ══════════════════════════════════════════════

@app.get("/api/health")
async def health():
    try:
        c = get_docker_client()
        c.ping()
        return {"status": "ok", "docker": True, "version": c.version()["Version"][:12]}
    except Exception as e:
        return {"status": "ok", "docker": False, "error": str(e)}


@app.get("/api/frameworks")
async def list_frameworks():
    frameworks = [
        {"id": "flutter", "name": "Flutter", "targets": ["apk", "web"], "icon": "🦋"},
        {"id": "react", "name": "React Native (Expo)", "targets": ["web"], "icon": "⚛️"},
        {"id": "html", "name": "HTML / PWA", "targets": ["pwa"], "icon": "🌐"},
    ]
    # Check if macOS agent is available
    if MACOS_AGENT_URL:
        try:
            async with httpx.AsyncClient(timeout=3) as client:
                r = await client.get(f"{MACOS_AGENT_URL}/api/capabilities")
                if r.status_code == 200:
                    cap = r.json()
                    frameworks.append({
                        "id": "swiftui",
                        "name": "SwiftUI (Xcode)",
                        "targets": ["app", "ipa"],
                        "icon": "🍎",
                        "note": "需要 macOS 機器",
                        "remote": True,
                    })
        except Exception:
            pass
    return {"frameworks": frameworks}


@app.post("/api/build")
async def create_build(req: BuildRequest):
    if req.framework not in FRAMEWORK_CONFIG:
        raise HTTPException(400, f"不支援的框架: {req.framework}")

    config = FRAMEWORK_CONFIG[req.framework]

    # ── Remote build (macOS agent for SwiftUI) ──
    if config.get("remote"):
        if not MACOS_AGENT_URL:
            raise HTTPException(
                400,
                f"{req.framework} 構建需要 macOS Build Agent。\n"
                f"請設定 MACOS_AGENT_URL 環境變數（如 http://192.168.1.x:5060）"
            )
        return await create_remote_build(req, config)

    # ── Local Docker build ──
    if config["dockerfile"] is None:
        raise HTTPException(400, f"{req.framework} 構建不可用")

    build_id = str(uuid.uuid4())[:8]
    build_dir = BUILDS_DIR / build_id
    build_dir.mkdir(parents=True, exist_ok=True)
    input_dir = build_dir / "input"
    output_dir = build_dir / "output"
    input_dir.mkdir(exist_ok=True)
    output_dir.mkdir(exist_ok=True)

    # Write input code
    input_file = input_dir / config["input_file"]
    input_file.write_text(req.code, encoding="utf-8")

    # Write a minimal project structure for React
    if req.framework == "react":
        pkg = input_dir / "package.json"
        if not pkg.exists():
            pkg.write_text(json.dumps({
                "name": req.project_name,
                "version": "1.0.0",
                "dependencies": {
                    "react": "18.2.0",
                    "react-native": "0.73.0",
                    "expo": "~50.0.0",
                }
            }))

    state = BuildState(
        build_id=build_id,
        framework=req.framework,
        project_name=req.project_name,
        created_at=datetime.now().isoformat(),
        build_target=req.build_target or "",
    )
    builds[build_id] = state
    ws_clients[build_id] = []

    # Start async build
    asyncio.create_task(run_build(build_id, req))

    return {"build_id": build_id, "status": "queued", "framework": req.framework}


@app.get("/api/builds")
async def list_builds():
    return {
        "builds": [
            {
                "build_id": b["build_id"],
                "framework": b["framework"],
                "status": b["status"],
                "created_at": b["created_at"],
                "project_name": b["project_name"],
            }
            for b in builds.values()
        ][-20:]  # last 20
    }


@app.get("/api/build/{build_id}")
async def get_build(build_id: str):
    if build_id not in builds:
        raise HTTPException(404, "Build not found")
    return builds[build_id]


@app.get("/api/build/{build_id}/status")
async def get_status(build_id: str):
    if build_id not in builds:
        raise HTTPException(404, "Build not found")
    b = builds[build_id]
    return {
        "build_id": build_id,
        "status": b["status"],
        "progress": len(b["logs"]),
        "error": b.get("error"),
    }


@app.get("/api/build/{build_id}/logs")
async def get_logs(build_id: str):
    if build_id not in builds:
        raise HTTPException(404, "Build not found")
    return {"build_id": build_id, "logs": builds[build_id]["logs"]}


@app.get("/api/build/{build_id}/download")
async def download_artifact(build_id: str):
    if build_id not in builds:
        raise HTTPException(404, "Build not found")
    b = builds[build_id]
    if b["status"] != "done" or not b["artifact_path"]:
        raise HTTPException(400, "Build not complete or no artifact")

    artifact = Path(b["artifact_path"])
    if not artifact.exists():
        raise HTTPException(404, "Artifact file not found on disk")

    config = FRAMEWORK_CONFIG[b["framework"]]
    filename = f"{b['project_name']}_{b['build_target'] or 'release'}.{config['artifact_name'].split('.')[-1] if '.' in config['artifact_name'] else 'zip'}"

    return FileResponse(
        path=str(artifact),
        filename=filename,
        media_type=config["content_type"],
    )


@app.websocket("/api/build/{build_id}/ws")
async def build_ws(websocket: WebSocket, build_id: str):
    await websocket.accept()
    if build_id not in ws_clients:
        ws_clients[build_id] = []
    ws_clients[build_id].append(websocket)

    try:
        # Send current logs
        if build_id in builds:
            for log in builds[build_id]["logs"]:
                await websocket.send_json({"type": "log", "text": log})
            await websocket.send_json({"type": "status", "status": builds[build_id]["status"]})

        # Keep connection open
        while True:
            await asyncio.sleep(1)
            # Send periodic status
            if build_id in builds:
                await websocket.send_json({
                    "type": "status",
                    "status": builds[build_id]["status"],
                })
                if builds[build_id]["status"] in ("done", "failed"):
                    break
    except WebSocketDisconnect:
        pass
    finally:
        if build_id in ws_clients:
            ws_clients[build_id] = [c for c in ws_clients[build_id] if c != websocket]


# ══════════════════════════════════════════════
# BUILD ENGINE
# ══════════════════════════════════════════════

async def run_build(build_id: str, req: BuildRequest):
    state = builds[build_id]
    config = FRAMEWORK_CONFIG[req.framework]
    build_dir = BUILDS_DIR / build_id

    async def log(text: str):
        state["logs"].append(text)
        # Notify WS clients
        for ws in ws_clients.get(build_id, []):
            try:
                await ws.send_json({"type": "log", "text": text})
            except:
                pass

    async def set_status(status: str):
        state["status"] = status
        for ws in ws_clients.get(build_id, []):
            try:
                await ws.send_json({"type": "status", "status": status})
            except:
                pass

    try:
        await log(f"🏗️  準備構建 {req.framework} 專案: {req.project_name}")
        await set_status("building")

        client = get_docker_client()

        # Build Docker image if needed
        dockerfile_path = DOCKERFILES_DIR / config["dockerfile"]
        if not dockerfile_path.exists():
            raise Exception(f"Dockerfile 不存在: {dockerfile_path}")

        await log(f"📦 構建 Docker 鏡像 {config['image_tag']}...")
        image, build_logs = client.images.build(
            path=str(DOCKERFILES_DIR.parent),
            dockerfile=config["dockerfile"],
            tag=config["image_tag"],
            rm=True,
            forcerm=True,
        )
        for chunk in build_logs:
            stream_text = str(chunk.get("stream", "")) if isinstance(chunk, dict) else ""
            if stream_text:
                line = stream_text.strip()
                if line:
                    await log(f"  [docker] {line}")

        await log(f"✅ 鏡像就緒: {config['image_tag']}")

        # Determine build target arg
        target_arg = config["target_arg"]
        if req.framework == "flutter" and req.build_target == "web":
            target_arg = "web"

        # Run build container
        await log(f"🚀 開始構建 (target: {target_arg or 'default'})...")
        container = client.containers.run(
            image=config["image_tag"],
            volumes={
                str(build_dir / "input"): {"bind": "/app/input", "mode": "ro"},
                str(build_dir / "output"): {"bind": "/app/output", "mode": "rw"},
            },
            environment={
                "BUILD_TARGET": target_arg,
            },
            detach=True,
            mem_limit="4g",
            cpu_period=100000,
            cpu_quota=200000,  # 2 CPU
            network_disabled=True,
        )
        state["container_id"] = container.id[:12]

        # Stream logs
        await log(f"📋 容器已啟動: {container.id[:12]}")
        try:
            for line in container.logs(stream=True, timestamps=False):
                line_str = line.decode("utf-8", errors="replace").strip()
                if line_str:
                    await log(line_str)
        except Exception:
            pass

        # Wait for completion
        result = container.wait(timeout=BUILD_TIMEOUT)
        exit_code = result.get("StatusCode", 1)

        if exit_code == 0:
            # Collect artifact
            output_dir = build_dir / "output"
            artifacts = list(output_dir.iterdir())

            if artifacts:
                # Find main artifact
                main_artifact = None
                for pattern in [config["artifact_name"], "*.apk", "*.zip", "*.html"]:
                    matches = list(output_dir.glob(pattern))
                    if matches:
                        main_artifact = matches[0]
                        break

                if not main_artifact:
                    main_artifact = artifacts[0]

                # If multiple files, zip them
                if len(artifacts) > 1:
                    zip_path = output_dir / config["artifact_name"]
                    with tarfile.open(str(zip_path).replace(".zip", ".tar.gz"), "w:gz") as tar:
                        for f in artifacts:
                            tar.add(str(f), arcname=f.name)
                    main_artifact = zip_path
                    state["artifact_path"] = str(zip_path)
                else:
                    state["artifact_path"] = str(main_artifact)

                state["artifact_size"] = main_artifact.stat().st_size
                await set_status("done")
                state["finished_at"] = datetime.now().isoformat()
                size_mb = state["artifact_size"] / (1024 * 1024)
                await log(f"🎉 構建成功！產物: {main_artifact.name} ({size_mb:.1f} MB)")
            else:
                await set_status("failed")
                state["error"] = "構建完成但未找到產物"
                await log("❌ 構建完成但未找到輸出檔案")
        else:
            await set_status("failed")
            state["error"] = f"容器退出碼: {exit_code}"
            await log(f"❌ 構建失敗 (exit code: {exit_code})")

        # Cleanup container
        try:
            container.remove(force=True)
        except:
            pass

    except Exception as e:
        await set_status("failed")
        state["error"] = str(e)
        await log(f"❌ 構建錯誤: {e}")
        # Cleanup container if still running
        cid = state.get("container_id")
        if cid:
            try:
                get_docker_client().containers.get(cid).remove(force=True)
            except:
                pass


# ══════════════════════════════════════════════
# REMOTE BUILD — macOS Agent (Xcode)
# ══════════════════════════════════════════════

async def create_remote_build(req: BuildRequest, config: dict):
    """Route build to macOS agent."""
    build_id = str(uuid.uuid4())[:8]

    state = BuildState(
        build_id=build_id,
        framework=req.framework,
        project_name=req.project_name,
        created_at=datetime.now().isoformat(),
        build_target=req.build_target or "",
    )
    builds[build_id] = state.dict()
    ws_clients[build_id] = []

    asyncio.create_task(run_macos_build(build_id, req))

    return {"build_id": build_id, "status": "queued", "framework": req.framework, "remote": True}


async def run_macos_build(build_id: str, req: BuildRequest):
    """Build on remote macOS agent and proxy result."""
    state = builds[build_id]

    async def log(text: str):
        state["logs"].append(text)
        for ws in ws_clients.get(build_id, []):
            try:
                await ws.send_json({"type": "log", "text": text})
            except:
                pass

    async def set_status(status: str):
        state["status"] = status
        for ws in ws_clients.get(build_id, []):
            try:
                await ws.send_json({"type": "status", "status": status})
            except:
                pass

    try:
        await log(f"🍎 遠端 macOS 構建: {req.project_name}")
        await log(f"📡 連線到 macOS Agent: {MACOS_AGENT_URL}")
        await set_status("building")

        # Send build request to macOS agent
        async with httpx.AsyncClient(timeout=600) as client:
            r = await client.post(
                f"{MACOS_AGENT_URL}/api/build",
                json={
                    "code": req.code,
                    "project_name": req.project_name,
                    "bundle_id": f"com.appforge.{req.project_name.lower().replace(' ', '-')}",
                    "build_target": req.build_target or "app",
                    "platform": "ios",
                    "min_version": "17.0",
                    "signing": bool(os.environ.get("TEAM_ID")),
                },
            )

            if r.status_code != 200:
                raise Exception(f"macOS Agent 回應錯誤: HTTP {r.status_code} — {r.text[:200]}")

            data = r.json()
            remote_build_id = data["build_id"]
            await log(f"📋 macOS Build ID: {remote_build_id}")

            # Poll remote build status
            import time
            last_log_idx = 0
            start_time = time.time()

            while time.time() - start_time < 600:  # 10 min timeout
                await asyncio.sleep(2)

                try:
                    r = await client.get(f"{MACOS_AGENT_URL}/api/build/{remote_build_id}")
                    remote = r.json()

                    # Stream new logs
                    remote_logs = remote.get("logs", [])
                    for i in range(last_log_idx, len(remote_logs)):
                        await log(remote_logs[i])
                    last_log_idx = len(remote_logs)

                    if remote["status"] == "done":
                        # Download artifact
                        await set_status("downloading")
                        await log("📦 下載構建產物...")

                        r = await client.get(
                            f"{MACOS_AGENT_URL}/api/build/{remote_build_id}/download",
                            follow_redirects=True,
                        )
                        if r.status_code == 200:
                            # Save artifact locally
                            build_dir = BUILDS_DIR / build_id
                            build_dir.mkdir(parents=True, exist_ok=True)
                            ext = "ipa" if (req.build_target == "ipa") else "app"
                            artifact_path = build_dir / f"{req.project_name}.{ext}"
                            artifact_path.write_bytes(r.content)

                            state["artifact_path"] = str(artifact_path)
                            state["artifact_size"] = len(r.content)
                            state["status"] = "done"
                            state["finished_at"] = datetime.now().isoformat()
                            size_mb = len(r.content) / (1024 * 1024)
                            await log(f"🎉 構建完成！產物大小: {size_mb:.1f} MB")
                            await set_status("done")
                        else:
                            raise Exception(f"下載產物失敗: HTTP {r.status_code}")
                        break

                    elif remote["status"] == "failed":
                        error = remote.get("error", "未知錯誤")
                        raise Exception(f"macOS 構建失敗: {error}")

                    # Still building
                    await set_status("building")

                except httpx.ReadError:
                    await log("⚠️ macOS Agent 連線中斷，重試...")

            else:
                raise Exception("構建超時（10 分鐘）")

    except Exception as e:
        await set_status("failed")
        state["error"] = str(e)
        await log(f"❌ 遠端構建錯誤: {e}")


# ══════════════════════════════════════════════
# STARTUP
# ══════════════════════════════════════════════

@app.on_event("startup")
async def startup():
    BUILDS_DIR.mkdir(parents=True, exist_ok=True)
    print(f"🔧 AppForge Build Service starting...")
    print(f"📁 Builds directory: {BUILDS_DIR}")
    try:
        c = get_docker_client()
        c.ping()
        print(f"🐳 Docker connected: {c.version()['Version'][:20]}")
    except Exception as e:
        print(f"⚠️  Docker NOT available: {e}")
        print("   Build功能將不可用")

    # Check macOS agent
    if MACOS_AGENT_URL:
        try:
            async with httpx.AsyncClient(timeout=3) as client:
                r = await client.get(f"{MACOS_AGENT_URL}/api/health")
                if r.status_code == 200:
                    h = r.json()
                    print(f"🍎 macOS Agent connected: {h.get('xcode', 'unknown')}")
                else:
                    print(f"⚠️  macOS Agent at {MACOS_AGENT_URL} 回應異常")
        except Exception as e:
            print(f"⚠️  macOS Agent NOT reachable: {e}")
    else:
        print("🍎 macOS Agent: not configured (SwiftUI build disabled)")
