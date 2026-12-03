from flask import Flask, request, jsonify, session
from flask_cors import CORS

import firebase_admin
from firebase_admin import credentials, auth

from openai import OpenAI
from dotenv import load_dotenv

from werkzeug.security import (
    generate_password_hash,
    check_password_hash
)

import json
import os
import sqlite3
import re

from urllib.parse import urlparse, parse_qs
from urllib.request import urlopen
from urllib.error import HTTPError, URLError


# ==========================================
# BASE DIRECTORY
# ==========================================

BASE_DIR = os.path.dirname(
    os.path.abspath(__file__)
)


# ==========================================
# LOAD API KEYS FROM key.env
# ==========================================

ENV_FILE = os.path.join(
    BASE_DIR,
    "key.env"
)

load_dotenv(ENV_FILE)


# ==========================================
# OPENAI API KEY
# ==========================================

api_key = os.getenv(
    "OPENAI_API_KEY"
)

if not api_key:

    raise ValueError(
        "OPENAI_API_KEY was not found in key.env"
    )


# ==========================================
# YOUTUBE API KEY
# ==========================================

youtube_api_key = os.getenv(
    "YOUTUBE_API_KEY"
)

if not youtube_api_key:

    raise ValueError(
        "YOUTUBE_API_KEY was not found in key.env"
    )


# ==========================================
# FIREBASE ADMIN SDK
# ==========================================

FIREBASE_SERVICE_ACCOUNT = os.path.join(
    BASE_DIR,
    "firebase-service-account.json"
)


if not os.path.exists(
    FIREBASE_SERVICE_ACCOUNT
):

    raise FileNotFoundError(
        "firebase-service-account.json "
        "was not found in the backend folder."
    )


if not firebase_admin._apps:

    cred = credentials.Certificate(
        FIREBASE_SERVICE_ACCOUNT
    )

    firebase_admin.initialize_app(
        cred
    )


print(
    "Firebase Admin SDK initialized successfully."
)


# ==========================================
# DATABASE
# ==========================================

DATABASE = os.path.join(
    BASE_DIR,
    "users.db"
)


def get_db_connection():

    connection = sqlite3.connect(
        DATABASE
    )

    connection.row_factory = sqlite3.Row

    return connection


def initialize_database():

    connection = get_db_connection()

    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL
        )
    """)

    connection.commit()

    connection.close()


# ==========================================
# FLASK APP
# ==========================================

app = Flask(__name__)

app.secret_key = (
    "smart-ai-comment-manager-secret-key"
)


# ==========================================
# CORS
# ==========================================

CORS(
    app,
    supports_credentials=True
)


# ==========================================
# CREATE DATABASE AUTOMATICALLY
# ==========================================

initialize_database()


# ==========================================
# OPENAI CLIENT
# ==========================================

client = OpenAI(
    api_key=api_key
)


# ==========================================
# BATCH SIZE
# ==========================================

BATCH_SIZE = 20


# ==========================================
# VERIFY FIREBASE USER
# ==========================================

def get_firebase_user():

    authorization = request.headers.get(
        "Authorization",
        ""
    )

    if not authorization.startswith(
        "Bearer "
    ):

        print(
            "No Firebase Authorization token received."
        )

        return None

    token = authorization.split(
        "Bearer ",
        1
    )[1].strip()

    if not token:

        print(
            "Firebase token is empty."
        )

        return None

    try:

        decoded_token = auth.verify_id_token(
            token
        )

        return decoded_token

    except Exception as error:

        print(
            "Firebase token verification failed:",
            error
        )

        return None


# ==========================================
# EXTRACT YOUTUBE VIDEO ID
# ==========================================

def extract_video_id(url):

    try:

        url = url.strip()

        parsed_url = urlparse(
            url
        )

        hostname = (
            parsed_url.hostname or ""
        ).lower()


        # ----------------------------------
        # youtu.be/VIDEO_ID
        # ----------------------------------

        if hostname in [
            "youtu.be",
            "www.youtu.be"
        ]:

            video_id = (
                parsed_url.path
                .strip("/")
                .split("/")[0]
            )

            return video_id


        # ----------------------------------
        # youtube.com/watch?v=VIDEO_ID
        # ----------------------------------

        if (
            hostname in [
                "youtube.com",
                "www.youtube.com",
                "m.youtube.com"
            ]
        ):

            query = parse_qs(
                parsed_url.query
            )

            if "v" in query:

                return query["v"][0]


            # ------------------------------
            # youtube.com/shorts/VIDEO_ID
            # ------------------------------

            path_parts = (
                parsed_url.path
                .strip("/")
                .split("/")
            )

            if (
                len(path_parts) >= 2
                and path_parts[0] == "shorts"
            ):

                return path_parts[1]


            # ------------------------------
            # youtube.com/embed/VIDEO_ID
            # ------------------------------

            if (
                len(path_parts) >= 2
                and path_parts[0] == "embed"
            ):

                return path_parts[1]


        return None


    except Exception as error:

        print(
            "VIDEO ID EXTRACTION ERROR:",
            error
        )

        return None


# ==========================================
# FETCH YOUTUBE COMMENTS
# ==========================================

def get_youtube_comments(
    video_id,
    max_results=100
):

    comments = []

    next_page_token = None


    while len(comments) < max_results:

        remaining = (
            max_results -
            len(comments)
        )

        results_per_page = min(
            remaining,
            100
        )


        api_url = (
            "https://www.googleapis.com/"
            "youtube/v3/commentThreads"
            f"?part=snippet"
            f"&videoId={video_id}"
            f"&maxResults={results_per_page}"
            f"&textFormat=plainText"
            f"&key={youtube_api_key}"
        )


        if next_page_token:

            api_url += (
                f"&pageToken={next_page_token}"
            )


        try:

            with urlopen(
                api_url
            ) as response:

                data = json.loads(
                    response.read()
                    .decode("utf-8")
                )


        except HTTPError as error:

            error_message = (
                error.read()
                .decode("utf-8")
            )

            print(
                "YOUTUBE API ERROR:",
                error_message
            )

            raise Exception(
                "Unable to fetch YouTube comments. "
                "Please check the video URL, API key, "
                "or whether comments are disabled."
            )


        except URLError as error:

            print(
                "YOUTUBE CONNECTION ERROR:",
                error
            )

            raise Exception(
                "Could not connect to YouTube API."
            )


        for item in data.get(
            "items",
            []
        ):

            snippet = item.get(
                "snippet",
                {}
            )

            top_level_comment = (
                snippet.get(
                    "topLevelComment",
                    {}
                )
            )

            comment_snippet = (
                top_level_comment.get(
                    "snippet",
                    {}
                )
            )

            comment_text = (
                comment_snippet.get(
                    "textDisplay",
                    ""
                ).strip()
            )

            if comment_text:

                comments.append(
                    comment_text
                )


        next_page_token = data.get(
            "nextPageToken"
        )


        if not next_page_token:

            break


    return comments


# ==========================================
# FETCH YOUTUBE COMMENTS API
# ==========================================

@app.route(
    "/fetch-youtube-comments",
    methods=["POST"]
)
def fetch_youtube_comments():

    # ======================================
    # VERIFY FIREBASE LOGIN
    # ======================================

    firebase_user = get_firebase_user()

    if not firebase_user:

        return jsonify({

            "success": False,

            "error":
                "Please login to fetch YouTube comments."

        }), 401


    try:

        data = request.get_json() or {}


        youtube_url = str(
            data.get(
                "youtube_url",
                ""
            )
        ).strip()


        max_results = data.get(
            "max_results",
            100
        )


        # ----------------------------------
        # VALIDATE URL
        # ----------------------------------

        if not youtube_url:

            return jsonify({

                "success": False,

                "error":
                    "YouTube video URL is required."

            }), 400


        # ----------------------------------
        # VALIDATE MAX RESULTS
        # ----------------------------------

        try:

            max_results = int(
                max_results
            )

        except:

            max_results = 100


        max_results = max(
            1,
            min(max_results, 500)
        )


        # ----------------------------------
        # EXTRACT VIDEO ID
        # ----------------------------------

        video_id = extract_video_id(
            youtube_url
        )


        if not video_id:

            return jsonify({

                "success": False,

                "error":
                    "Invalid YouTube video URL."

            }), 400


        print(
            "Fetching YouTube comments "
            f"for video ID: {video_id}"
        )


        # ----------------------------------
        # FETCH COMMENTS
        # ----------------------------------

        comments = get_youtube_comments(
            video_id,
            max_results
        )


        if not comments:

            return jsonify({

                "success": False,

                "error":
                    "No comments found. The video may "
                    "have comments disabled."

            }), 404


        return jsonify({

            "success": True,

            "video_id": video_id,

            "total_comments":
                len(comments),

            "comments":
                comments

        })


    except Exception as error:

        print(
            "FETCH YOUTUBE COMMENTS ERROR:",
            error
        )

        return jsonify({

            "success": False,

            "error":
                str(error)

        }), 500


# ==========================================
# SIGNUP API
# OLD SQLITE AUTH - OPTIONAL
# ==========================================

@app.route(
    "/signup",
    methods=["POST"]
)
def signup():

    try:

        data = request.get_json() or {}

        email = data.get(
            "email",
            ""
        ).strip().lower()

        password = data.get(
            "password",
            ""
        )

        if not email or not password:

            return jsonify({

                "success": False,

                "error":
                    "Email and password are required."

            }), 400

        if len(password) < 6:

            return jsonify({

                "success": False,

                "error":
                    "Password must contain at least 6 characters."

            }), 400

        connection = get_db_connection()

        cursor = connection.cursor()

        cursor.execute(

            "SELECT id FROM users WHERE email = ?",

            (email,)
        )

        existing_user = cursor.fetchone()

        if existing_user:

            connection.close()

            return jsonify({

                "success": False,

                "error":
                    "This email is already registered."

            }), 400

        hashed_password = generate_password_hash(
            password
        )

        cursor.execute(

            """
            INSERT INTO users (
                email,
                password
            )
            VALUES (?, ?)
            """,

            (
                email,
                hashed_password
            )
        )

        connection.commit()

        connection.close()

        return jsonify({

            "success": True,

            "message":
                "Account created successfully!"

        }), 201


    except Exception as error:

        print(
            "SIGNUP ERROR:",
            error
        )

        return jsonify({

            "success": False,

            "error":
                "Unable to create account."

        }), 500


# ==========================================
# LOGIN API
# OLD SQLITE AUTH - OPTIONAL
# ==========================================

@app.route(
    "/login",
    methods=["POST"]
)
def login():

    try:

        data = request.get_json() or {}

        email = data.get(
            "email",
            ""
        ).strip().lower()

        password = data.get(
            "password",
            ""
        )

        if not email or not password:

            return jsonify({

                "success": False,

                "error":
                    "Email and password are required."

            }), 400

        connection = get_db_connection()

        cursor = connection.cursor()

        cursor.execute(

            "SELECT * FROM users WHERE email = ?",

            (email,)
        )

        user = cursor.fetchone()

        connection.close()

        if not user or not check_password_hash(
            user["password"],
            password
        ):

            return jsonify({

                "success": False,

                "error":
                    "Incorrect email or password."

            }), 401

        session["user_email"] = email

        return jsonify({

            "success": True,

            "message":
                "Login successful!",

            "email": email

        })


    except Exception as error:

        print(
            "LOGIN ERROR:",
            error
        )

        return jsonify({

            "success": False,

            "error":
                "Unable to login."

        }), 500


# ==========================================
# CHECK CURRENT USER
# ==========================================

@app.route(
    "/me",
    methods=["GET"]
)
def current_user():

    email = session.get(
        "user_email"
    )

    if not email:

        return jsonify({

            "logged_in": False

        })

    return jsonify({

        "logged_in": True,

        "email": email

    })


# ==========================================
# ANALYZE A BATCH OF COMMENTS
# ==========================================

def analyze_batch(comments):

    comments_text = ""

    for index, comment in enumerate(
        comments,
        start=1
    ):

        comments_text += (
            f"\n{index}. {comment}\n"
        )


    prompt = f"""
You are an AI comment classification system.

Classify EVERY comment into ONLY ONE
of these categories:

1. Positive
2. Negative
3. Spam
4. General
5. Abusive
6. Question
7. Complaint
8. Emotional

For each comment, provide:

- category
- confidence (number from 0 to 100)
- reason (short explanation)

Comments to analyze:

{comments_text}

Return ONLY valid JSON.

Use EXACTLY this format:

[
    {{
        "id": 1,
        "category": "Positive",
        "confidence": 95,
        "reason": "The comment expresses appreciation."
    }}
]

IMPORTANT:

- Analyze every comment.
- Keep the same id numbers.
- Use only the 8 allowed categories.
- Return only the JSON array.
- Do not use markdown.
"""


    response = client.chat.completions.create(

        model="gpt-3.5-turbo",

        messages=[

            {
                "role": "system",

                "content": (
                    "You are a professional AI "
                    "comment classification system. "
                    "Return only valid JSON."
                )
            },

            {
                "role": "user",

                "content": prompt
            }

        ],

        temperature=0
    )


    result = (
        response
        .choices[0]
        .message
        .content
        .strip()
    )


    result = result.replace(
        "```json",
        ""
    )

    result = result.replace(
        "```",
        ""
    )

    result = result.strip()


    return json.loads(
        result
    )


# ==========================================
# ANALYZE COMMENTS API
# ==========================================

@app.route(
    "/analyze",
    methods=["POST"]
)
def analyze():

    firebase_user = get_firebase_user()

    if not firebase_user:

        return jsonify({

            "success": False,

            "error":
                "Please login to analyze comments."

        }), 401


    user_email = firebase_user.get(
        "email",
        "Unknown User"
    )


    print(
        "Authenticated Firebase user:",
        user_email
    )


    try:

        data = request.get_json() or {}

        comments = data.get(
            "comments",
            []
        )

        if not comments:

            return jsonify({

                "success": False,

                "error":
                    "No comments provided."

            }), 400


        results = []


        # ======================================
        # PROCESS COMMENTS IN BATCHES
        # ======================================

        for start in range(

            0,
            len(comments),
            BATCH_SIZE
        ):

            batch = comments[
                start:start + BATCH_SIZE
            ]


            print(

                f"Analyzing comments "
                f"{start + 1} to "
                f"{start + len(batch)}..."

            )


            batch_results = analyze_batch(
                batch
            )


            for item in batch_results:

                local_id = item.get(
                    "id",
                    1
                )


                comment_index = (

                    start +
                    local_id -
                    1

                )


                if (

                    0 <= comment_index
                    < len(comments)

                ):

                    results.append({

                        "id":
                            comment_index + 1,

                        "comment":
                            comments[
                                comment_index
                            ],

                        "category":
                            item.get(
                                "category",
                                "General"
                            ),

                        "confidence":
                            item.get(
                                "confidence",
                                0
                            ),

                        "reason":
                            item.get(
                                "reason",
                                "No explanation available."
                            )

                    })


        results.sort(

            key=lambda x: x["id"]

        )


        return jsonify({

            "success": True,

            "user":
                user_email,

            "total_comments":
                len(comments),

            "results":
                results

        })


    except Exception as error:

        print(
            "ANALYZE ERROR:",
            error
        )

        return jsonify({

            "success": False,

            "error":
                str(error)

        }), 500


# ==========================================
# GENERATE AI REPLY API
# ==========================================

@app.route(
    "/generate-reply",
    methods=["POST"]
)
def generate_reply():

    firebase_user = get_firebase_user()

    if not firebase_user:

        return jsonify({

            "success": False,

            "error":
                "Please login to generate AI replies."

        }), 401


    try:

        data = request.get_json() or {}

        comment = str(

            data.get(
                "comment",
                ""
            )

        ).strip()


        category = str(

            data.get(
                "category",
                "General"
            )

        ).strip()


        if not comment:

            return jsonify({

                "success": False,

                "error":
                    "Comment is required."

            }), 400


        prompt = f"""
Write one short, polite and context-aware reply
to this user comment.

Category: {category}

Comment: {comment}

Do not use markdown.

Return only the reply text.
"""


        response = client.chat.completions.create(

            model="gpt-3.5-turbo",

            messages=[

                {

                    "role": "system",

                    "content": (
                        "You write concise, "
                        "professional community-manager replies."
                    )

                },

                {

                    "role": "user",

                    "content": prompt

                }

            ],

            temperature=0.5
        )


        reply = (

            response
            .choices[0]
            .message
            .content
            .strip()

        )


        return jsonify({

            "success": True,

            "reply": reply

        })


    except Exception as error:

        print(
            "REPLY ERROR:",
            error
        )

        return jsonify({

            "success": False,

            "error":
                str(error)

        }), 500


# ==========================================
# LOGOUT USER
# ==========================================

@app.route(
    "/logout",
    methods=["POST"]
)
def logout():

    session.clear()

    return jsonify({

        "success": True,

        "message":
            "Logged out successfully"

    })


# ==========================================
# START SERVER
# ==========================================

if __name__ == "__main__":

    print(
        "============================================"
    )

    print(
        "SMART AI COMMENT MANAGER BACKEND"
    )

    print(
        "Firebase authentication enabled"
    )

    print(
        "YouTube comment fetching enabled"
    )

    print(
        "Protected analyze API enabled"
    )

    print(
        "Protected AI reply API enabled"
    )

    print(
        "Batch processing enabled"
    )

    print(
        "Batch size:",
        BATCH_SIZE
    )

    print(
        "Server running on:"
    )

    print(
        "http://127.0.0.1:5000"
    )

    print(
        "============================================"
    )


    app.run(

        host="127.0.0.1",

        port=5000,

        debug=True

    )