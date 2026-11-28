import glob
import os
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

CHUNK_SIZE = 400
OVERLAP = 50

def load_chunks():
    chunks = []
    for path in glob.glob('data/*.md'):
        with open(path, encoding='utf-8') as f:
            words = f.read().split()
        name = os.path.basename(path)
        start = 0
        while start < len(words):
            text = ' '.join(words[start:start + CHUNK_SIZE])
            chunks.append({'text':text, 'source':name})
            start += CHUNK_SIZE - OVERLAP
    return chunks
    
CHUNKS = load_chunks()
vectorizer = TfidfVectorizer(stop_words='english')
matrix = vectorizer.fit_transform([c['text'] for c in CHUNKS])

def retrieve(question, k=3):
    q_vec = vectorizer.transform([question])
    scores = cosine_similarity(q_vec, matrix)[0]
    top = scores.argsort()[::-1][:k]
    return [CHUNKS[i] for i in top if scores[i] > 0.05]