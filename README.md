# RAG Portfolio Chatbot

My portfolio website with a Retrieval-Augmented Generation (RAG) chatbot that answers visitors' questions about my projects, skills and education using my own profile files.

## How it works
1. The Markdown files in `data/` are split into sections at their `##` headings.
2. Each section is converted into an embedding using `all-MiniLM-L6-v2` (via FastEmbed).
3. For each question, cosine similarity finds the 5 most relevant sections.
4. These sections are sent to `openai/gpt-oss-20b` on Groq, which writes the answer using that context.
5. Answers are cached in `results/cache.json`.

## Tech stack
- Python, Flask
- FastEmbed (ONNX Runtime), NumPy
- Groq API
- HTML, CSS, JavaScript

## Run locally
1. Clone the repository:
   ```bash
   git clone https://github.com/NileshPandey11/portfolio.git
   cd portfolio
   ```
2. Install dependencies:
   ```bash
   uv sync
   ```
3. Create a `.env` file with your Groq API key:
   ```
   GROQ_API_KEY=your_key_here
   ```
4. Start the app:
   ```bash
   uv run python app.py
   ```
5. Open http://127.0.0.1:5000

## Project structure
```
app.py       Flask routes and chat API
rag.py       Chunking, retrieval and LLM call
data/        Profile files used as the knowledge source
templates/   Web page
```

## Author
**Nilesh Pandey**, BS Data Science, IIT Madras
[LinkedIn](https://www.linkedin.com/in/nilesh-pandey-1a403933a/) · [GitHub](https://github.com/NileshPandey11)