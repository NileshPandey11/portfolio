from flask import Flask, request, jsonify, render_template
from flask_limiter import Limiter
from rag import retrieve, ask_llm_cached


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

if __name__ == "__main__":
    app.run(port=5000)