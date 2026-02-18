// Import Firebase authentication functions
// import { getAuth, sendEmailVerification, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.x/firebase-auth.js";

// const auth = getAuth();
var userId



// Elements
const verifyButton = document.getElementById('verifyButton');
const greeting = document.getElementById('greeting');
const instruction = document.getElementById('instruction');
const sentMessage = document.getElementById('sentMessage');
const countdown = document.getElementById('countdown');
const countdownMessage = document.getElementById('countdownMessage');
const timerElement = document.getElementById('timer');

const progressDialog = document.getElementById('progress-dialog');


firebase.auth().onAuthStateChanged((async user => {
    if (user) {
        userId = user

        if (user && !user.emailVerified) {
            // User is signed in but not verified
            verifyButton.classList.remove('hidden');
        } else if (user && user.emailVerified) {
            // User is verified, redirect to index.html
            window.location.href = "index.html";
        } else {
            // No user is signed in
            window.location.href = "register.html"; // Redirect to registration if not signed in
        }

    } else {
        alert("no user login ")
    }
}));

// Verify Button Click
verifyButton.addEventListener('click', () => {
    // const user = auth.currentUser;
    if (userId) {
        // Send the verification email
        userId.sendEmailVerification()
            .then(() => {
                progressDialog.style.display = 'flex';//did
                // Show the sent message and countdown
                greeting.classList.add('hidden');
                instruction.classList.add('hidden');
                sentMessage.classList.remove('hidden');
                countdown.classList.remove('hidden');
                countdownMessage.classList.remove('hidden');
                verifyButton.disabled = true;
                startCountdown();
            })
            .catch((error) => {
                alert('Error sending email verification:', error);
                progressDialog.style.display = 'none';
            });
    }
    else {
        alert('No User login');
        progressDialog.style.display = 'none';
    }
});

// Countdown Function
function startCountdown() {
    let timeLeft = 60; // 60 seconds countdown
    progressDialog.style.display = 'none';

    const countdownInterval = setInterval(() => {
        timeLeft--;
        timerElement.textContent = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(countdownInterval);
            checkVerificationStatus();
        } else if (timeLeft <= 30) {

            setInterval(() => {
                if (userId.emailVerified) {
                    // Redirect to index.html if verified
                    window.location.href = "index.html";
                }           
            }, 2000);
            
        }
    }, 1000);
}

// Check if the user is verified
function checkVerificationStatus() {
    // const user = auth.currentUser;
    userId.reload()
        .then(() => {
            if (userId.emailVerified) {
                // Redirect to index.html if verified
                window.location.href = "index.html";
            } else {
                // // Show verify button again if not verified
                // verifyButton.classList.remove('hidden');
                // countdownMessage.textContent = "The verification period expired. Please try again.";

                // Show verify button again if not verified
                verifyButton.disabled = false; // Enable the button again
                countdownMessage.textContent = "The verification period expired. Please try again.";
                refreshMessage.classList.remove('hidden');

            }
        })
        .catch((error) => {
            console.error('Error checking verification status:', error);
        });
}

// Listen for authentication state changes
// onAuthStateChanged(auth, (user) => {
//     if (user && !user.emailVerified) {
//         // User is signed in but not verified
//         verifyButton.classList.remove('hidden');
//     } else if (user && user.emailVerified) {
//         // User is verified, redirect to index.html
//         window.location.href = "index.html";
//     } else {
//         // No user is signed in
//         window.location.href = "register.html"; // Redirect to registration if not signed in
//     }
// });
