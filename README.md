# AI Automation Hub

A comprehensive full-stack automation platform designed to streamline customer communication through WhatsApp and Email. This project features a beautiful, responsive frontend and a robust backend powered by Node.js, Express, Puppeteer (`whatsapp-web.js`), and Python-based email agents.

## Features

- **WhatsApp Automation:** Connect your WhatsApp account via QR code, create message templates, and run bulk messaging campaigns with live progress tracking.
- **Email Automation:** Run email campaigns using a dedicated Python email agent powered by Groq LLMs.
- **Premium Frontend:** A polished, fully responsive UI built with pure HTML/CSS/JS (no build steps required). It acts as an app-like product supporting mobile to ultra-wide desktop displays.
- **Automation Wizard:** 2-step workflow for uploading contacts (CSV/XLS/XLSX), customizing messages, and launching campaigns.
- **Real-time Progress Tracking:** Live feedback on automation status (running, paused, stopped, completed) with detailed contact logs.

---

## Project Structure

```
AI AUTOMATION HUB/
├── server.js              # Main Express backend server & WhatsApp controller
├── data.json              # Local database (ignored in git)
├── .env                   # Environment variables (ignored in git)
├── frontend/              # Frontend web application
│   ├── index.html         # Main entry point
│   ├── css/               # Modular CSS design system
│   └── js/                # Client-side logic & API integration
└── EMAIL-AGENT/           # Python-based email automation agent
    ├── headless_main.py   # Main Python email script
    ├── .env               # Email agent credentials (ignored in git)
    └── jobs/              # Email job logs & progress (ignored in git)
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18.0.0 or higher)
- [Python 3](https://www.python.org/)
- Google Chrome / Chromium (for Puppeteer to run WhatsApp Web)

### 1. Installation

Clone the repository and install dependencies:

```bash
git clone <your-github-repo-url>
cd "AI AUTOMATION HUB"
npm install
```

### 2. Configuration & Credentials

> **⚠️ SECURITY WARNING:** Never commit your `.env`, `data.json`, or any `.csv` files to GitHub. The `.gitignore` has been pre-configured to ignore these files.

**WhatsApp Automation:**
The WhatsApp session is stored locally in the `.wwebjs_auth/` folder upon your first QR code scan. This folder is ignored by git.

**Email Automation:**
In the `EMAIL-AGENT/` directory, create a `.env` file (this will be ignored by Git) with the following credentials:
```env
EMAIL=your_email@gmail.com
APP_PASSWORD=your_app_password
GROQ_KEYS=your_groq_api_key
```
*(Note: You can also configure these settings directly from the frontend UI Settings page, which will securely write to this `.env` file).*

### 3. Running the Application

To run the complete application (Backend + Frontend):

```bash
node server.js
```

Once running, the backend server and frontend application will be available at:
`http://localhost:3000`

---

## Deployment

### Frontend (Netlify / Vercel)
If you wish to deploy **only the frontend** to Netlify, you can set the publish directory to `frontend`. 
*Note: Since the frontend expects a backend server (`server.js`) to handle WhatsApp Web (Puppeteer) and Python processes, deploying only the frontend to Netlify will require updating the API endpoints in `frontend/js/store.js` to point to where you host your backend.*

### Backend (Render / Railway / VPS)
Because the backend relies on Puppeteer (which requires a browser binary) and Python, it cannot be hosted on static hosts like Netlify or standard serverless environments easily. We recommend deploying the backend to a VPS (like DigitalOcean, AWS EC2) or a service like Railway/Render using a Docker container.

---

## Security Checklist Before Pushing to GitHub

Before you push this code to GitHub, ensure:
- [x] `.env` files are not staged (Check both root and `EMAIL-AGENT/.env`).
- [x] `.wwebjs_auth/` folder is not staged (contains your WhatsApp session).
- [x] `data.json` is not staged (contains your templates and automation history).
- [x] Any `.csv` files containing personal contact details are not staged.

*(The provided `.gitignore` in this repository automatically handles all of the above).*

---

## License

This project incorporates `whatsapp-web.js` under the Apache-2.0 License.
