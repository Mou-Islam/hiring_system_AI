import os
import shutil
import json
import asyncio
from fastapi import FastAPI, File, UploadFile, Form, HTTPException, Request
from starlette.requests import ClientDisconnect
from fastapi.middleware.cors import CORSMiddleware
from openai import AsyncOpenAI, APIConnectionError, AuthenticationError # MODIFIED: Imported AsyncOpenAI
import pdfplumber
import docx
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

# --- Configuration ---
LOCAL_API_BASE = "http://localhost:8000/v1"

app = FastAPI()

# --- CORS Middleware ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Serve Frontend Files ---
app.mount("/static", StaticFiles(directory="frontend"), name="static")

@app.get("/")
async def read_index():
    """Serves the main HTML file."""
    return FileResponse('frontend/index.html')

# --- Helper Functions ---
def extract_text_from_file(file_path: str) -> str:
    if file_path.endswith(".pdf"):
        with pdfplumber.open(file_path) as pdf:
            return "".join(page.extract_text() for page in pdf.pages if page.extract_text())
    elif file_path.endswith(".docx"):
        doc = docx.Document(file_path)
        return "\n".join(para.text for para in doc.paragraphs)
    else:
        raise HTTPException(status_code=400, detail="Unsupported file type.")

# --- MODIFIED CANCELLATION AND LLM FUNCTIONS ---

async def run_llm_with_cancellation(request: Request, llm_coroutine):
    llm_task = asyncio.create_task(llm_coroutine)
    
    while not llm_task.done():
        try:
            if await request.is_disconnected():
                print("INFO: Client disconnected, cancelling LLM task.")
                llm_task.cancel()
                await asyncio.sleep(0.01)
                raise ClientDisconnect()
            await asyncio.sleep(0.5)
        except ClientDisconnect:
            if not llm_task.cancelled():
                llm_task.cancel()
            raise
        except asyncio.CancelledError:
            print("INFO: LLM task was cancelled externally.")
            raise
            
    try:
        return llm_task.result()
    except asyncio.CancelledError:
        print("INFO: LLM task was cancelled before completion.")
        raise ClientDisconnect()

# MODIFIED: Changed to async def and using AsyncOpenAI
async def generate_jd_with_llm(api_key: str, model_name: str, job_position: str, additional_requirements: str):
    client = AsyncOpenAI(base_url=LOCAL_API_BASE, api_key=api_key)
    prompt = f"""
    You are an expert HR recruitment manager. Your task is to write a clear, concise, and compelling job description for the position of '{job_position}'.
    The job description should include the following sections: **Job Summary**, **Key Responsibilities**, **Required Skills and Qualifications**, **Preferred Qualifications**.
    """
    if additional_requirements:
        prompt += f"\n**Crucial Additional Requirements to Incorporate:**\n{additional_requirements}\n"
    prompt += "\nGenerate the job description as a well-formatted text. Use markdown for bullet points (e.g., using '-')."
    
    # MODIFIED: Added await for the async client call
    return await client.chat.completions.create(
        model=model_name,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.5,
    )

# MODIFIED: Changed to async def and using AsyncOpenAI
async def generate_interview_questions_with_llm(api_key: str, model_name: str, job_position: str, additional_requirements: str):
    client = AsyncOpenAI(base_url=LOCAL_API_BASE, api_key=api_key)
    prompt = f"""
    You are an expert interviewer. Generate 10 insightful interview questions for '{job_position}'.
    Include a mix of technical, behavioral, and situational questions.
    For each question, provide a brief summary of what an ideal answer should contain.
    """
    if additional_requirements:
        prompt += f"\n**Specific Topics/Requirements to Focus On:**\n{additional_requirements}\n"
    prompt += """
    Provide your response strictly in the following JSON format:
    {"questions": [{"question": "...", "ideal_answer_summary": "..."}]}
    """
    # MODIFIED: Added await for the async client call
    return await client.chat.completions.create(
        model=model_name,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.4,
        response_format={"type": "json_object"},
    )

# MODIFIED: Changed to async def and using AsyncOpenAI
async def analyze_cv_with_llm(api_key: str, model_name: str, cv_text: str, job_position: str, additional_requirements: str):
    client = AsyncOpenAI(base_url=LOCAL_API_BASE, api_key=api_key)
    prompt = f"""
    You are a strict HR analyst. Analyze the following CV for the role of '{job_position}'.
    CV Text: --- {cv_text} ---
    """
    if additional_requirements:
        prompt += f"\n**Pay special attention to these requirements:**\n{additional_requirements}\n"
    prompt += """
    Based on this, perform a critical analysis.
    1.  **Profile Summary:** A concise, one-sentence summary.
    2.  **Matching Skills:** List only directly relevant technical skills.
    3.  **Experience Relevance:** Critically evaluate work experience relevance.
    4.  **Weaknesses / Irrelevance:** Explicitly point out major weaknesses.
    5.  **Score:** Provide a score from 0 to 10 based heavily on direct technical skills.
    Provide your response strictly in JSON format:
    {"profile_summary": "...", "matching_skills": ["..."], "experience_relevance": "...", "weaknesses": "...", "score": <number>}
    """
    # MODIFIED: Added await for the async client call
    return await client.chat.completions.create(
        model=model_name,
        messages=[{"role": "user", "content": prompt}],
        temperature=0.1,
        response_format={"type": "json_object"},
    )

# --- API Endpoints (No change in logic, just how they call the helpers) ---
@app.post("/generate-jd/")
async def generate_jd_endpoint(
    request: Request,
    job_position: str = Form(...),
    api_key: str = Form(...),
    model_name: str = Form(...),
    additional_requirements: str = Form("")
):
    try:
        # The helper function is now a coroutine itself
        llm_coro = generate_jd_with_llm(api_key, model_name, job_position, additional_requirements)
        response = await run_llm_with_cancellation(request, llm_coro)
        jd_text = response.choices[0].message.content
        return {"job_description": jd_text}
    except ClientDisconnect:
        print(f"INFO: '/generate-jd/' request aborted by the client.")
        return
    except Exception as e:
        print(f"Error in /generate-jd/: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate-interview-questions/")
async def generate_interview_questions_endpoint(
    request: Request,
    job_position: str = Form(...),
    api_key: str = Form(...),
    model_name: str = Form(...),
    additional_requirements: str = Form("")
):
    try:
        llm_coro = generate_interview_questions_with_llm(api_key, model_name, job_position, additional_requirements)
        response = await run_llm_with_cancellation(request, llm_coro)
        questions = json.loads(response.choices[0].message.content)
        return questions
    except ClientDisconnect:
        print(f"INFO: '/generate-interview-questions/' request aborted by the client.")
        return
    except Exception as e:
        print(f"Error in /generate-interview-questions/: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/analyze-cv/")
async def analyze_cv_endpoint(
    request: Request,
    cv_file: UploadFile = File(...),
    job_position: str = Form(...),
    api_key: str = Form(...),
    model_name: str = Form(...),
    additional_requirements: str = Form("")
):
    temp_dir = "temp_files"
    os.makedirs(temp_dir, exist_ok=True)
    file_path = os.path.join(temp_dir, cv_file.filename)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(cv_file.file, buffer)

    try:
        cv_text = extract_text_from_file(file_path)
        if not cv_text or len(cv_text.strip()) < 50:
             raise HTTPException(status_code=400, detail="Could not extract sufficient text.")
        
        llm_coro = analyze_cv_with_llm(api_key, model_name, cv_text, job_position, additional_requirements)
        response = await run_llm_with_cancellation(request, llm_coro)
        
        analysis = json.loads(response.choices[0].message.content)
        
        return {"filename": cv_file.filename, "analysis": analysis}
    except ClientDisconnect:
        print(f"INFO: '/analyze-cv/' request for {cv_file.filename} aborted by the client.")
        return
    except Exception as e:
        print(f"Error in /analyze-cv/: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)

# To run the server: uvicorn main:app --reload --port 52345