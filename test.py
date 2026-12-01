from rag import retrieve, ask_llm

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



q = 'What is your education?'
print(ask_llm(q, retrieve(q)))


questions= [
    "Are you Nilesh?",
    'Would you accept a salary of 10 LPA',
    'What is Your strongest skill?',
]
for q in questions:
    print('\nQ:', q)
    print(ask_llm(q, retrieve(q)))
