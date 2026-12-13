from flask import Flask, request, jsonify, render_template
from flask_limiter import Limiter
from rag import retrieve, ask_llm_cached
import os, requests


app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 4 * 1024   # block large requests
MAX_QUESTION = 300

def client_ip():
    forwarded = request.headers.get("X-Forwarded-For", "")
    return forwarded.split(",")[0].strip() or request.remote_addr

limiter = Limiter(client_ip, app=app, storage_uri="memory://")

@app.errorhandler(429)
def too_many(e):
    return jsonify({"answer": "Too many messages. Please try again later."}), 429

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/chat", methods=['POST'])
@limiter.limit("5 per minute; 30 per day")                  # per visitor
@limiter.limit("300 per day", key_func=lambda: "global")    # all visitors combined
def chat():
    data = request.get_json(silent=True)
    question = data.get("question") if isinstance(data, dict) else None

    if not isinstance(question, str) or not question.strip():
        return jsonify({"error": "Empty question"}), 400
    question = question.strip()
    if len(question) > MAX_QUESTION:
        return jsonify({"answer": "Please keep your question under 300 characters."}), 400

    try:
        answer = ask_llm_cached(question, retrieve(question))
    except RuntimeError as e:
        app.logger.error("LLM call failed: %s", e)
        return jsonify({"answer": "I am unable to answer right now. Please try again shortly."}), 503
    return jsonify({"answer": answer})

@app.route("/api/contact", methods=["POST"])
@limiter.limit("2 per hour; 5 per day")
@limiter.limit("100 per day", key_func=lambda: "global")
def contact():
    d = request.get_json(silent=True)
    if not isinstance(d, dict):
        return jsonify({"error": "Bad request"}), 400
    msg = str(d.get("message", "")).strip()[:1000]
    if len(msg) < 5:
        return jsonify({"error": "Message too short"}), 400
    payload = {
        "access_key": os.environ.get("WEB3FORMS_KEY", ""),
        "subject": str(d.get("topic") or "Hello")[:50] + ": " + str(d.get("name", ""))[:100],
        "name": str(d.get("name", ""))[:100],
        "email": str(d.get("email", ""))[:200],
        "topic": str(d.get("topic", ""))[:50],
        "message": msg,
        "h-captcha-response": str(d.get("captcha", "")),
    }
    try:
        r = requests.post("https://api.web3forms.com/submit", json=payload, timeout=8)
        app.logger.error("W3F %s %s", r.status_code, r.text[:300])
        ok = r.ok and r.json().get("success")
    except Exception:
        ok = False
    return jsonify({"ok": bool(ok)}), (200 if ok else 502)

if __name__ == "__main__":
    app.run(port=5000)