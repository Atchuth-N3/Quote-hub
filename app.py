from flask import Flask, jsonify, render_template, send_from_directory
from flask_cors import CORS
import sqlite3
import requests
import os

app = Flask(
    __name__,
    template_folder="../frontend",
    static_folder="../frontend/static"
)
CORS(app)

DB_PATH = os.path.join(os.path.dirname(__file__), "quotes.db")

# ---------------------------------------------------------------------------
# Database helpers
# ---------------------------------------------------------------------------

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS recently_viewed (
                id        INTEGER PRIMARY KEY AUTOINCREMENT,
                quote     TEXT    NOT NULL,
                author    TEXT    NOT NULL DEFAULT 'Unknown',
                viewed_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        conn.commit()


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/quote", methods=["GET"])
def get_quote():
    """Fetch a random quote from an external API and save it to history."""
    try:
        response = requests.get("https://zenquotes.io/api/random", timeout=8)
        data = response.json()[0]
        quote  = data.get("q", "Keep going.")
        author = data.get("a", "Unknown")
    except Exception:
        # Fallback quote if API is unreachable
        quote  = "The only way to do great work is to love what you do."
        author = "Steve Jobs"

    # Save to recently-viewed history
    with get_db() as conn:
        conn.execute(
            "INSERT INTO recently_viewed (quote, author) VALUES (?, ?)",
            (quote, author)
        )
        conn.commit()

    return jsonify({"quote": quote, "author": author})


@app.route("/api/history", methods=["GET"])
def get_history():
    """Return the last 20 viewed quotes."""
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, quote, author, viewed_at FROM recently_viewed "
            "ORDER BY viewed_at DESC LIMIT 20"
        ).fetchall()
    return jsonify([dict(r) for r in rows])


@app.route("/api/history/<int:quote_id>", methods=["DELETE"])
def delete_quote(quote_id):
    """Remove a single quote from history."""
    with get_db() as conn:
        conn.execute("DELETE FROM recently_viewed WHERE id = ?", (quote_id,))
        conn.commit()
    return jsonify({"success": True})


@app.route("/api/history/clear", methods=["DELETE"])
def clear_history():
    """Wipe all history."""
    with get_db() as conn:
        conn.execute("DELETE FROM recently_viewed")
        conn.commit()
    return jsonify({"success": True})


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)
