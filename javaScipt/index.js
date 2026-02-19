const database = firebase.database();
const auth = firebase.auth();


let houses = [];
let conversion;

let newlyListedHouses;
let total_rating = 0,
    rating_base_on_star = 0;

// Initial star count object
// let starCount = [
//     { star: 5, count: 0 },
//     { star: 4, count: 0 },
//     { star: 3, count: 0 },
//     { star: 2, count: 0 },
//     { star: 1, count: 0 }
// ];


// const now = new Date(); // Current date and time
// const twoMonthsAgo = new Date(now); // Create a copy to avoid mutating the original date
// twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2); // Subtract 2 months

// const nowMs = now.getTime(); // Current time in milliseconds since epoch
// const twoMonthsAgoMs = twoMonthsAgo.getTime(); // Time two months ago in milliseconds since epoch

// console.log('Now:', nowMs);
// console.log('Two months ago:', twoMonthsAgoMs);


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
    const subscriptionSnapshot = await database.ref('Subscription').once('value');
    // const subscriptionSnapshot = await database.ref('Properties').once('value');
    const subscriptions = subscriptionSnapshot.val() || {};


    console.log(subscriptions);
    let recentProducts = []


    // Extract unique user IDs using Set to avoid duplicates
    const userIds = new Set(
        Object.values(subscriptions)
            .filter(sub => sub.users)
            .map(sub => sub.users)
    );

    console.log(userIds);


    // Fetch products for each subscribed user
    const productPromises = Array.from(userIds).map(async userId => {
        const userProductsRef = database.ref(`Properties/${userId}`);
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

// Main function
const fetchAllProduct = () => {

    // Filter recommended houses
    const activeHouses = filterHousesByPlan(houses, SUBSCRIPTION_TYPES.ACTIVE);
    newlyListedHouses = filterRecentProducts(activeHouses);

    const recentArray = Object.values(newlyListedHouses);     // convert to array

    const recommendGroup = activeHouses.filter(house => {
        const now = Date.now();

        // Check if ads type is webSite
        const isWebAd = house.subscription?.adsCampaigns.website.type === "webSite";
        // const isWebAd = house.subscription?.siteAds?.types === "webSite";
        console.log(house.subscription?.adsCampaigns.website);
        
        console.log(isWebAd);


        // Get expiration timestamp (default to 0 if missing)
        // const expireTime = house.subscription?.siteAds?.expire || 0;
        const expireTime = house.subscription?.adsCampaigns?.website?.endTime || 0;

        // Check if ad is still valid (current time before expiration)
        const isNotExpired = now < expireTime;

        // Return true only if both conditions are met
        return isWebAd && isNotExpired;
    });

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
    window.location.href = `details.html?products=${encodeURIComponent(productId)}&userId=${encodeURIComponent(userId)}`;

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