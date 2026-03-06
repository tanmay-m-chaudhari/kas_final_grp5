import os
from dotenv import load_dotenv

load_dotenv(dotenv_path="../../.env")

from app import create_app

app = create_app()

if __name__ == "__main__":
    port = int(os.getenv("API_PORT", "3000"))
    app.run(host="0.0.0.0", port=port, debug=False)
