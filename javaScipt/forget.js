

const emailInput = document.getElementById('email');
const resetButton = document.getElementById('resetButton');
const loadingIndicator = document.getElementById('loading');
const messageContainer = document.getElementById('message');

// Email format validation
function isValidEmail(email) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailPattern.test(email);
}

// Password reset function
function sendPasswordReset() {
    const email = emailInput.value;
    messageContainer.innerHTML = ""; // Clear previous messages

    // Check if the email format is valid
    if (!isValidEmail(email)) {
        messageContainer.innerHTML = "Please enter a valid email address you used to register.";
        return;
    }

    // Disable button and show loading indicator
    resetButton.disabled = true;
    loadingIndicator.style.display = "block";

    // Send password reset email
    firebase.auth().sendPasswordResetEmail(email)
        .then(() => {
            // Email sent successfully
            messageContainer.innerHTML = `
                <img src="https://via.placeholder.com/100/4CAF50/FFFFFF?text=✓" alt="Success">
                <p>Reset password email sent successfully! Please check your inbox.</p>
            `;
        })
        .catch((error) => {
            // Handle errors here
            console.error('Error sending reset email:', error);
            messageContainer.innerHTML = `
                <img src="https://via.placeholder.com/100/FF0000/FFFFFF?text=X" alt="Error">
                <p>Error sending reset email: ${error.message}</p>
            `;
        })
        .finally(() => {
            // Enable button and hide loading indicator
            resetButton.disabled = false;
            loadingIndicator.style.display = "none";
        });
}

// Add event listener to the button
resetButton.addEventListener('click', sendPasswordReset);
