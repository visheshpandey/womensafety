import sys
import traceback
try:
    from app.main import app
    print("Successfully imported app.main.app")
except Exception as e:
    print("Failed to import app.main.app:")
    traceback.print_exc()
