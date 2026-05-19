# Nikitha Build Tech - HR AI Recruitment Portal

A comprehensive and automated Human Resources recruitment and hiring platform built for Nikitha Build Tech. This system streamlines the hiring pipeline, from pulling candidate applications from Google Forms to generating and sending personalized offer letters.

## Features

- **Automated Candidate Sourcing**: Connects directly to Google Forms via CSV exports to automatically pull candidate applications into the pipeline.
- **AI-Driven ATS Scoring**: Automatically parses candidate details (Degree, Experience, Specialization, Location) and assigns an ATS match score.
- **Automated Interview Scheduling**: Schedule interviews and blast customized emails to selected candidates with one click.
- **Attendance & Response Tracking**: Monitors candidate replies directly through Gmail integration and updates the attendance status automatically.
- **Dynamic Offer Letter Generation**: Upload customizable `.docx` templates for both Full-Time and Intern roles. Automatically generates personalized offer letters based on pipeline data (CTC, Stipend, Joining Date, Role).
- **History & Tracking**: Retains history of all candidates processed and offer letters sent for audit purposes.
- **Premium User Interface**: Features a modern, skeuomorphic metallic aesthetic with smooth animations built using `framer-motion`.

## Tech Stack

### Frontend
- **React 19**
- **React Router v7** for routing
- **Framer Motion** for smooth UI transitions and micro-interactions
- **React Hot Toast** for notifications
- **CSS3** (Custom Skeuomorphic Metallic Theme)

### Backend
- **Python / FastAPI** for a high-performance RESTful API.
- **Pandas** for Google Form CSV data extraction and data processing.
- **Python-Docx** for Word Document template injection (Offer letters).
- **SMTP & IMAP (Gmail API)** for sending interview invites/offers and listening for candidate responses.

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- Python 3.9+
- A Google Account with an App Password generated for SMTP email services.

### Backend Setup
1. Navigate to the `backend` directory:
   ```bash
   cd backend
   ```
2. Install Python dependencies (e.g., `fastapi`, `uvicorn`, `pandas`, `python-docx`, `pydantic`):
   ```bash
   pip install fastapi uvicorn pandas python-docx pydantic
   ```
3. Run the development server:
   ```bash
   uvicorn app.main:app --reload
   ```
   *The backend will typically run on `http://127.0.0.1:8000`.*

### Frontend Setup
1. Navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install Node modules:
   ```bash
   npm install
   ```
3. Start the React development server:
   ```bash
   npm start
   ```
   *The frontend will be accessible at `http://localhost:3000`.*

## System Configuration (Settings)

Once the application is running, navigate to the **Settings** page in the HR portal to configure:
1. **Gmail App Password**: Provide the email and App Password used by the system to dispatch automated emails.
2. **Google Form Link**: Paste the CSV output link of the target Google Form to sync candidate applications.
3. **Offer Letter Templates**: Upload your base `.docx` templates for both Intern and Full-Time hires. The system supports multiple dynamic placeholders:
   - `{name}` - Candidate's Name
   - `{role}` - Job Role
   - `{salary}` - CTC (Full-Time)
   - `{stipend}` - Stipend amount (Intern)
   - `{months}` - Duration in months (Intern)
   - `{joining_date}` - Joining Date
   - `{issue_date}` - Date the offer is generated

## Usage Workflow
1. Go to the **Candidates Page** to review fresh Google Form applicants.
2. Filter or select top candidates based on ATS score and move them into the hiring pipeline.
3. Navigate to the **Hiring Pipeline** (Final Page).
4. **Stage 1**: Schedule an interview date/time and send automated email invites.
5. **Stage 2**: Await candidate responses. View live tracking of Confirmed/Declined/Pending statuses. Look out for "Issue" responses, which allow direct replies from the system.
6. **Stage 3**: For candidates who successfully pass, generate their offer letters by inputting their Role Type (Full-Time or Intern), CTC/Stipend, and Joining Date. Click send to generate `.docx` PDFs and send them directly to the candidate's inbox.

---
*Developed for Nikitha Build Tech HR Department.*
