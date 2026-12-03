# 🤖 Smart AI Comment Manager (CommentIQ)

An AI-powered web application that automatically classifies, analyzes, and manages comments from multiple sources, helping users understand feedback and extract meaningful insights.

## 📌 About the Project

Smart AI Comment Manager is designed to simplify comment management using Artificial Intelligence. It analyzes comments based on their meaning and context instead of relying only on manual checking or keyword-based filtering.

Users can provide comments manually, upload CSV files, or fetch comments directly from YouTube videos.

The system uses the OpenAI API to classify comments into different categories and provides confidence scores and explanations for each classification.

## ✨ Features

- **Multiple Input Sources:** Enter comments manually, upload CSV files, or fetch YouTube comments using a video URL.
- **AI-Based Classification:** Automatically classifies comments using the OpenAI API.
- **Eight Comment Categories:**
  - Positive
  - Negative
  - Spam
  - Abusive
  - Question
  - Complaint
  - Emotional
  - General
- **Sentiment Analysis:** Understands positive and negative feedback based on comment context.
- **Confidence Scores:** Displays the AI confidence score for each classification.
- **Classification Reasons:** Provides explanations for the assigned categories.
- **AI-Assisted Replies:** Supports contextual reply generation for question-type comments.
- **User Authentication:** Firebase Authentication for secure user login and signup.
- **Dashboard and Analytics:** Displays comment statistics and category distribution.
- **Analysis History:** Maintains a history of previous analyses.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML | Web page structure |
| CSS | Styling and responsive design |
| JavaScript | Frontend functionality |
| Python | Backend development |
| Flask | Backend API framework |
| OpenAI API | AI-based comment classification and reply generation |
| Firebase Authentication | User authentication |
| SQLite | Database |
| YouTube Data API v3 | Fetching YouTube comments |
| Git & GitHub | Version control and project hosting |

## 🏗️ System Architecture

```text
             User
               |
               v
        User Authentication
               |
               v
          Input Comments
               |
       +-------+-------+
       |       |       |
     Manual   CSV   YouTube URL
                       |
                       v
                YouTube API
                       |
                       v
                Flask Backend
                       |
                       v
                 OpenAI API
                       |
                       v
             AI Classification
                       |
                       v
              Result Analysis
                       |
                       v
             Dashboard & Analytics
```

## 📂 Project Structure

```text
AI SMATR/
│
├── backend/
│   ├── spamdetection.py
│   ├── check_models.py
│   └── users.db
│
├── frontend/
│   ├── index.html
│   ├── analyze.html
│   ├── login.html
│   ├── signup.html
│   ├── analyze.js
│   ├── script.js
│   ├── style.css
│   └── other CSS and JS files
│
└── .gitignore
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/llokeshyadav917-sudo/Smart-AI-Comment-Manager.git
```

### 2. Navigate to the Project

```bash
cd Smart-AI-Comment-Manager
cd "AI SMATR"
```

### 3. Install Python Dependencies

```bash
pip install flask flask-cors firebase-admin openai python-dotenv werkzeug
```

### 4. Configure API Keys

Create a `key.env` file inside the backend folder.

Add your API credentials:

```env
OPENAI_API_KEY=your_openai_api_key
YOUTUBE_API_KEY=your_youtube_api_key
```

### 5. Configure Firebase

Place your Firebase service account JSON file inside the backend folder.

Configure your Firebase frontend settings in `firebase-config.js`.

**Important:** Never upload API keys, Firebase service account credentials, or other private credentials to GitHub.

### 6. Run the Backend

From the `AI SMATR` folder, execute:

```bash
python backend/spamdetection.py
```

The Flask backend runs at:

```text
http://127.0.0.1:5000
```

### 7. Run the Frontend

Open the `frontend` folder in VS Code and launch `login.html` using the Live Server extension.

Make sure the backend is running before using the application.

## 🔄 Application Workflow

1. User logs into the application.
2. User provides comments through manual input, CSV upload, or YouTube URL.
3. The system receives or fetches the comments.
4. The OpenAI API analyzes and classifies each comment.
5. The backend returns categories, confidence scores, and reasons.
6. The dashboard displays classified comments and analytics.

## 🚀 Future Enhancements

- Support for more social media platforms.
- Advanced sentiment and emotion analysis.
- Multilingual comment classification.
- Improved analytics and visual reports.
- More personalized AI-generated responses.
- Real-time comment monitoring.

## 🎯 Project Objective

The main objective is to reduce manual effort in comment management by using Artificial Intelligence to classify comments, understand user feedback, and provide meaningful insights through a single platform.

## 👨‍💻 Developer

**Lokesh Katteboina**

GitHub: [llokeshyadav917-sudo](https://github.com/llokeshyadav917-sudo)

---

⭐ If you find this project interesting, feel free to explore the repository!
