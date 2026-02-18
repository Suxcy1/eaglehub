
const database = firebase.database();
const auth = firebase.auth();

let userId;
const propertyId = new URLSearchParams(window.location.search).get('products');
const sellerId = new URLSearchParams(window.location.search).get('userId');
const modal = document.getElementById('ratingModal');
// const closemodel = document.getElementById('close-btn');
let timer;
let currentSearchTerm = '';
let setTimer;
let hide = false;

function generateChatId() {
    return 'NGN' + Math.floor(1000 + Math.random() * 9000);
}

// User Authentication
function initializeUser() {
    firebase.auth().onAuthStateChanged(user => {
        const tempUserId = localStorage.getItem('tempUserId')
        const miniseconds = 2 * 24 * 60 * 60 * 1000;
        const future = Date.now() + miniseconds;

        // const rateRef = database.ref(`Properties/${sellerId}/${propertyId}/subscription/siteAds`);
        // // const rateRef = database.ref(`rates/${userId}`).push();
        // rateRef.set({
        //     types: "webSite",
        //     sellerId: sellerId,
        //     propertyId: propertyId,
        //     timestamp: Date.now(),
        //     expire: future
        // });
        if (user || tempUserId) {


            if (tempUserId) {
                userId = tempUserId
            } else {
                userId = user.uid;
            }
            trackClick();
        } else {

            const tempUserId = generateChatId();
            localStorage.setItem('tempUserId', tempUserId);
            userId = tempUserId
            trackClick();
        }
    });
}

firebase.auth().onAuthStateChanged(user => {
    if (user) {
        const oldId = localStorage.getItem('tempUserId');
        if (oldId) {
            migrateUserData(oldId, user.uid);
            userId = user.uid;
            localStorage.removeItem('tempUserId');
        }
    }
});

// Image Loading Functions
function loadMainImages(images) {
    const slider = document.getElementById('mainSlider');
    slider.innerHTML = images.map(img => `
        <img src="${img}" alt="Property image" class="slider-image">
    `).join('');
}

function loadDecImages(images) {
    const gallery = document.getElementById('decImages');
    gallery.innerHTML = images.map(img => `
        <img src="${img}" alt="Property detail" class="gallery-image">
    `).join('');
}

// Click Tracking
function trackClick() {
    const push = database.ref(`Properties/${propertyId}/clicks/${userId}`).push().key;
    const clickRef = database.ref(`Properties/${sellerId}/${propertyId}/conversion/clicks/${push}`);
    clickRef.set(true);
}

// Rating System
function showRatingModal() {

    modal.style.display = 'flex';

    const stars = Array(5).fill().map((_, i) => `
        <i class="star fas fa-star" data-rating="${i + 1}"></i>
    `).join('');

    document.querySelector('.stars-container').innerHTML = stars;

    document.querySelectorAll('.star').forEach(star => {
        star.addEventListener('click', handleRating);
    });
}

function handleRating(e) {
    const rating = e.target.dataset.rating;
    const conversion = {
        rating: rating,
        propertyId: propertyId,
        timestamp: Date.now()
    }
    const rateRef = database.ref(`Properties/${sellerId}/${propertyId}/conversion/rates`).push();
    // const rateRef = database.ref(`rates/${userId}`).push();
    rateRef.set({
        rating: rating,
        propertyId: propertyId,
        timestamp: Date.now()
    });
    hideRatingModal();
}

// closemodel.addEventListener('click', () => hideRatingModal(hide));

// Close the modal when the user clicks outside the modal content
window.onclick = function (event) {
    if (event.target == modal) {


        modal.style.display = "none";
        setTimer = 15000


        setupRatingTimer(setTimer)
        setTimer = 0
        // clearInterval(timer)
    }
};

function hideRatingModal() {
    modal.style.display = "none";

    if (setTimer === "15000") {
        modal.style.display = "none";
        clearInterval(timer);
    }

    // clearInterval(timer);
}


// Select all buttons using data attributes (more robust)
const buttons = {
    book: document.querySelector('[data-action="book"]'),
    chat: document.querySelector('[data-action="chat"]'),
    profile: document.querySelector('[data-action="profile"]'),
    closemodel: document.querySelector('[data-action="close"]')
};

// Generic click handler with action detection
function handleButtonClick(event) {
    event.preventDefault();
    const action = event.currentTarget.dataset.action;

    switch (action) {
        case 'book':
            // console.log('Initiating booking process...');
            // console.log("sellerId " + sellerId);
            // console.log('properity ' + propertyId);
            window.location.href = `chats.html?propertyId=${encodeURIComponent(propertyId)}&sellerId=${encodeURIComponent(sellerId)}`;

            // booking logic
            break;
        case 'chat':
            console.log('Opening chat window...');
            // chat logic
            if (auth.currentUser) {
                if (users && !users.emailVerified) {
                    // User is signed in but not verified
                    window.location.href = "verification.html";
                } else if (users && users.emailVerified) {
                    // User is verified, redirect to index.html
                    // window.location.href = "index.html";
                    try {
                        modal.style.display = 'block';
                        console.log(productData.seller_uid);
                        document.getElementById('addingTocart').textContent = "Add To Cart"
                        selectedType = "Add To Cart"

                        displayProductDetails(0)
                        loadProductGrid();
                    } catch (error) {
                        alert('Error adding to cart:', error);
                    }
                } else {
                    // No user is signed in
                    // window.location.href = "register.html"; // Redirect to registration if not signed in
                    document.getElementById('loginPrompt').style.display = 'block';
                }


            } else {
                document.getElementById('loginPrompt').style.display = 'block';
            }
            break;
        case 'profile':
            console.log('Loading seller profile...');
            // profile logic
            break;
        case 'close':
            console.log('close seller profile...');
            // profile logic
            hideRatingModal(false)
            break;
        default:
            console.warn('Unknown button action:', action);
    }
}

// Add event listeners using event delegation
document.addEventListener('DOMContentLoaded', () => {
    Object.values(buttons).forEach(btn => {
        btn.addEventListener('click', handleButtonClick);
        // Add hover effect
        btn.addEventListener('mouseenter', () => btn.classList.add('hover'));
        btn.addEventListener('mouseleave', () => btn.classList.remove('hover'));
    });
});

// Similar Listings
async function loadSimilarItems(searchTerm) {


    // Fetch all subscription entries
    const subscriptionSnapshot = await database.ref('Subscription').once('value');
    const subscriptions = subscriptionSnapshot.val() || {};


    // Extract unique user IDs using Set to avoid duplicates
    const userIds = new Set(
        Object.values(subscriptions)
            .filter(sub => sub.users)
            .map(sub => sub.users)
    );




    // -OO8Q0XACAGKsZ7SPgh5
    // Fetch products for each subscribed user
    const productPromises = Array.from(userIds).map(async userId => {
        const userProductsRef = database.ref(`Properties/${userId}`);
        const productsSnapshot = await userProductsRef.once('value');
        return { userId, products: productsSnapshot.val() };
    });

    const userProducts = await Promise.all(productPromises);

    const listings = Object.values(userProducts || {});
    const container = document.getElementById('similarItems');

    // -OO8Q0XACAGKsZ7SPgh5
    let finalProduct;
    for (let id in listings) {
        const product = listings[id];
        finalProduct = Object.values(product.products);
    }

    container.innerHTML = finalProduct.map(listing =>


        `
            <div class="listing-card">
                <img src="${listing.media.mainImageUrl[0]}" alt="${listing.details.title}">
                <div class="listing-info">
                    <h3>${listing.details.title}</h3>
                    <div class="price">₦${listing.details.price.toLocaleString()}/mo</div>
                </div>
            </div>
        `).join('');

}

// Data Migration
function migrateUserData(oldId, newId) {
    const updates = {};

    // Migrate clicks
    database.ref(`Properties/${propertyId}/clicks/${oldId}`).once('value')
        .then(snap => {
            if (snap.exists()) {
                updates[`Properties/${propertyId}/clicks/${newId}`] = true;
                updates[`Properties/${propertyId}/clicks/${oldId}`] = null;
            }
        });

    // Migrate ratings
    database.ref(`rates/${oldId}`).once('value').then(snap => {
        if (snap.exists()) {
            updates[`rates/${newId}`] = snap.val();
            updates[`rates/${oldId}`] = null;
        }
        database.ref().update(updates);
    });
}

function formatDate(timestamp) {
    const date = new Date(timestamp);

    // Configure options for UTC formatting (or remove `timeZone` for local time)
    const options = {
        timeZone: 'UTC', // Use 'UTC' for Firebase's stored time
        weekday: 'short', // Short day name (e.g., "Tue")
        month: '2-digit', // Two-digit month (e.g., "06")
        day: '2-digit',   // Two-digit day (e.g., "02")
        year: 'numeric',  // Full year (e.g., "2025")
        hour: '2-digit',  // Two-digit hour (e.g., "12")
        minute: '2-digit',// Two-digit minute (e.g., "00")
        second: '2-digit',// Two-digit second (e.g., "00")
        hour12: false     // Use 24-hour format (no AM/PM)
    };

    // Split into parts
    const day = date.toLocaleDateString('en-US', {
        weekday: 'short',
        timeZone: options.timeZone
    });

    const datePart = date.toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric',
        timeZone: options.timeZone
    });

    const timePart = date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: options.hour12,
        timeZone: options.timeZone
    });

    return `${day}, ${datePart}, ${timePart}`;
}

// Initialize Page
document.addEventListener('DOMContentLoaded', async () => {
    initializeUser();

    // Helper function to update the star count
    function updateStarCount(starCount, starRating) {
        // Find the matching star in the starCount array and update its count
        const rate = Number(starRating);
        // console.log(starCount);

        const starIndex = starCount.findIndex(starObj => starObj.star === rate);
        if (starIndex !== -1) {
            starCount[starIndex].count += 1;
        }


    }

    const propertyRef = database.ref(`Properties/${sellerId}/${propertyId}`);
    propertyRef.once('value').then(snapshot => {
        const data = snapshot.val();

        // Display address
        const address = `${data.location.street}, ${data.location.city}, 
                    ${data.location.state}, ${data.location.country}`;

        // Display address
        const category = `${data.classification.mainCategory}, ${data.classification.subCategory}, 
        ${data.classification.CategoryType}`;

        // console.log(data);

        const getCreatedDtate = data.meta.createdAt;
        const createDates = formatDate(getCreatedDtate)

        const getLastUpDate = data.meta.updatedAt;
        const LastUpDate = formatDate(getLastUpDate)


        console.log(data);


        let starCount = [
            { star: 5, count: 0 },
            { star: 4, count: 0 },
            { star: 3, count: 0 },
            { star: 2, count: 0 },
            { star: 1, count: 0 }
        ];

        // Safely get conversion data
        const conversion = data.conversion || {};

        // Calculate clicks count
        const clicksCount = conversion.clicks
            ? Object.keys(conversion.clicks).length
            : 0;

        // console.log(conversion);

        let total_rating = 0;
        let rating_base_on_star = 0;
        let averageRating = '0.0';

        // Process ratings if they exist
        if (conversion.rates) {
            Object.values(conversion.rates).forEach(rateObj => {
                const ratingValue = Number(rateObj.rating);
                if (!isNaN(ratingValue) && ratingValue >= 1 && ratingValue <= 5) {
                    updateStarCount(starCount, ratingValue);
                }
            });

            // Calculate totals after processing all ratings
            starCount.forEach(rating => {
                total_rating += rating.count;
                rating_base_on_star += rating.count * rating.star;
            });

            averageRating = total_rating > 0
                ? (rating_base_on_star / total_rating).toFixed(1)
                : '0.0';
        }

        console.log(clicksCount);
        console.log(averageRating);
        console.log();





        // Update UI
        // document.getElementById('propertyTitle').textContent = data.details.title;
        document.getElementById('propertyDescription').textContent = data.details.description;


        // Set title
        document.getElementById('propertyTitle').textContent = data.details.title;

        // Set price
        document.getElementById('propertyPrice').textContent = `Price: ₦${data.details.price.toLocaleString()}`;
        document.getElementById('propertyRating').textContent = `${averageRating + " Rated, " + "   👁️" + clicksCount + " Clicks"}`;

        // Set address
        document.querySelector('.address-text').textContent = address;

        // Set category
        document.getElementById('propertyCategory').textContent = category;


        // Set title
        document.getElementById('created').textContent = "Created Date: " + createDates;

        // Set title
        document.getElementById('LastUpdate').textContent = "Last Updated: " + LastUpDate;

        // Set title
        document.getElementById('seller').textContent = "By " + data.meta.userId;


        // Load Images
        loadMainImages(data.media.mainImageUrl);
        loadDecImages(data.media.decImage);

        // Set search term
        currentSearchTerm = data.classification.subCategory;
        loadSimilarItems(currentSearchTerm);
    });

    // Show rating modal after 30s
    // setTimeout(showRatingModal, 150000);
    setTimer = 30000

    setupRatingTimer(setTimer);

});

// Handle user login
firebase.auth().onAuthStateChanged(user => {
    if (user) {
        const oldId = localStorage.getItem('tempUserId');
        if (oldId) {
            migrateUserData(oldId, user.uid);
            userId = user.uid;
            localStorage.removeItem('tempUserId');
        }
    }
});


function setupRatingTimer(time) {


    const pageLoadTime = Date.now();

    function checkTime() {
        if (Date.now() - pageLoadTime > time) {
            showRatingModal();
            clearInterval(timer);
        }
    }

    timer = setInterval(checkTime, 1000);
}


// Event listener for the login button in the login prompt
document.getElementById('loginButton').addEventListener('click', () => {
    window.location.href = 'login.html'; // Replace with your actual login URL
});