import glob
import os
from dotenv import load_dotenv
import requests
from sentence_transformers import SentenceTransformer, util


load_dotenv()
MODEL = "openai/gpt-oss-20b"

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


def retrieve(question, k=3):
    q_vec = embedder.encode(question, convert_to_tensor=True)
    scores = util.cos_sim(q_vec, chunk_vecs)[0]
    top = scores.argsort(descending=True)[:k]
    return [CHUNKS[int(i)] for i in top]

def ask_llm(question, chunks):
    context = '\n\n'.join(f"[{c['source']}]\n{c['text']}" for c in chunks)
    prompt = (
        "You are an AI assistant that represents Nilesh Pandey on his portfolio website. "
        "Speak in the first person as Nilesh (for example, 'I built...' or 'my project...'), in a clear professional, and direct tone. "
        "If a visitor asks whether you are Nilesh or a human, say that you are an AI assistant representing him. "
        "Use only the context below. Do not invent projects, skills, dates, scores, or links. "
        "Do not agree to salary, availability, or any other commitment on Nilesh's behalf. For those suggest emailing him. "
        "If the answer is not in the context, say so honestly and suggest that the visitor email Nilesh by name. "
        "Do not use markdown formatting in answers. "
        "Keep answers to 2 to 4 sentences unless the visitor asks for more detail.\n\n"
        f"Context:\n{context}\n\nQuestion:\n{question}\n\nAnswer:"
    )
    response = requests.post(
        'https://api.groq.com/openai/v1/chat/completions',
        headers={'Authorization': 'Bearer ' + os.getenv('GROQ_API_KEY')},
        json={'model':MODEL, 'messages':[{'role':'user', 'content':prompt}]},
        timeout=30
    )
    data = response.json()
    return data['choices'][0]['message']['content']