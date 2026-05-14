import http.server
import socketserver
import webbrowser
import threading
import os

# Ensure we are in the frontend directory
os.chdir(os.path.dirname(os.path.abspath(__file__)))

PORT = 3000
Handler = http.server.SimpleHTTPRequestHandler

def open_browser():
    print(f"Opening browser to http://localhost:{PORT}/login.html")
    webbrowser.open(f'http://localhost:{PORT}/login.html')

try:
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        print(f"Frontend server running on port {PORT}")
        threading.Timer(1.0, open_browser).start()
        httpd.serve_forever()
except OSError as e:
    print(f"Port {PORT} is already in use. Try closing your other server and run this again.")
