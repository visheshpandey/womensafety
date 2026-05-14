import subprocess
import os

print("Running test_db.py...")
with open("test_db_output.txt", "w") as f:
    process = subprocess.Popen(
        [r".\venv\Scripts\python.exe", "test_db.py"],
        stdout=f,
        stderr=subprocess.STDOUT
    )
    process.wait()
print("Done")
