// ==========================================
// FIREBASE AUTHENTICATION
// ==========================================

import { initializeApp } from
    "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getAuth,
    onAuthStateChanged
} from
    "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
    firebaseConfig
} from "./firebase-config.js";


// ==========================================
// INITIALIZE FIREBASE
// ==========================================

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);


// ==========================================
// CURRENT USER
// ==========================================

let currentUser = null;
let authReady = false;


// ==========================================
// WAIT FOR FIREBASE AUTH
// ==========================================

onAuthStateChanged(auth, (user) => {

    authReady = true;

    if (!user) {

        console.log("User is not logged in.");

        window.location.href = "login.html";

        return;
    }

    currentUser = user;

    console.log(
        "Firebase user logged in:",
        user.email
    );
});


// ==========================================
// SHORTCUT FUNCTIONS
// ==========================================

const $ = s => document.querySelector(s);

const KEY = "smart_ai_history";

let current = [];


// ==========================================
// TOAST MESSAGE
// ==========================================

const toast = t => {

    const e = $("#toast");

    if (!e) return;

    e.textContent = t;

    e.classList.add("show");

    setTimeout(() => {

        e.classList.remove("show");

    }, 2500);
};


// ==========================================
// STATUS MESSAGE
// ==========================================

const msg = (t, ok = false) => {

    const e = $("#statusMessage");

    if (!e) return;

    e.textContent = t;

    e.className =
        "status " + (ok ? "ok" : "");
};


// ==========================================
// ESCAPE HTML
// ==========================================

const esc = t => {

    const d =
        document.createElement("div");

    d.textContent = t ?? "";

    return d.innerHTML;
};


// ==========================================
// FETCH YOUTUBE COMMENTS
// ==========================================

const fetchCommentsButton =
    $("#fetchCommentsButton");

const youtubeUrl =
    $("#youtubeUrl");

const youtubeStatus =
    $("#youtubeStatus");


if (fetchCommentsButton) {

    fetchCommentsButton.onclick =
        async () => {

            // ----------------------------------
            // CHECK FIREBASE AUTHENTICATION
            // ----------------------------------

            if (!authReady) {

                youtubeStatus.textContent =
                    "Checking login status. Please wait...";

                return;
            }


            if (!currentUser) {

                youtubeStatus.textContent =
                    "Please login first.";

                window.location.href =
                    "login.html";

                return;
            }


            // ----------------------------------
            // GET YOUTUBE URL
            // ----------------------------------

            const videoUrl =
                youtubeUrl.value.trim();


            if (!videoUrl) {

                youtubeStatus.textContent =
                    "Please paste a YouTube video URL.";

                youtubeStatus.style.color =
                    "red";

                return;
            }


            // ----------------------------------
            // BUTTON LOADING STATE
            // ----------------------------------

            fetchCommentsButton.disabled =
                true;

            fetchCommentsButton.textContent =
                "Fetching comments...";


            youtubeStatus.textContent =
                "Getting real comments from YouTube...";

            youtubeStatus.style.color =
                "#666";


            try {

                // ----------------------------------
                // GET FIREBASE TOKEN
                // ----------------------------------

                const token =
                    await currentUser.getIdToken();


                // ----------------------------------
                // SEND YOUTUBE URL TO BACKEND
                // ----------------------------------

                const response =
                    await fetch(
                        "http://127.0.0.1:5000/fetch-youtube-comments",
                        {
                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json",

                                "Authorization":
                                    `Bearer ${token}`
                            },

                            body: JSON.stringify({
                                youtube_url:
                                    videoUrl
                            })
                        }
                    );


                const data =
                    await response.json();


                // ----------------------------------
                // CHECK FOR ERRORS
                // ----------------------------------

                if (!response.ok) {

                    throw new Error(
                        data.error ||
                        "Unable to fetch YouTube comments."
                    );
                }


                // ----------------------------------
                // GET COMMENTS
                // ----------------------------------

                const comments =
                    data.comments || [];


                if (!comments.length) {

                    youtubeStatus.textContent =
                        "No comments found for this video.";

                    youtubeStatus.style.color =
                        "red";

                    return;
                }


                // ----------------------------------
                // PUT COMMENTS INTO TEXTAREA
                // ----------------------------------

                $("#commentsInput").value =
                    comments.join("\n");


                // ----------------------------------
                // SUCCESS MESSAGE
                // ----------------------------------

                youtubeStatus.textContent =
                    `${comments.length} comments fetched successfully!`;

                youtubeStatus.style.color =
                    "green";


                msg(
                    `${comments.length} YouTube comments loaded. Click Analyze Comments.`,
                    true
                );


                toast(
                    `${comments.length} YouTube comments loaded`
                );

            }

            catch (error) {

                console.error(
                    "YouTube fetch error:",
                    error
                );


                youtubeStatus.textContent =
                    error.message ||
                    "Unable to fetch comments.";

                youtubeStatus.style.color =
                    "red";

            }

            finally {

                fetchCommentsButton.disabled =
                    false;

                fetchCommentsButton.textContent =
                    "▶ Fetch Comments";
            }
        };
}


// ==========================================
// FILE INPUT
// ==========================================

$("#fileInput").addEventListener(
    "change",
    e => {

        const f = e.target.files[0];

        if (f) {

            $("#fileName").textContent =
                f.name;

            readFile(f);
        }
    }
);


// ==========================================
// DRAG AND DROP
// ==========================================

$("#dropZone").addEventListener(
    "dragover",
    e => {

        e.preventDefault();
    }
);


$("#dropZone").addEventListener(
    "drop",
    e => {

        e.preventDefault();

        const f =
            e.dataTransfer.files[0];

        if (f) {

            $("#fileName").textContent =
                f.name;

            readFile(f);
        }
    }
);


// ==========================================
// READ FILE
// ==========================================

function readFile(f) {

    const r =
        new FileReader();

    r.onload = e => {

        $("#commentsInput").value =
            e.target.result;
    };

    r.readAsText(f);
}


// ==========================================
// VOICE INPUT
// ==========================================

$("#voiceButton").onclick = () => {

    const R =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;


    if (!R) {

        msg(
            "Voice input is not supported in this browser."
        );

        return;
    }


    const r = new R();

    r.lang = "en-US";


    $("#voiceButton").textContent =
        "Listening...";


    r.start();


    r.onresult = e => {

        $("#commentsInput").value +=
            (
                $("#commentsInput").value
                    ? "\n"
                    : ""
            ) +
            e.results[0][0].transcript;


        msg(
            "Voice comment added.",
            true
        );
    };


    r.onend = () => {

        $("#voiceButton").textContent =
            "🎙 Speak";
    };
};


// ==========================================
// ANALYZE COMMENTS
// ==========================================

$("#analyzeButton").onclick =
    async () => {

        // ----------------------------------
        // CHECK AUTHENTICATION
        // ----------------------------------

        if (!authReady) {

            msg(
                "Checking login status. Please wait..."
            );

            return;
        }


        if (!currentUser) {

            msg(
                "Please login to analyze comments."
            );

            window.location.href =
                "login.html";

            return;
        }


        // ----------------------------------
        // GET COMMENTS
        // ----------------------------------

        const comments =
            $("#commentsInput")
                .value
                .split("\n")
                .map(x => x.trim())
                .filter(Boolean);


        if (!comments.length) {

            msg(
                "Paste, speak, upload, or fetch at least one comment."
            );

            return;
        }


        msg("");

        $("#loading")
            .classList
            .remove("hidden");


        $("#analyzeButton").disabled =
            true;


        $("#analyzeButton").textContent =
            "Analyzing...";


        try {

            // ----------------------------------
            // GET FIREBASE TOKEN
            // ----------------------------------

            const token =
                await currentUser.getIdToken();


            // ----------------------------------
            // SEND TO BACKEND
            // ----------------------------------

            const r =
                await fetch(
                    "http://127.0.0.1:5000/analyze",
                    {
                        method: "POST",

                        headers: {

                            "Content-Type":
                                "application/json",

                            "Authorization":
                                `Bearer ${token}`
                        },

                        body: JSON.stringify({
                            comments: comments
                        })
                    }
                );


            const d =
                await r.json();


            if (!r.ok) {

                throw new Error(
                    d.error ||
                    "Analysis failed."
                );
            }


            current =
                d.results || [];


            // ----------------------------------
            // DISPLAY RESULTS
            // ----------------------------------

            display(current);


            // ----------------------------------
            // SAVE HISTORY
            // ----------------------------------

            save(current);


            msg(
                `${current.length} comments analyzed successfully.`,
                true
            );


            toast(
                "Analysis complete"
            );


            $("#commentsInput").value =
                "";


            $("#fileName").textContent =
                "or choose a file";


        }

        catch (e) {

            console.error(e);

            msg(
                e.message ||
                "Could not analyze comments. Check that the backend is running."
            );

        }

        finally {

            $("#loading")
                .classList
                .add("hidden");


            $("#analyzeButton").disabled =
                false;


            $("#analyzeButton").textContent =
                "✦ Analyze comments";
        }
    };


// ==========================================
// DISPLAY RESULTS
// ==========================================

function display(results) {

    const counts = {};


    results.forEach(x => {

        counts[x.category] =
            (counts[x.category] || 0) + 1;
    });


    // ----------------------------------
    // SUMMARY CARDS
    // ----------------------------------

    $("#summaryCards").innerHTML =

        Object.entries(counts)

            .map(
                ([k, v]) => `

                <div class="summary">

                    <b>
                        ${v}
                    </b>

                    <span>
                        ${esc(k)}
                    </span>

                </div>
                `
            )

            .join("");


    // ----------------------------------
    // RESULT CARDS
    // ----------------------------------

    $("#resultsContainer").innerHTML =

        results

            .map(
                r => `

                <article
                    class="result-card"
                    data-result-id="${r.id}"
                >

                    <div class="result-top">

                        <div class="comment">

                            ${esc(r.comment)}

                        </div>


                        <span class="pill">

                            ${esc(r.category)}
                            ·
                            ${r.confidence}%

                        </span>

                    </div>


                    <div class="details">

                        <span>
                            COMMENT ${r.id}
                        </span>


                        <span>
                            AI confidence:
                            ${r.confidence}%
                        </span>

                    </div>


                    <p class="reason">

                        ${esc(r.reason)}

                    </p>

                    ${
                        r.category.toLowerCase() === "question"
                        ? `
                            <div
                                class="ai-reply"
                                id="reply-${r.id}"
                            >

                                <b>
                                    🤖 AI Reply
                                </b>

                                <p>
                                    Generating reply...
                                </p>

                            </div>
                          `
                        : ""
                    }

                </article>
                `
            )

            .join("");


    // ----------------------------------
    // AUTOMATICALLY REPLY TO QUESTIONS
    // ----------------------------------

    const questions =
        results.filter(
            r =>
                String(r.category)
                    .toLowerCase() ===
                "question"
        );


    questions.forEach(
        question => {

            generateAutomaticReply(
                question
            );

        }
    );


    // ----------------------------------
    // SHOW RESULTS
    // ----------------------------------

    $("#resultsSection")
        .classList
        .remove("hidden");


    $("#resultsSection")
        .scrollIntoView({
            behavior: "smooth"
        });
}


// ==========================================
// AUTOMATIC AI REPLY
// ONLY FOR QUESTIONS
// ==========================================

async function generateAutomaticReply(result) {

    const replyBox =
        document.getElementById(
            `reply-${result.id}`
        );


    if (!replyBox) {
        return;
    }


    try {

        // ----------------------------------
        // GET FIREBASE TOKEN
        // ----------------------------------

        const token =
            await currentUser.getIdToken();


        // ----------------------------------
        // CALL BACKEND
        // ----------------------------------

        const response =
            await fetch(
                "http://127.0.0.1:5000/generate-reply",
                {
                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json",

                        "Authorization":
                            `Bearer ${token}`
                    },

                    body: JSON.stringify({

                        comment:
                            result.comment,

                        category:
                            result.category
                    })
                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Unable to generate reply."
            );
        }


        // ----------------------------------
        // DISPLAY REPLY
        // ----------------------------------

        replyBox.innerHTML = `

            <b>
                🤖 AI Reply
            </b>

            <p>
                ${esc(data.reply)}
            </p>

            <button
                class="listen-btn"
                type="button"
            >
                🔊 Listen
            </button>

        `;


        // ----------------------------------
        // TEXT TO SPEECH
        // ----------------------------------

        const listenButton =
            replyBox.querySelector(
                ".listen-btn"
            );


        if (listenButton) {

            listenButton.onclick =
                () => speak(data.reply);

        }


    }

    catch (error) {

        console.error(
            "Automatic reply error:",
            error
        );


        replyBox.innerHTML = `

            <b>
                🤖 AI Reply
            </b>

            <p>
                Unable to generate a reply.
            </p>

        `;
    }
}


// ==========================================
// SAVE HISTORY
// ==========================================

function save(results) {

    let h = [];


    try {

        h =
            JSON.parse(

                localStorage.getItem(KEY) ||
                "[]"

            );

    }

    catch {

        h = [];
    }


    h.unshift({

        date:
            new Date()
                .toISOString(),

        total:
            results.length,

        results:
            results

    });


    localStorage.setItem(

        KEY,

        JSON.stringify(
            h.slice(0, 50)
        )
    );
}


// ==========================================
// SPEAK TEXT
// ==========================================

function speak(t) {

    speechSynthesis.cancel();

    speechSynthesis.speak(
        new SpeechSynthesisUtterance(t)
    );
}