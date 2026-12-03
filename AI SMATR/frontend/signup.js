// ==========================================
// FIREBASE IMPORTS
// ==========================================

import { initializeApp } from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword
} from
"https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import { firebaseConfig } from "./firebase-config.js";


// ==========================================
// INITIALIZE FIREBASE
// ==========================================

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);


// ==========================================
// GET HTML ELEMENTS
// ==========================================

const emailInput =
    document.getElementById("email");

const passwordInput =
    document.getElementById("password");

const confirmPasswordInput =
    document.getElementById("confirmPassword");

const signupButton =
    document.getElementById("signupButton");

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
// CREATE FIREBASE ACCOUNT
// ==========================================

signupButton.addEventListener(
    "click",
    async () => {

        const email =
            emailInput.value.trim();

        const password =
            passwordInput.value;

        const confirmPassword =
            confirmPasswordInput.value;


        // CHECK EMPTY FIELDS

        if (
            !email ||
            !password ||
            !confirmPassword
        ) {

            showMessage(
                "Please fill in all fields."
            );

            return;
        }


        // CHECK PASSWORD LENGTH

        if (password.length < 6) {

            showMessage(
                "Password must contain at least 6 characters."
            );

            return;
        }


        // CHECK PASSWORD MATCH

        if (password !== confirmPassword) {

            showMessage(
                "Passwords do not match."
            );

            return;
        }


        signupButton.disabled = true;

        signupButton.textContent =
            "Creating account...";


        try {

            // CREATE USER IN FIREBASE

            const userCredential =
                await createUserWithEmailAndPassword(
                    auth,
                    email,
                    password
                );


            console.log(
                "Firebase user created:",
                userCredential.user
            );


            showMessage(
                "Account created successfully!",
                true
            );


            // REDIRECT TO DASHBOARD

            setTimeout(() => {

                window.location.href =
                    "index.html";

            }, 1000);


        } catch (error) {

            console.error(error);

            let errorMessage =
                "Unable to create account.";


            if (
                error.code ===
                "auth/email-already-in-use"
            ) {

                errorMessage =
                    "This email is already registered.";

            }

            else if (
                error.code ===
                "auth/invalid-email"
            ) {

                errorMessage =
                    "Please enter a valid email address.";

            }

            else if (
                error.code ===
                "auth/weak-password"
            ) {

                errorMessage =
                    "Password is too weak.";

            }


            showMessage(errorMessage);


        } finally {

            signupButton.disabled = false;

            signupButton.textContent =
                "Create Account";
        }

    }
);