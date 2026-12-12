# Projects by Nilesh Pandey

## Portfolio RAG Chatbot
A chatbot built into this portfolio website. Visitors can ask questions about my projects, skills, education, and experience, and the chatbot answers using my own profile files.
- Stack: Python, Flask, HTML, CSS, JavaScript, Sentence Transformers, Groq API
- Problem solved: Visitors can get quick answers about my work without reading the whole portfolio.
- How it works: The profile files in the data folder are split into sections at their headings. Sentence Transformers (all-MiniLM-L6-v2) converts each section into an embedding. For each question, cosine similarity finds the five most relevant sections. These are sent to the openai/gpt-oss-20b model on Groq, which writes the answer using that context.
- Caching: Answers are cached in a JSON file, so a repeated question with the same context does not call the model again.

## Passport Automation with n8n (n8n workflow automation project)
An automation workflow that reads passport details from a photo sent over WhatsApp and saves them to Google Sheets. The user does not type the details by hand.
- Stack: n8n (self-hosted with Docker), LlamaParse, Groq, Google Sheets, Twilio, ngrok
- Problem solved: Passport details were being typed in manually, which is slow and error-prone.
- How it works: The user sends a passport photo on WhatsApp through Twilio. The workflow checks for duplicate entries and confirms that a document is present. LlamaParse converts the image to text. An LLM running on Groq extracts the fields, such as full name, passport number, and date of birth. The fields are saved to a Google Sheet, and the user receives a WhatsApp confirmation.
- Current status: The project runs on a Twilio trial account, so replies are limited to pre-approved template messages. It currently handles passports only. The Switch and If logic is already in place, so other document types can be added later.
- GitHub: github.com/NileshPandey11/passport-automation-n8n

## Comment Category Prediction
A multi-class classification project that predicts the category of user comments. It was a Kaggle competition project completed in January 2026.
- Stack: Python, scikit-learn
- Problem solved: Assigning the correct category to user comments automatically.
- What I did: I worked with a mixed dataset containing text, numerical, and categorical features. I built text features, handled class imbalance, and compared several classification models using cross-validated performance.
- Competition: kaggle.com/competitions/comment-category-prediction-challenge

## BDM Capstone: Operational Efficiency Analysis for a Retail Medical Store
My Business Data Management capstone project at IIT Madras, completed in September 2025. The client was a local pharmacy.
- Stack: Python, pandas, Matplotlib
- Problem solved: The store needed to understand its inventory and purchasing patterns to run more efficiently.
- What I did: I collected and cleaned four months of purchase and sales records. I converted unstructured billing data into a structured dataset. I then analysed slow-moving inventory, demand seasonality, and supplier cost variation.
- Result: I presented a written business report to the store owner with recommendations on reordering and stocking changes.
- Report: drive.google.com/drive/folders/1L5FE5cznOE9jlndgFFilBrKVdHeU9Zsi

## Hospital Management System
A web application for managing a hospital, with separate roles for Admins, Doctors, and Patients. Each role can interact with the system based on its permissions.
- Stack: Python, HTML, CSS
- GitHub: github.com/NileshPandey11/hospital-management-app

## Placement Portal Application
A web application that connects students and recruiters. It supports job postings, application tracking, and candidate management.
- Stack: Python, HTML, CSS
- GitHub: github.com/NileshPandey11/Placement-Portal-Application

## Summary of All Projects
- Portfolio RAG Chatbot: chatbot on my portfolio website that answers visitor questions from my profile files
- Passport Automation with n8n: workflow that reads passport details from a WhatsApp photo and saves them to Google Sheets
- Comment Category Prediction: Kaggle competition project for multi-class comment classification
- BDM Capstone: operational efficiency analysis of a local pharmacy's inventory and sales records
- Hospital Management System: role-based web application for Admins, Doctors, and Patients
- Placement Portal Application: web application connecting students and recruiters for job postings