// ==========================================
// FIREBASE IMPORTS
// ==========================================

import { initializeApp } from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getAuth,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup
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

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
    prompt: "select_account"
});


// ==========================================
// GET HTML ELEMENTS
// ==========================================

const emailInput =
    document.getElementById("email");

const passwordInput =
    document.getElementById("password");

const loginButton =
    document.getElementById("loginButton");

const googleLoginButton =
    document.getElementById("googleLoginButton");

const message =
    document.getElementById("message");


// ==========================================
// SHOW MESSAGE
// ==========================================

function showMessage(text, success = false) {

    message.textContent = text;

    message.style.color =
        success ? "green" : "red";

}


// ==========================================
// LOGIN USER
// ==========================================

loginButton.addEventListener(
    "click",
    async () => {

        const email =
            emailInput.value.trim();

        const password =
            passwordInput.value;


        // CHECK EMPTY FIELDS
        if (!email || !password) {

            showMessage(
                "Please enter your email and password."
            );

            return;

        }


        loginButton.disabled = true;

        loginButton.textContent =
            "Logging in...";


        try {

            // LOGIN WITH FIREBASE
            const userCredential =
                await signInWithEmailAndPassword(
                    auth,
                    email,
                    password
                );


            console.log(
                "Login successful:",
                userCredential.user
            );


            showMessage(
                "Login successful!",
                true
            );


            // GO TO DASHBOARD
            setTimeout(() => {

                window.location.href =
                    "index.html";

            }, 1000);

        }

        catch (error) {

            console.error(
                "Login error:",
                error
            );


            let errorMessage =
                "Unable to login.";


            if (
                error.code ===
                "auth/invalid-credential"
            ) {

                errorMessage =
                    "Incorrect email or password.";

            }

            else if (
                error.code ===
                "auth/user-not-found"
            ) {

                errorMessage =
                    "No account found with this email.";

            }

            else if (
                error.code ===
                "auth/wrong-password"
            ) {

                errorMessage =
                    "Incorrect password.";

            }

            else if (
                error.code ===
                "auth/invalid-email"
            ) {

                errorMessage =
                    "Please enter a valid email address.";

            }


            showMessage(
                errorMessage
            );

        }

        finally {

            loginButton.disabled = false;

            loginButton.textContent =
                "Login";

        }

    }
);


// ==========================================
// GOOGLE SIGN-IN
// ==========================================

if (googleLoginButton) {

    googleLoginButton.addEventListener(
        "click",
        async () => {

            const originalButtonContent =
                googleLoginButton.innerHTML;

            googleLoginButton.disabled = true;
            loginButton.disabled = true;

            googleLoginButton.innerHTML =
                "<span>Signing in with Google...</span>";

            showMessage(
                "Connecting to Google...",
                true
            );

            try {

                // SIGN IN WITH POPUP
                const result =
                    await signInWithPopup(
                        auth,
                        googleProvider
                    );

                console.log(
                    "Google Sign-In successful:",
                    result.user
                );

                showMessage(
                    "Login successful! Redirecting...",
                    true
                );

                // GO TO DASHBOARD
                setTimeout(() => {

                    window.location.href =
                        "index.html";

                }, 1000);

            }

            catch (error) {

                console.error(
                    "Google Sign-In error:",
                    error
                );

                let errorMessage =
                    "Unable to sign in with Google.";

                if (
                    error.code ===
                    "auth/popup-closed-by-user"
                ) {

                    errorMessage =
                        "Sign-in popup was closed before completing.";

                }

                else if (
                    error.code ===
                    "auth/popup-blocked"
                ) {

                    errorMessage =
                        "Sign-in popup was blocked by browser. Please allow popups.";

                }

                else if (
                    error.code ===
                    "auth/cancelled-popup-request"
                ) {

                    errorMessage =
                        "Sign-in request was cancelled.";

                }

                else if (
                    error.code ===
                    "auth/account-exists-with-different-credential"
                ) {

                    errorMessage =
                        "An account already exists with the same email using a different sign-in method.";

                }

                else if (
                    error.code ===
                    "auth/operation-not-allowed"
                ) {

                    errorMessage =
                        "Google Sign-In is not enabled in Firebase Console.";

                }

                else if (
                    error.code ===
                    "auth/unauthorized-domain"
                ) {

                    errorMessage =
                        "This domain is not authorized for Google Sign-In in Firebase Console.";

                }

                else if (
                    error.code ===
                    "auth/network-request-failed"
                ) {

                    errorMessage =
                        "Network error. Please check your internet connection.";

                }

                else if (error.message) {

                    errorMessage = error.message;

                }

                showMessage(
                    errorMessage,
                    false
                );

            }

            finally {

                googleLoginButton.disabled = false;
                loginButton.disabled = false;
                googleLoginButton.innerHTML =
                    originalButtonContent;

            }

        }
    );

}