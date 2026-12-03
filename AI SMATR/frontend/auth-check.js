// ==========================================
// FIREBASE IMPORTS
// ==========================================

import { initializeApp } from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getAuth,
    onAuthStateChanged,
    signOut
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
// CHECK USER LOGIN
// ==========================================

onAuthStateChanged(auth, (user) => {

    // USER NOT LOGGED IN
    if (!user) {

        window.location.href = "login.html";

        return;

    }


    // GET USER EMAIL
    const email = user.email || "User";


    // DISPLAY USER EMAIL
    const emailElement =
        document.getElementById(
            "sidebarUserEmail"
        );

    if (emailElement) {

        emailElement.textContent = email;

    }


    // DISPLAY USER INITIAL
    const initialElement =
        document.getElementById(
            "userInitial"
        );

    if (initialElement) {

        initialElement.textContent =
            email.charAt(0).toUpperCase();

    }


    // LOGOUT BUTTON
    const logoutButton =
        document.getElementById(
            "logoutButton"
        );

    if (logoutButton) {

        logoutButton.addEventListener(
            "click",
            async () => {

                logoutButton.disabled = true;

                logoutButton.textContent =
                    "Logging out...";


                try {

                    await signOut(auth);


                    window.location.href =
                        "login.html";

                }

                catch (error) {

                    console.error(
                        "Logout error:",
                        error
                    );


                    logoutButton.disabled = false;

                    logoutButton.textContent =
                        "🚪 Logout";


                    alert(
                        "Unable to logout."
                    );

                }

            }
        );

    }

});