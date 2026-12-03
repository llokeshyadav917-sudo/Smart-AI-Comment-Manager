// ==========================================
// LOAD USER PROFILE
// ==========================================

async function loadUserProfile() {

    try {

        const response = await fetch(
            "http://127.0.0.1:5000/me",
            {
                method: "GET",
                credentials: "include"
            }
        );

        const data = await response.json();


        if (!data.logged_in) {

            window.location.href = "login.html";

            return;

        }


        const userEmail =
            document.getElementById("userEmail");

        const userInitial =
            document.getElementById("userInitial");


        if (userEmail) {

            userEmail.textContent =
                data.email;

        }


        if (userInitial && data.email) {

            userInitial.textContent =
                data.email.charAt(0).toUpperCase();

        }


    } catch (error) {

        console.error(
            "Failed to load user profile:",
            error
        );

    }

}


// ==========================================
// LOGOUT
// ==========================================

async function logoutUser() {

    try {

        const response = await fetch(
            "http://127.0.0.1:5000/logout",
            {
                method: "POST",
                credentials: "include"
            }
        );


        const data =
            await response.json();


        if (data.success) {

            window.location.href =
                "login.html";

        }

    } catch (error) {

        console.error(
            "Logout failed:",
            error
        );

    }

}


// ==========================================
// LOGOUT BUTTON EVENT
// ==========================================

document
    .getElementById("logoutButton")
    ?.addEventListener(
        "click",
        logoutUser
    );


// ==========================================
// LOAD PROFILE
// ==========================================

loadUserProfile();