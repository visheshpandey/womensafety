import subprocess
import sys

with open("seed_output.log", "w") as f:
    result = subprocess.run([sys.executable, "scripts/seed.py"], stdout=f, stderr=subprocess.STDOUT)
    print(f"Exited with code: {result.returncode}")
