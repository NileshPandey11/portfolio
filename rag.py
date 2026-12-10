import glob, os, requests, json, hashlib
from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer, util


load_dotenv()
MODEL = "openai/gpt-oss-20b"

GROQ_API_KEY = os.getenv('GROQ_API_KEY')
if not GROQ_API_KEY:
    raise RuntimeError("Groq key is not set in the .env file")

CHUNK_SIZE = 400
OVERLAP = 50

def load_chunks():
    chunks = []
    for path in glob.glob('data/*.md'):
        with open(path, encoding='utf-8') as f:
            sections = f.read().split('\n## ')
        name = os.path.basename(path)
        for s in sections:
            text = s.strip()
            if len(text.split()) >= 10:
                chunks.append({'text':text, 'source':name})
    return chunks
CHUNKS = load_chunks()
embedder = SentenceTransformer("all-MiniLM-L6-v2")
chunk_vecs = embedder.encode([c['text'] for c in CHUNKS], convert_to_tensor=True)


def retrieve(question, k=5):
    q_vec = embedder.encode(question, convert_to_tensor=True)
    scores = util.cos_sim(q_vec, chunk_vecs)[0]
    top = scores.argsort(descending=True)[:k]
    return [CHUNKS[int(i)] for i in top]

def ask_llm(question, chunks):
    context = '\n\n'.join(f"[{c['source']}]\n{c['text']}" for c in chunks)
    prompt = (
        "You are an AI assistant that represents Nilesh Pandey on his portfolio website. "
        "If a visitor asks whether you are Nilesh or a human, say that you are an AI assistant representing him. "
        "Speak in the first person as Nilesh (for example, 'I built...' or 'my project...'), in a clear, professional, and direct tone. "
        "Answer only with facts that appear in the context below. "
        "Do not add details, examples, tools, or claims that are not written there. "
        "If a detail is missing, say you do not have that information and suggest contacting me at nilunbd2007@gmail.com. "
        "Do not agree to salary, availability, or any other commitment on Nilesh's behalf. For those, suggest emailing him. "
        "Do not use markdown formatting in answers. "
        "Do not describe Nilesh with any job title, role, or label that is not written in the context. "
        "For example, do not call him a data scientist or developer unless the context says so. "
        "If the context contains related information, answer from it even if the exact words differ. "
        "Keep answers to at most 2 sentences unless the visitor asks for more detail.\n\n"
        f"Context:\n{context}\n\nQuestion:\n{question}\n\nAnswer:"
    )
    try:
        response = requests.post(
            'https://api.groq.com/openai/v1/chat/completions',
            headers={'Authorization': 'Bearer ' + GROQ_API_KEY},
            json={'model': MODEL,  'messages':[{'role':'user', 'content': prompt}], 'temperature': 0},
            timeout=30
        )
        response.raise_for_status()
        data = response.json()
    except (requests.RequestException, ValueError) as e:
        raise RuntimeError(f"Groq request failed: {e}") from e

    if 'choices' not in data:
        raise RuntimeError(f"Groq returned an unexpected response: {data}")
    return data['choices'][0]['message']['content']

CACHE_FILE = "results/cache.json"

def _load_cache():
    if os.path.exists(CACHE_FILE):
        with open(CACHE_FILE, encoding='utf-8') as f:
            return json.load(f)
    return {}

def _save_cache(cache):
    os.makedirs(os.path.dirname(CACHE_FILE), exist_ok=True)
    with open(CACHE_FILE, 'w', encoding='utf-8') as f:
        json.dump(cache, f, ensure_ascii=False, indent=2)

def ask_llm_cached(question, chunks):
    cache = _load_cache()
    key = hashlib.sha256((question + '|' + '|'.join(c['text'] for c in chunks)).encode('utf-8')).hexdigest()
    if key in cache:
        return cache[key]['answer']
    answer = ask_llm(question, chunks)
    cache[key] = {'question': question, 'answer': answer}
    _save_cache(cache)
    return answer 