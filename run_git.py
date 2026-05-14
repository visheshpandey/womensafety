import subprocess
import os

file_path = r"c:\Users\Janhavi Pandey\Desktop\webroutefinal\webroute\git_output.txt"
with open(file_path, "w") as f:
    try:
        f.write(f"Current Working Directory: {os.getcwd()}\n")
        
        res = subprocess.run(["git", "status"], capture_output=True, text=True)
        f.write("=== STATUS ===\n")
        f.write(res.stdout)
        f.write(res.stderr)
        
        res = subprocess.run(["git", "log", "-1"], capture_output=True, text=True)
        f.write("\n=== LOG ===\n")
        f.write(res.stdout)
        f.write(res.stderr)
        
        res = subprocess.run(["git", "remote", "-v"], capture_output=True, text=True)
        f.write("\n=== REMOTE ===\n")
        f.write(res.stdout)
        f.write(res.stderr)
    except Exception as e:
        f.write(f"Error: {str(e)}")
