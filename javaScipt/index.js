const database = firebase.database();
const auth = firebase.auth();


let houses = [];
let conversion;
let userId;

let newlyListedHouses;
let total_rating = 0,
    rating_base_on_star = 0;

let rating;

// Constants for better maintainability
const SUBSCRIPTION_TYPES = {
    ACTIVE: "Active",
    Review: "Review",
    Denied: "Denied",
    Cancel: "Cancel"
};

const PLAN_TYPES = ["Sliver", "Gold", "Platinum"];
Object.freeze(SUBSCRIPTION_TYPES);


// One month in milliseconds
const ONE_MONTH_MS = 30 * 24 * 60 * 60 * 1000;



//import { getDatabase, ref, get } from "firebase/database";


firebase.auth().onAuthStateChanged((async user => {
    if (user) {
        userId = user

        if (user && !user.emailVerified) {
            // User is signed in but not verified
            verifyButton.classList.remove('hidden');
        } else if (user && user.emailVerified) {
            // User is verified, redirect to index.html
            // window.location.href = "index.html";
        } else {
            // No user is signed in
            // window.location.href = "register.html"; // Redirect to registration if not signed in
        }

    } else {
        alert("no user login ")
    }
}));
/**
 * Fetches the user's past search terms from Firebase Realtime Database
 * Path: Users/{userId}/search
 */
async function getUserSearchHistory(userId) {
    if (!userId) return [];


    //const searchRef = ref(db, `Users/NGN/${userId}/search`);

    const searchRef = await database.ref(`Users/NGN/${userId.uid}/search`).once('value');
    try {
        // console.log(userId.uid);

        //const snapshot = await get(searchRef);
        const snapshot = searchRef.val();
        

        // if (!snapshot) {
        //     console.error("Snapshot is null");
        //     return;
        // }

        if (snapshot) {
            const data = snapshot.val();
            // If search node is an object, convert values/keys to an array of strings
            // Adjust this mapping depending on how your search nodes are structured
            return typeof data === 'object' ? Object.values(data) : [data];
        }
        return [];
    } catch (error) {
        console.error("Error fetching search history:", error);
        return [];
    }
}
// Function to fetch products
const fetchShowMoreProducts = () => {
    console.log("loading");

    database.ref(`Properties/`).once('value').then(snapshot => {
        const products = snapshot.val();
        // console.log(products);

        for (let id in products) {
            const product = products[id];
            houses.push(product, id)
            let recentProducts = []
            recentProducts.push(product)
            // console.log(houses);

            newlyListedHouses = filterRecentProducts(recentProducts)
            // console.log(product);

            const trackingPath = `products/bounce/${id}`;
            // trackingStages.forEach(stage => {
            //     const trackingRef = firebase.database()
            //         .ref(trackingPath)
            //         .push();
            //     trackingRef.set(stage)
            // });


            // const now = new Date();
            // const time = now - 14 * 24 * 60 * 60 * 1000;
            // console.log("two weeks age - " + time);
            // console.log("today - " + now);



            // const now = new Date(); // Current date and time
            // const twoMonthsAgo = new Date(now); // Create a copy to avoid mutating the original date
            // twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2); // Subtract 2 months

            // const nowMs = now.getTime(); // Current time in milliseconds since epoch
            // const twoMonthsAgoMs = twoMonthsAgo.getTime(); // Time two months ago in milliseconds since epoch

            // console.log('Now:', nowMs);
            // console.log('Two months ago:', twoMonthsAgoMs);




            // const times = {
            //     timestamp: time,


            // }

            const times = {
                timestamp: twoMonthsAgoMs,

            }

            // const trackingRef = firebase.database()
            //     .ref(trackingPath);
            // trackingRef.update(times)


            // const title = product.title.length > 20 ? product.title.slice(0, 20) + '...' : product.title;
            // const price = Number(product.products[0].price); // Convert price to a number


            // countStar(product.rates);
            fetchAllProduct();
        }

    });
};





async function fetchSubscribedUserProducts() {

    // Fetch all subscription entries
    const subscriptionSnapshot = await database.ref('Subscrption').once('value');
    // const subscriptionSnapshot = await database.ref('Properties').once('value');
    const subscriptions = subscriptionSnapshot.val() || {};
    // zxy6FHMSYpfvXMmcmg7LEpnH3Hf1

    // console.log(subscriptions);
    let recentProducts = []


    // Extract unique user IDs using Set to avoid duplicates
    const userIds = new Set(
        Object.values(subscriptions)
            .filter(sub => sub.userId)
            .map(sub => sub.userId)
    );

    // console.log(userIds);


    // Fetch products for each subscribed user
    const productPromises = Array.from(userIds).map(async userId => {
        const userProductsRef = database.ref(`Properties/NGN/${userId}`);
        const productsSnapshot = await userProductsRef.once('value');
        return { userId, products: productsSnapshot.val() };
    });

    // Process all user products in parallel
    const userProducts = await Promise.all(productPromises);
    // console.log(userProducts);


    // Clear previous data
    houses.length = 0;
    recentProducts.length = 0;


    // Process retrieved products
    userProducts.forEach(({ userId, products }) => {
        if (!products) return;

        Object.entries(products).forEach(([productId, product]) => {
            // Add metadata to product object
            const enhancedProduct = {
                ...product,
                id: productId,
                userId: userId
            };

            houses.push(enhancedProduct);
            recentProducts.push(enhancedProduct);
            // countStar(product.rates);
        });
    });

    // Update UI state
    // newlyListedHouses = filterRecentProducts(recentProducts);
    // console.log(newlyListedHouses);

    fetchAllProduct(); // Assuming this updates UI or state


}

// Usage
fetchSubscribedUserProducts();

// fetchShowMoreProducts();


function countStar(rates) {

    Object.keys(rates).forEach(reviewKey => {
        const review = rates[reviewKey];
        const { name, comments, rate } = review;

        // Counting the star ratings
        // console.log(rate);

        updateStarCount(starCount, rate);
    });
}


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

function filterRecentProducts(products) {
    const now = Date.now();
    // console.log(products);

    return Object.entries(products).reduce((acc, [key, product]) => {

        if (now - product.meta.createdAt < ONE_MONTH_MS) {
            acc[key] = product;
        }
        return acc;
    }, {});
}

// Helper function to calculate average rating
function getAverageRating(conversion) {
    if (!conversion?.rates) return 0;

    const rates = Object.values(conversion.rates);
    if (rates.length === 0) return 0;

    let total = 0;
    let validRatings = 0;

    rates.forEach(rate => {
        const rating = parseFloat(rate.rating);
        if (!isNaN(rating) && rating >= 1 && rating <= 5) {
            total += rating;
            validRatings++;
        }
    });

    return validRatings > 0 ? total / validRatings : 0;
}

// Main calculation function
const calculateTotalValue = (house) => {
    // Get conversion data or empty object as fallback
    const conversion = house.conversion || {};

    // Calculate average rating
    const rating = getAverageRating(conversion);

    // Calculate clicks count
    const clicks = conversion.clicks ? Object.keys(conversion.clicks).length : 0;

    // Get likes count - adjust this path according to your data structure
    const likes = house.meta?.likes || 0; // Modify this based on where likes are stored

    // console.log(rating + Math.floor(clicks / 2) + likes);


    // Calculate total value
    return rating + Math.floor(clicks / 2) + likes;
};

// Usage example:
houses.forEach(house => {
    const totalValue = calculateTotalValue(house);
    console.log(`House ${house.id} total value:`, totalValue);
});

const filterHousesByPlan = (houses, subscriptionType) =>
    houses.filter(
        (house) => house.meta.status === subscriptionType
    );

const shuffleArray = (array) => array.sort(() => Math.random() - 0.5);


/**
 * Filters and prioritizes houses based on active web campaigns and user search history relevance.
 */
function getRecommendedAndPrioritizedHouses(activeHouses, searchHistory) {
    const now = Date.now();

    // 1. First, apply your base ad subscription filter
    const basicFilteredHouses = activeHouses.filter(house => {
        // Safe optional chaining fixed here 👇

        const isWebAd = house?.subscription?.adsCampaigns?.website?.type == "website";
        const expireTime = house.subscription?.adsCampaigns?.website?.endTime || 0;
        const isNotExpired = now < expireTime;

        return isWebAd && isNotExpired;
    });

    
    // 2. If search history is empty, return all valid web ads as-is
    if (!searchHistory || searchHistory.length === 0) {
        return basicFilteredHouses;
    }

    // 3. Score, filter, and sort based on the classification nodes
    const rankedHouses = basicFilteredHouses
        .map(house => {
            let matchCount = 0;
            const classification = house.classification || {};

            // Extract the strings to compare (lowercased for case-insensitive matching)
            const catType = (classification.categoryType || "").toLowerCase();
            const subCat = (classification.subCategory || "").toLowerCase();
            const mainCat = (classification.mainCategory || "").toLowerCase();

            // Convert search history items to lowercase for accurate matching
            const historyTerms = searchHistory.map(term => String(term).toLowerCase());

            // Check how many of the 3 nodes match any items in the search history
            if (historyTerms.some(term => catType.includes(term) || term.includes(catType))) matchCount++;
            if (historyTerms.some(term => subCat.includes(term) || term.includes(subCat))) matchCount++;
            if (historyTerms.some(term => mainCat.includes(term) || term.includes(mainCat))) matchCount++;

            // Return the house decorated with its match score
            return { house, matchCount };
        })
        // Those that did not match at all (score 0) should not be displayed
        .filter(item => item.matchCount > 0)
        // Sort descending: 3 matches first, then 2 matches, then 1 match
        .sort((a, b) => b.matchCount - a.matchCount)
        // Strip away the score wrapper, returning just the clean house objects
        .map(item => item.house);

    return rankedHouses;
}
// Main function
const fetchAllProduct = async () => {

    // Filter recommended houses
    const activeHouses = filterHousesByPlan(houses, SUBSCRIPTION_TYPES.ACTIVE);
    newlyListedHouses = filterRecentProducts(activeHouses);
    
    const recentArray = Object.values(newlyListedHouses);     // convert to array

    // const recommendedGroups = activeHouses.filter(house => {
    //     const now = Date.now();
    //     console.log("hello, still working");
        

    //     // Check if ads type is webSite
    //     const isWebAd = house.subscription?.adsCampaigns?.website?.type === "webSite";
    //     // const isWebAd = house.subscription?.siteAds?.types === "webSite";
    //     console.log(house.subscription?.adsCampaigns);

    //     console.log(isWebAd);


    //     // Get expiration timestamp (default to 0 if missing)
    //     // const expireTime = house.subscription?.siteAds?.expire || 0;
    //     const expireTime = house.subscription?.adsCampaigns?.website?.endTime || 0;

    //     // Check if ad is still valid (current time before expiration)
    //     const isNotExpired = now < expireTime;

    //     // Return true only if both conditions are met
    //     return isWebAd && isNotExpired;
    // });

    // 1. Get the search history using your reusable function
    const userSearches = await getUserSearchHistory(userId);

    // 2. Filter and rank the groups
    const recommendGroup = getRecommendedAndPrioritizedHouses(activeHouses, userSearches);

    // console.log("Final prioritized recommendation list:", recommendGroup);

    // Safely get recommendGroup IDs
    const recommendGroupIds = new Set(
        (recommendGroup || []).map(house => house?.id).filter(Boolean)
    );

    // Process candidates
    const topSearchCandidates = (activeHouses || [])
        .filter(house =>
            house?.id &&
            !recommendGroupIds.has(house.id)
        )
        .map(house => ({
            ...house,
            totalValue: calculateTotalValue(house)
        }))
        .sort((a, b) => (b.totalValue || 0) - (a.totalValue || 0))
        .slice(0, 20);


    // Display groups (replace these with your actual UI rendering logic)
    ShowRecommendation(recommendGroup);
    ShowTopSearch(topSearchCandidates);
    ShowRecentListen(recentArray);
    ShowMore(activeHouses);
};

// Example function calls
// fetchAllProduct();

function ShowRecommendation(finalRecommendGroup) {
    const section = document.querySelector('.recommendations-section');
    const container = document.getElementById('recommendations');
    container.innerHTML = '';

    // console.log(finalRecommendGroup);

    if (!finalRecommendGroup || finalRecommendGroup.length === 0) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');

    finalRecommendGroup.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';

        // Validate product data
        // if (!validateProduct(product)) {
        //     console.warn('Invalid product skipped:', product);
        //     return;
        // }

        let starCount = [
            { star: 5, count: 0 },
            { star: 4, count: 0 },
            { star: 3, count: 0 },
            { star: 2, count: 0 },
            { star: 1, count: 0 }
        ];

        // Safely get conversion data
        const conversion = product.conversion || {};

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

        // console.log(averageRating);


        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.dataset.productId = product.id;

        // Accessibility label
        const ariaLabel = `Product: ${product.details.title}, Price: ₦${product.details.price.toLocaleString()}, 
                          Rating: ${averageRating} stars, ${clicksCount} views`;
        card.setAttribute('aria-label', ariaLabel);



        const html = `
            <img src="${product.media.mainImageUrl[0]}" alt="${product.details.title}" class="product-image">
            <div class="product-title">${product.details.title}</div>
            <div class="product-price">₦${product.details.price.toLocaleString()}</div>
            <div class="stats-container">
                <div class="stats-scroller">
                    <div class="rating">${averageRating} Rated / 5.0 Star</div>
                    <div class="clicks">${clicksCount} Views</div>
                </div>
            </div>
        `;

        // console.log(product.id);

        // Click handling
        card.addEventListener('click', () => handleProductNavigation(product.id, product.userId));

        // Keyboard navigation
        card.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleProductNavigation(product.id, product.userId);
        });




        // Initialize lazy loading
        initLazyLoading();
        card.innerHTML = html;
        container.appendChild(card);
    });

    // Add hover effect for desktop
    container.addEventListener('mousemove', (e) => {
        if (e.target.closest('.product-card')) {
            const card = e.target.closest('.product-card');
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--x', `${x}px`);
            card.style.setProperty('--y', `${y}px`);
        }
    });
}


function handleProductNavigation(productId, userId) {
    // Prevent multiple clicks
    // if (this.classList.contain('navigating')) return;

    // Add visual feedback
    // this.classList.add('navigating');

    // Navigate to product page
    // window.location.href = `detail.html/products/${encodeURIComponent(productId)}`;
    // window.location.href = `detailAi.html?products=${encodeURIComponent(productId)}&userId=${encodeURIComponent(userId)}`;
    window.location.href = `display.html?products=${encodeURIComponent(productId)}&userId=${encodeURIComponent(userId)}`;

    // Optional: Track analytics
    trackProductClick(productId);
}

// function validateProduct(product) {
//     const requiredFields = ['id', 'image', 'title', 'price', 'rate', 'clicks'];
//     return requiredFields.every(field => product[field] !== undefined);
// }

function initLazyLoading() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                observer.unobserve(img);
            }
        });
    });

    document.querySelectorAll('img[loading="lazy"]').forEach(img => {
        img.dataset.src = img.src;
        img.src = '';
        observer.observe(img);
    });
}

// Optional analytics tracking
function trackProductClick(productId) {
    if (typeof gtag !== 'undefined') {
        gtag('event', 'product_click', {
            'event_category': 'engagement',
            'event_label': productId
        });
    }
}




function ShowTopSearch(finalRecommendGroup) {
    const section = document.querySelector('.best-search-section');
    const container = document.getElementById('best-search');
    container.innerHTML = '';

    if (!finalRecommendGroup || finalRecommendGroup.length === 0) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');

    finalRecommendGroup.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';

        // Validate product data
        // if (!validateProduct(product)) {
        //     console.warn('Invalid product skipped:', product);
        //     return;
        // }



        let starCount = [
            { star: 5, count: 0 },
            { star: 4, count: 0 },
            { star: 3, count: 0 },
            { star: 2, count: 0 },
            { star: 1, count: 0 }
        ];

        // Safely get conversion data
        const conversion = product.conversion || {};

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


        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.dataset.productId = product.id;

        // Accessibility label
        const ariaLabel = `Product: ${product.details.title}, Price: ₦${product.details.price.toLocaleString()}, 
                          Rating: ${averageRating} stars, ${clicksCount} views`;
        card.setAttribute('aria-label', ariaLabel);



        const html = `
            <img src="${product.media.mainImageUrl[0]}" alt="${product.details.title}" class="product-image">
            <div class="product-title">${product.details.title}</div>
            <div class="product-price">₦${product.details.price.toLocaleString()}</div>
            <div class="stats-container">
                <div class="stats-scroller">
                    <div class="rating">${averageRating} Rated / 5.0 Star</div>
                    <div class="clicks">${clicksCount} Views</div>
                </div>
            </div>
        `;

        // Click handling
        card.addEventListener('click', () => handleProductNavigation(product.id, product.userId));

        // Keyboard navigation
        card.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleProductNavigation(product.id, product.userId);
        });




        // Initialize lazy loading
        initLazyLoading();
        card.innerHTML = html;
        container.appendChild(card);
    });

    // Add hover effect for desktop
    container.addEventListener('mousemove', (e) => {
        if (e.target.closest('.product-card')) {
            const card = e.target.closest('.product-card');
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--x', `${x}px`);
            card.style.setProperty('--y', `${y}px`);
        }
    });
}


function ShowRecentListen(finalRecommendGroup) {
    const section = document.querySelector('.new-list-section');
    const container = document.getElementById('new-list');
    container.innerHTML = '';

    if (!finalRecommendGroup || finalRecommendGroup.length === 0) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');



    finalRecommendGroup.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';

        // Validate product data
        // if (!validateProduct(product)) {
        //     console.warn('Invalid product skipped:', product);
        //     return;
        // }



        let starCount = [
            { star: 5, count: 0 },
            { star: 4, count: 0 },
            { star: 3, count: 0 },
            { star: 2, count: 0 },
            { star: 1, count: 0 }
        ];

        // Safely get conversion data
        const conversion = product.conversion || {};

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



        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.dataset.productId = product.id;

        // Accessibility label
        const ariaLabel = `Product: ${product.details.title}, Price: ₦${product.details.price.toLocaleString()}, 
                          Rating: ${averageRating} stars, ${clicksCount} views`;
        card.setAttribute('aria-label', ariaLabel);



        const html = `
            <img src="${product.media.mainImageUrl[0]}" alt="${product.details.title}" class="product-image">
            <div class="product-title">${product.details.title}</div>
            <div class="product-price">₦${product.details.price.toLocaleString()}</div>
            <div class="stats-container">
                <div class="stats-scroller">
                    <div class="rating">${averageRating} Rated / 5.0 Star</div>
                    <div class="clicks">${clicksCount} Views</div>
                </div>
            </div>
        `;

        // Click handling
        card.addEventListener('click', () => handleProductNavigation(product.id, product.userId));

        // Keyboard navigation
        card.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleProductNavigation(product.id, product.userId);
        });




        // Initialize lazy loading
        initLazyLoading();
        card.innerHTML = html;
        container.appendChild(card);
    });

    // Add hover effect for desktop
    container.addEventListener('mousemove', (e) => {
        if (e.target.closest('.product-card')) {
            const card = e.target.closest('.product-card');
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--x', `${x}px`);
            card.style.setProperty('--y', `${y}px`);
        }
    });
}



function ShowMore(finalRecommendGroup) {
    const section = document.querySelector('.more-section');
    const container = document.getElementById('more');
    container.innerHTML = '';

    if (!finalRecommendGroup || finalRecommendGroup.length === 0) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');



    finalRecommendGroup.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';

        // Validate product data
        // if (!validateProduct(product)) {
        //     console.warn('Invalid product skipped:', product);
        //     return;
        // }


        let starCount = [
            { star: 5, count: 0 },
            { star: 4, count: 0 },
            { star: 3, count: 0 },
            { star: 2, count: 0 },
            { star: 1, count: 0 }
        ];

        // Safely get conversion data
        const conversion = product.conversion || {};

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

        card.tabIndex = 0;
        card.setAttribute('role', 'button');
        card.dataset.productId = product.id;

        // Accessibility label
        const ariaLabel = `Product: ${product.details.title}, Price: ₦${product.details.price.toLocaleString()}, 
                          Rating: ${averageRating} stars, ${clicksCount} views`;
        card.setAttribute('aria-label', ariaLabel);



        const html = `
            <img src="${product.media.mainImageUrl[0]}" alt="${product.details.title}" class="product-image">
            <div class="product-title">${product.details.title}</div>
            <div class="product-price">₦${product.details.price.toLocaleString()}</div>
            <div class="stats-container">
                <div class="stats-scroller">
                    <div class="rating">${averageRating} Rated / 5.0 Star</div>
                    <div class="clicks">${clicksCount} Views </div>
                </div>
            </div>
        `;

        // Click handling
        card.addEventListener('click', () => handleProductNavigation(product.id, product.userId));

        // Keyboard navigation
        card.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleProductNavigation(product.id, product.userId);
        });




        // Initialize lazy loading
        initLazyLoading();
        card.innerHTML = html;
        container.appendChild(card);
    });

    // Add hover effect for desktop
    container.addEventListener('mousemove', (e) => {
        if (e.target.closest('.product-card')) {
            const card = e.target.closest('.product-card');
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--x', `${x}px`);
            card.style.setProperty('--y', `${y}px`);
        }
    });

    document.getElementById('search').addEventListener('click', () => {
        // console.log("login");
        window.location.href = `search.html`;
    });
}


// ---------- UI helpers ----------
function setButtonLoading(btn, isLoading) {
    if (!btn) return;
    if (isLoading) { btn.classList.add('loading'); btn.disabled = true; }
    else { btn.classList.remove('loading'); btn.disabled = false; }
}
function showError(msg) {
    let el = document.getElementById('authError');
    if (!el) {
        el = document.createElement('div');
        el.id = 'authError';
        el.style.marginTop = '0.75rem';
        el.style.color = 'crimson';
        el.style.fontWeight = '600';
        document.querySelector('.auth-content').appendChild(el);
    }
    el.textContent = msg;
}

function clearError() {
    const el = document.getElementById('authError');
    if (el) el.textContent = '';
}

function validateEmailPass(email, password) {
    if (!email || !password) return 'Please enter email and password.';
    if (password.length < 6) return 'Password must be at least 6 characters.';
    // basic email format check
    const re = /^\S+@\S+\.\S+$/;
    if (!re.test(email)) return 'Please enter a valid email address.';
    return null;
}

// ---------- Auth functions ----------
async function emailRegister() {
    clearError();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const btn = document.querySelector('#registerForm button');

    const err = validateEmailPass(email, password);
    if (err) { showError(err); return; }

    setButtonLoading(btn, true);
    try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        await userCredential.user.sendEmailVerification();

        const user = userCredential.user;              // fixed 'const'
        const userId = user.uid;
        // const notifRef = database.ref(`Users/NGN/${userId}/notifications`).push();
        // await notifRef.set({
        //     content: welcome,
        //     timestamp: firebase.database.ServerValue.TIMESTAMP,
        //     status: 'new'
        // });

        // await getClientIp();
        // UserAgent = getUserAgent();
        // console.log(UserAgent);
        // console.log(ClientIp);

        // const FB_FBP = getFbp();
        // // const FB_FBC = getFbc();
        // const FB_FBC = getSavedFbc()
        // console.log(FB_FBP);
        // console.log(FB_FBC);


        // await trackEvent("CompleteRegistration", {
        //     email: email,
        //     action_type: 'subscribe',
        //     clientIpAddress: ClientIp,
        //     clientUserAgent: UserAgent,
        //     fbp: FB_FBP,
        //     fbc: FB_FBC
        // });
        //  await auth.signOut();
        // window.location.href = 'emailVerification.html';
        window.location.href = 'emailVerification.html';
    } catch (error) {
        showError(error.message);
    } finally {
        setButtonLoading(btn, false);
    }
}

async function emailLogin() {
    clearError();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const btn = document.querySelector('#loginForm button');

    const err = validateEmailPass(email, password);
    if (err) { showError(err); return; }

    setButtonLoading(btn, true);
    try {
        const userCredential = await auth.signInWithEmailAndPassword(email, password);
        if (!userCredential.user.emailVerified) {
            window.location.href = 'emailVerification.html';
        } else {
         window.location.href = 'index.html';
        }
    } catch (error) {
        showError(error.message);
    } finally {
        setButtonLoading(btn, false);
    }
}

async function signInWithGoogle() {
    clearError();
    const provider = new firebase.auth.GoogleAuthProvider();
    try {
        //const result = await auth.signInWithPopup(provider);
        const result = await auth.signInWithPopup(provider);
        // const user = result.user;          // FirebaseUser object
        // const userId = user.uid;           // this is the UID
        // const notifRef = db.ref(`Users/NGN/${userId}/notifications`).push();
        // await notifRef.set({
        //     content: welcome,
        //     timestamp: firebase.database.ServerValue.TIMESTAMP,
        //     status: 'new'
        // });

        // await getClientIp();
        // UserAgent = getUserAgent();
        // console.log(UserAgent);
        // console.log(ClientIp);

        // const FB_FBP = getFbp();
        // // const FB_FBC = getFbc();
        // const FB_FBC = getSavedFbc()
        // console.log(FB_FBP);
        // console.log(FB_FBC);


        // await trackEvent("CompleteRegistration", {
        //     email: email,
        //     action_type: 'subscribe',
        //     clientIpAddress: ClientIp,
        //     clientUserAgent: UserAgent,
        //     fbp: FB_FBP,
        //     fbc: FB_FBC
        // });

        window.location.href = 'index.html';
    } catch (error) {
        showError(error.message);
    }
}

function showPasswordReset() {
    const email = prompt('Please enter your email address:');
    if (!email) return;
    auth.sendPasswordResetEmail(email)
        .then(() => alert('Password reset email sent! Check your inbox.'))
        .catch(error => showError(error.message));
}

// ---------- Modal & tabs ----------
function showAuthModal(formType) {
    const modal = document.getElementById('authModal');
    modal.style.display = 'block';
    modal.setAttribute('aria-hidden', 'false');
    switchAuthTab(formType || 'register');
}
function hideAuthModal() {
    const modal = document.getElementById('authModal');
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
}

function switchAuthTab(tab) {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.auth-form').forEach(f => f.style.display = 'none');
    const form = document.getElementById(tab + 'Form');
    if (form) form.style.display = 'block';
    const target = Array.from(document.querySelectorAll('.auth-tab'))
        .find(el => el.textContent.trim().toLowerCase() === tab.toLowerCase());
    if (target) target.classList.add('active');
}

window.addEventListener('click', (event) => {
    if (event.target === document.getElementById('authModal')) hideAuthModal();
});

// Close on Escape
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideAuthModal(); });
