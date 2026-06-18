"""
AppForge Studio — macOS Build Agent
Runs on a Mac with Xcode installed. Accepts remote build requests and
produces .app / .ipa artifacts using xcodebuild + swift-package-manager.

Usage:
  1. Copy this file to your Mac
  2. pip3 install fastapi uvicorn
  3. python3 agent.py --port 5060
  4. Configure AppForge backend to use this agent
"""

import argparse
import json
import os
import shutil
import subprocess
import uuid
from datetime import datetime
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ══════════════════════════════════════════════
# CONFIG
# ══════════════════════════════════════════════

BUILDS_DIR = Path(os.environ.get("BUILDS_DIR", "/tmp/appforge-xcode-builds"))
XCODE_PATH = os.environ.get("XCODE_PATH", "")  # e.g. /Applications/Xcode-15.app
KEYCHAIN_ID = os.environ.get("KEYCHAIN_ID", "")  # optional: signing keychain
TEAM_ID = os.environ.get("TEAM_ID", "")          # optional: Apple Developer Team ID

# ══════════════════════════════════════════════
# APP
# ══════════════════════════════════════════════

app = FastAPI(title="AppForge macOS Build Agent", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

builds: dict = {}


class BuildRequest(BaseModel):
    code: str                          # SwiftUI source code
    project_name: str = "AppForgeApp"
    bundle_id: str = "com.appforge.app"
    build_target: str = "app"          # "app" (simulator) or "ipa" (device)
    platform: str = "ios"              # "ios" or "macos"
    min_version: str = "17.0"
    signing: bool = False              # code signing


# ══════════════════════════════════════════════
# XCODE HELPERS
# ══════════════════════════════════════════════

def run_cmd(cmd, cwd=None, timeout=300):
    """Run a shell command and return (exit_code, stdout, stderr)."""
    env = os.environ.copy()
    if XCODE_PATH:
        env["DEVELOPER_DIR"] = f"{XCODE_PATH}/Contents/Developer"

    result = subprocess.run(
        cmd, shell=True, cwd=cwd, capture_output=True,
        text=True, timeout=timeout, env=env,
    )
    return result.returncode, result.stdout, result.stderr


def check_xcode():
    """Check Xcode installation."""
    code, out, err = run_cmd("xcode-select -p")
    if code != 0:
        return False, f"Xcode 未安裝: {err.strip()}"
    code, out, err = run_cmd("xcodebuild -version")
    if code != 0:
        return False, f"無法取得 Xcode 版本: {err.strip()}"
    version = out.strip().split("\n")[0]
    return True, version


def check_simulators():
    """List available iOS simulators."""
    code, out, err = run_cmd("xcrun simctl list devices available --json 2>/dev/null | head -1")
    if code != 0:
        return False
    return True


def get_swift_version():
    code, out, err = run_cmd("swift --version")
    if code != 0:
        return "unknown"
    return out.strip().split("\n")[0]


# ══════════════════════════════════════════════
# ROUTES
# ══════════════════════════════════════════════

@app.get("/api/health")
async def health():
    xcode_ok, xcode_ver = check_xcode()
    sim_ok = check_simulators()
    swift_ver = get_swift_version()
    return {
        "status": "ok",
        "os": "macOS",
        "xcode": xcode_ver if xcode_ok else None,
        "xcode_ok": xcode_ok,
        "simulators": sim_ok,
        "swift": swift_ver,
        "team_id": TEAM_ID or None,
    }


@app.get("/api/capabilities")
async def capabilities():
    """Return what this Mac can build."""
    xcode_ok, xcode_ver = check_xcode()
    return {
        "platforms": ["ios", "macos"],
        "targets": ["app", "ipa"],
        "requires_signing_for_ipa": True,
        "xcode_version": xcode_ver if xcode_ok else None,
        "simulators_available": check_simulators(),
    }


@app.post("/api/build")
async def create_build(req: BuildRequest):
    build_id = str(uuid.uuid4())[:8]
    build_dir = BUILDS_DIR / build_id
    build_dir.mkdir(parents=True, exist_ok=True)

    state = {
        "build_id": build_id,
        "status": "queued",
        "framework": "swiftui",
        "platform": req.platform,
        "target": req.build_target,
        "project_name": req.project_name,
        "created_at": datetime.now().isoformat(),
        "logs": [],
        "artifact_path": None,
        "error": None,
    }
    builds[build_id] = state

    # Start async build
    import asyncio
    asyncio.create_task(run_xcode_build(build_id, req))

    return {"build_id": build_id, "status": "queued"}


@app.get("/api/build/{build_id}")
async def get_build(build_id: str):
    if build_id not in builds:
        raise HTTPException(404, "Build not found")
    return builds[build_id]


@app.get("/api/build/{build_id}/download")
async def download(build_id: str):
    if build_id not in builds:
        raise HTTPException(404, "Build not found")
    b = builds[build_id]
    if b["status"] != "done" or not b["artifact_path"]:
        raise HTTPException(400, "Build not complete")
    artifact = Path(b["artifact_path"])
    if not artifact.exists():
        raise HTTPException(404, "Artifact not found")

    from fastapi.responses import FileResponse
    ext = "app" if b["target"] == "app" else "ipa"
    return FileResponse(
        path=str(artifact),
        filename=f"{b['project_name']}.{ext}",
        media_type="application/octet-stream",
    )


# ══════════════════════════════════════════════
# BUILD ENGINE
# ══════════════════════════════════════════════

async def run_xcode_build(build_id: str, req: BuildRequest):
    state = builds[build_id]
    build_dir = BUILDS_DIR / build_id
    project_dir = build_dir / "XcodeProject"
    project_dir.mkdir(exist_ok=True)

    def log(text: str):
        state["logs"].append(text)
        print(f"[{build_id}] {text}")

    try:
        log("🏗️  建立 Xcode 專案結構...")

        # ── Step 1: Create Swift Package structure ──
        log("📦 建立 Swift Package...")

        # Create Package.swift
        pkg_swift = f"""
// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "{req.project_name}",
    platforms: [
        .{"iOS" if req.platform == "ios" else "macOS"}(.v{req.min_version}),
    ],
    products: [
        .executable(name: "{req.project_name}", targets: ["{req.project_name}"]),
    ],
    targets: [
        .executableTarget(
            name: "{req.project_name}",
            path: "Sources/{req.project_name}",
            swiftSettings: [.swiftLanguageMode(.v5)]
        ),
    ]
)
"""
        (project_dir / "Package.swift").write_text(pkg_swift)

        # Create sources directory
        sources_dir = project_dir / "Sources" / req.project_name
        sources_dir.mkdir(parents=True, exist_ok=True)

        # Write user's SwiftUI code as the app entry point
        # Wrap it in a proper @main App struct if needed
        user_code = req.code

        # Check if code already has @main
        if "@main" not in user_code:
            app_code = f"""import SwiftUI

{user_code}

// ── App Entry Point ──
@main
struct {req.project_name}App: App {{
    var body: some Scene {{
        WindowGroup {{
            ContentView()
        }}
    }}
}}
"""
        else:
            app_code = user_code

        (sources_dir / "ContentView.swift").write_text(app_code)

        # ── Step 2: Generate Xcode project from Swift Package ──
        log("🔧 生成 Xcode 專案...")
        code, out, err = run_cmd(
            "xcodebuild -resolvePackageDependencies",
            cwd=str(project_dir),
            timeout=60,
        )
        if out.strip():
            log(out.strip())
        if code != 0 and err.strip():
            log(f"⚠️ Package resolve warning: {err.strip()[:200]}")

        # ── Step 3: Build ──
        if req.build_target == "app":
            # Build for Simulator (no signing needed)
            destination = 'platform=iOS Simulator,name=iPhone 15 Pro,OS=17.0'
            if req.platform == "macos":
                destination = 'platform=macOS'

            log(f"🔨 構建中 (destination: {destination})...")

            cmd = f'xcodebuild build -scheme {req.project_name} -destination "{destination}" -derivedDataPath {build_dir}/DerivedData CODE_SIGNING_ALLOWED=NO'

            code, out, err = run_cmd(cmd, cwd=str(project_dir), timeout=300)

            # Log output (filter important lines)
            for line in (out + err).split("\n"):
                line = line.strip()
                if line and not line.startswith("** BUILD"):
                    log(f"  {line}")
                elif "BUILD SUCCEEDED" in line:
                    log("✅ BUILD SUCCEEDED")
                elif "BUILD FAILED" in line:
                    log("❌ BUILD FAILED")

            if code != 0:
                # Extract error details
                errors = [l for l in err.split("\n") if "error:" in l]
                if errors:
                    log(f"❌ 錯誤: {'; '.join(errors[:3])}")
                raise Exception(f"xcodebuild 失敗 (exit code {code})")

            # Find .app in DerivedData
            app_path = None
            derived = build_dir / "DerivedData"
            if derived.exists():
                for app in derived.rglob("*.app"):
                    if "Debug-iphonesimulator" in str(app) or "Debug" in str(app):
                        app_path = app
                        break

            if app_path:
                # Copy to output
                output_dir = build_dir / "output"
                output_dir.mkdir(exist_ok=True)
                dest = output_dir / app_path.name
                if app_path.is_dir():
                    shutil.copytree(str(app_path), str(dest))
                else:
                    shutil.copy2(str(app_path), str(dest))

                state["artifact_path"] = str(dest)
                state["status"] = "done"
                log(f"🎉 構建成功: {app_path.name}")
            else:
                state["status"] = "failed"
                state["error"] = "找不到 .app 產物"
                log("❌ 找不到 .app 產物")

        elif req.build_target == "ipa":
            # Build for device (requires signing)
            if not TEAM_ID:
                state["status"] = "failed"
                state["error"] = "需要 TEAM_ID 環境變數才能簽名構建 IPA"
                log("❌ IPA 構建需要 Apple Developer Team ID")
                return

            log("🔨 構建中 (Device, signing)...")

            archive_path = f"{build_dir}/archives/{req.project_name}.xcarchive"

            # Archive
            cmd = f'xcodebuild archive -scheme {req.project_name} -archivePath "{archive_path}" -destination "generic/platform=iOS" CODE_SIGN_STYLE=Automatic DEVELOPMENT_TEAM={TEAM_ID}'
            code, out, err = run_cmd(cmd, cwd=str(project_dir), timeout=600)

            for line in (out + err).split("\n"):
                line = line.strip()
                if line and ("error:" in line or "warning:" in line or "BUILD" in line or "Archive" in line):
                    log(f"  {line}")

            if code != 0:
                raise Exception(f"Archive 失敗 (exit code {code})")

            # Export IPA
            log("📦 導出 IPA...")
            export_plist = f"""<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>method</key><string>development</string>
    <key>teamID</key><string>{TEAM_ID}</string>
    <key>uploadBitcode</key><false/>
    <key>uploadSymbols</key><true/>
</dict>
</plist>"""
            plist_path = build_dir / "ExportOptions.plist"
            plist_path.write_text(export_plist)

            ipa_path = f"{build_dir}/output/{req.project_name}.ipa"
            os.makedirs(f"{build_dir}/output", exist_ok=True)

            cmd = f'xcodebuild -exportArchive -archivePath "{archive_path}" -exportPath "{build_dir}/output" -exportOptionsPlist "{plist_path}"'
            code, out, err = run_cmd(cmd, timeout=120)

            for line in (out + err).split("\n"):
                if line.strip():
                    log(f"  {line.strip()}")

            # Find IPA
            ipa_files = list((build_dir / "output").glob("*.ipa"))
            if ipa_files:
                state["artifact_path"] = str(ipa_files[0])
                state["status"] = "done"
                log(f"🎉 IPA 構建成功: {ipa_files[0].name}")
            else:
                state["status"] = "failed"
                state["error"] = "IPA 導出失敗，找不到 .ipa 檔案"
                log("❌ IPA 導出失敗")

        state["finished_at"] = datetime.now().isoformat()

    except Exception as e:
        state["status"] = "failed"
        state["error"] = str(e)
        log(f"❌ 構建錯誤: {e}")


# ══════════════════════════════════════════════
# STARTUP
# ══════════════════════════════════════════════

@app.on_event("startup")
async def startup():
    BUILDS_DIR.mkdir(parents=True, exist_ok=True)
    xcode_ok, xcode_ver = check_xcode()
    swift_ver = get_swift_version()
    print(f"🍎 AppForge macOS Build Agent")
    print(f"   Xcode: {'✅ ' + xcode_ver if xcode_ok else '❌ not found'}")
    print(f"   Swift: {swift_ver}")
    print(f"   Builds dir: {BUILDS_DIR}")
    if TEAM_ID:
        print(f"   Team ID: {TEAM_ID}")
    else:
        print(f"   ⚠️  TEAM_ID not set — IPA signing disabled")


def main():
    parser = argparse.ArgumentParser(description="AppForge macOS Build Agent")
    parser.add_argument("--port", type=int, default=5060, help="Port (default: 5060)")
    parser.add_argument("--host", type=str, default="0.0.0.0", help="Host (default: 0.0.0.0)")
    args = parser.parse_args()

    import uvicorn
    uvicorn.run(app, host=args.host, port=args.port)


if __name__ == "__main__":
    main()
