import subprocess
import time
import sys

print("Starting uvicorn...")
with open("uvicorn_log.txt", "w") as f:
    process = subprocess.Popen(
        [r".\venv\Scripts\python.exe", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"],
        stdout=f,
        stderr=subprocess.STDOUT
    )
    try:
        # Wait for up to 10 seconds to see if it crashes
        process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        # If it's still running after 10s, it's probably hanging or actually working.
        process.terminate()
        print("Process timed out (was still running after 10s). Terminated.")
print("Done")
