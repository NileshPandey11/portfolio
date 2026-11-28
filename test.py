from rag import retrieve

questions = [
    'Which project used n8n?',
    'What is your education?',
    'Do you have any work experience',
    'What is your email?',
]
for q in questions:
    print('\nQ:', q)
    for c in retrieve(q):
        print(' ', c['source'], '->', c['text'][:60])
