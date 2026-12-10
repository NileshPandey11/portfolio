from flask import Flask, request, jsonify, render_template
from rag import retrieve, ask_llm_cached


app = Flask(__name__)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/api/chat", methods=['POST'])
def chat():
    data = request.get_json(silent=True) or {}
    question = (data.get("question") or "").strip()

    if not question:
        return jsonify({"error":"Empty question"}), 400

    chunks = retrieve(question)
    try:
        answer = ask_llm_cached(question, chunks)
    except RuntimeError as e:
        app.logger.error("LLM call failed: %s", e)
        return jsonify({"answer": "I am unable to answer right now. Please try again shortly."}), 503
    return jsonify({"answer": answer})

if __name__ == "__main__":
    app.run(debug=True, port=5000)