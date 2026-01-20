# hiring_system_AI
An AI-powered web application to streamline your hiring process by generating job descriptions, analyzing CVs, and creating interview questions—all using your local Large Language Model (LLM) via a secure API gateway.  
This tool is designed to be a "local-first" solution, ensuring that all sensitive candidate data remains on your machine and is processed by your own AI models.  

## Key Features:   
**Three Core HR Workflows:**  
- **Job Description Generator:** Create professional, well-structured job descriptions from a simple job title and a few key requirements.
- **CV Analyzer & Sorter:** Upload multiple CVs (.pdf, .docx) and have the AI analyze them against a job position, providing a ranked list of candidates based on a match score.
- **Interview Question Generator:** Instantly create a set of relevant technical, behavioral, and situational questions for any job role, complete with ideal answer summaries.
- **Ranked Results & Detailed Reports:** View a clean, ranked dashboard of all analyzed candidates. Click on any candidate to see a detailed report including a profile summary, matching skills, experience relevance, and potential weaknesses.
- **Local & Secure:** Works with the Ollama API Gateway to ensure all requests are authenticated and processed locally. No data is sent to external cloud services.
- **Responsive & Cancellable:** Long-running AI tasks can be cancelled. If you navigate away or click "Reset", the backend task is terminated, saving system resources.
- **Modern UI:** A clean, responsive, and intuitive single-page application interface built with vanilla HTML, CSS, and JavaScript.

# Getting Started  
## Prerequisites  
- Python 3.8+  
- **Ollama:** You must have Ollama installed and running with at least one model pulled (e.g., ollama pull llama3:8b).  
- **Ollama API Gateway:** The previous project (the API Key Manager & Gateway) must be running, as this application depends on it for API key authentication. By default, it runs on http://localhost:8000.  

## ⚙️ Setup & Installation  

1. Clone the Repository  
- git clone https://github.com/abirfan3724/hiring_system_AI.git
- cd hiring_system_AI  

## Create a Virtual Environment  
**It's highly recommended to use a virtual environment.**  
- python -m venv venv  
- source venv/bin/activate  # On macOS/Linux  
- .\venv\Scripts\activate  # On Windows  

## Install Dependencies
**This project requires several Python packages to run.**  
- pip install "fastapi[all]" openai pdfplumber python-docx
- fastapi[all]: The web framework and all its optional dependencies (like uvicorn for the server).
- openai: To interact with the OpenAI-compatible API gateway.
- pdfplumber: To extract text from .pdf files.
- python-docx: To extract text from .docx files.
- **Run the Server**: uvicorn main:app --reload --port 52345  
  
**The application will now be available at http://localhost:52345.**  

# How to Use  
## Start Your Services:  

- Ensure your Ollama instance is running.  
- Start the Ollama API Gateway server (from the previous project, usually on localhost:8000).  
- Start this Hiring_system server (on localhost:52345).  

## Initial Setup:  
- Open your browser and navigate to http://localhost:52345.  
- Enter your API Key (generated from the API Gateway dashboard) and the Model Name you want to use (e.g., llama3:8b).  
- Click **"Go →"**.    

## Choose a Workflow:    
**You will be taken to the Workflow Menu. Select one of the three options:**  
1. **Job Description:** To create a JD.  
2. **CV Sorting:** To analyze resumes.  
3. **Interview Questions:** To generate questions.  

## Execute a Task:    
- **For Job Descriptions / Interview Questions:** Fill in the job position and any additional requirements, then click "Generate". The results will appear on the same page.  
- **For CV Sorting:** Fill in the job details, click "Add CV(s)" to upload your files, and then click "Analyze All CVs". You will be automatically redirected to the results page upon completion.  
- **Review Results:** On the Analysis Results page, you'll see all candidates ranked by their match score.  
- Click on any candidate's card to view a detailed breakdown of the AI's analysis.  

## Project Structure  

├── frontend/  
│   ├── index.html                       # The single HTML file containing all page views.  
│   ├── script.js                        # Core frontend logic, page navigation, and API calls.  
│   └── style.css                        # All styling for the application.  
│   └── favicon.ico                      # The application's icon.  
└── main.py                              # The FastAPI backend server.  
    ├── /static                          # Serves the frontend files.  
    ├── /generate-jd                     # Endpoint for creating job descriptions.  
    ├── /analyze-cv                      # Endpoint for processing and analyzing CVs.  
    └── /generate-interview-questions    # Endpoint for creating questions.  

