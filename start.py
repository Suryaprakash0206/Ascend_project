"""Start the single-user planner on this machine."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import threading
import time
import webbrowser

root = Path(__file__).resolve().parent
front = root / "frontend"
back = root / "backend"
if not (front / "dist/index.html").exists():
    npm = shutil.which("npm.cmd" if os.name == "nt" else "npm")
    if not npm:
        sys.exit("Install Node.js 22.12+ to build the frontend from source.")
    subprocess.run([npm, "ci"], cwd=front, check=True)
    subprocess.run([npm, "run", "build"], cwd=front, check=True)

os.chdir(back)
sys.path.insert(0, str(back))
try:
    import uvicorn
    from main import app
except ModuleNotFoundError as error:
    sys.exit(f"Missing {error.name}. Run python -m pip install -r backend/requirements.txt from the project root.")

port = int(os.getenv("ASCEND_PORT", "8765"))
server = uvicorn.Server(uvicorn.Config(app, host="127.0.0.1", port=port))


def open_browser():
    while not server.started:
        time.sleep(0.2)
    webbrowser.open(f"http://127.0.0.1:{port}/")


if __name__ == "__main__":
    if "--no-browser" not in sys.argv:
        threading.Thread(target=open_browser, daemon=True).start()
    server.run()
