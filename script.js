/* ================= LOCATION ================= */

function saveLocation() {
    let location = document.getElementById("locationInput").value;

    if (location === "") {
        alert("Please enter your location");
        return;
    }

    localStorage.setItem("userLocation", location);
    window.location.href = "restaurants.html";
}

function detectLiveLocation() {
    if (!navigator.geolocation) {
        alert("Geolocation is not supported by your browser");
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async function (position) {
            let latitude = position.coords.latitude;
            let longitude = position.coords.longitude;

            try {
                let response = await fetch(
                    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
                );

                let data = await response.json();

                let city =
                    data.address.city ||
                    data.address.town ||
                    data.address.village ||
                    data.address.county ||
                    data.address.state ||
                    "";

                if (city === "") {
                    alert("Could not detect city. Please enter manually.");
                    return;
                }

                document.getElementById("locationInput").value = city;
                localStorage.setItem("userLocation", city);

                alert("Location detected: " + city);
            } catch (error) {
                alert("Could not convert location to city. Enter manually.");
            }
        },
        function () {
            alert("Unable to get location. Please allow location permission.");
        }
    );
}

function selectServiceCity(city) {
    localStorage.setItem("userLocation", city);
    showRestaurants();
}


/* ================= RESTAURANTS ================= */

async function showRestaurants() {
    let restaurantList = document.getElementById("restaurantList");
    if (!restaurantList) return;

    restaurantList.innerHTML = "<h3>Loading Restaurants...</h3>";

    if (!window.getRestaurantsFromFirestore) {
        restaurantList.innerHTML = "<h3>Firebase not connected</h3>";
        return;
    }

    let restaurants = await window.getRestaurantsFromFirestore();

    let userLocation = localStorage.getItem("userLocation") || "";
    userLocation = userLocation.toLowerCase();

    let filteredRestaurants = restaurants.filter(function (restaurant) {
        if (!restaurant.city) return true;
        return userLocation.includes(restaurant.city.toLowerCase());
    });

    restaurantList.innerHTML = "";

    if (filteredRestaurants.length === 0) {
        restaurantList.innerHTML = `
            <div class="no-restaurant-box">
                <h3>No restaurants found near your location</h3>
                <p>Please choose one of our available service cities:</p>

                <button onclick="selectServiceCity('Bhimavaram')">Bhimavaram</button>
                <button onclick="selectServiceCity('Vijayawada')">Vijayawada</button>
                <button onclick="selectServiceCity('Hyderabad')">Hyderabad</button>
            </div>
        `;
        return;
    }

    filteredRestaurants.forEach(function (restaurant) {
        restaurantList.innerHTML += `
            <div class="restaurant-card">
                <img src="${restaurant.image}">

                <div class="restaurant-info">
                    <h3>${restaurant.name}</h3>
                    <p>${restaurant.cuisine}</p>
                    <p><b>City:</b> ${restaurant.city || "Not Available"}</p>
                    <p><span class="rating">⭐ ${restaurant.rating}</span></p>
                    <p class="offer">${restaurant.offer}</p>

                    <button onclick="openMenu('${restaurant.name}')">
                        View Menu
                    </button>

                    <button class="fav-btn" onclick="addToFavorites('${restaurant.name}')">
                        ❤️ Add To Favorites
                    </button>
                </div>
            </div>
        `;
    });
}

async function searchRestaurants() {
    let searchInput = document.getElementById("searchInput");
    let restaurantList = document.getElementById("restaurantList");

    if (!searchInput || !restaurantList) return;

    let searchValue = searchInput.value.toLowerCase();

    if (!window.getRestaurantsFromFirestore) {
        restaurantList.innerHTML = "<h3>Firebase not connected</h3>";
        return;
    }

    let restaurants = await window.getRestaurantsFromFirestore();

    let filteredRestaurants = restaurants.filter(function (restaurant) {
        return (
            restaurant.name.toLowerCase().includes(searchValue) ||
            restaurant.cuisine.toLowerCase().includes(searchValue)
        );
    });

    restaurantList.innerHTML = "";

    if (filteredRestaurants.length === 0) {
        restaurantList.innerHTML = "<h3>No Restaurants Found</h3>";
        return;
    }

    filteredRestaurants.forEach(function (restaurant) {
        restaurantList.innerHTML += `
            <div class="restaurant-card">
                <img src="${restaurant.image}">

                <div class="restaurant-info">
                    <h3>${restaurant.name}</h3>
                    <p>${restaurant.cuisine}</p>
                    <p>⭐ ${restaurant.rating}</p>
                    <p class="offer">${restaurant.offer}</p>

                    <button onclick="openMenu('${restaurant.name}')">
                        View Menu
                    </button>
                </div>
            </div>
        `;
    });
}

function openMenu(name) {
    localStorage.setItem("selectedRestaurant", name);
    window.location.href = "menu.html";
}


/* ================= MENU ================= */

async function loadMenu() {
    let menuContainer = document.getElementById("menuContainer");
    if (!menuContainer) return;

    let restaurantName = localStorage.getItem("selectedRestaurant");

    if (!restaurantName) {
        menuContainer.innerHTML = "<h3>No restaurant selected</h3>";
        return;
    }

    let restaurantTitle = document.getElementById("restaurantTitle");
    if (restaurantTitle) {
        restaurantTitle.innerText = restaurantName + " Menu";
    }

    if (!window.getMenuItemsFromFirestore) {
        menuContainer.innerHTML = "<h3>Firebase menu not connected</h3>";
        return;
    }

    let menuItems = await window.getMenuItemsFromFirestore(restaurantName);

    menuContainer.innerHTML = "";

    if (menuItems.length === 0) {
        menuContainer.innerHTML = "<h3>No Menu Available</h3>";
        return;
    }

    menuItems.forEach(function (item) {
        menuContainer.innerHTML += `
            <div class="menu-card">
                <img src="${item.image}" alt="${item.name}">

                <div class="menu-info">
                    <h3>${item.name}</h3>
                    <p>${item.category || "Food Item"}</p>
                    <p class="food-rating">⭐ ${item.rating}</p>
                    <p class="price">₹${item.price}</p>

                    <button onclick="addToCart('${item.name}', ${item.price})">
                        Add To Cart
                    </button>
                </div>
            </div>
        `;
    });
}


/* ================= CART ================= */

function addToCart(foodName, price) {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    let existingItem = cart.find(function (item) {
        return item.name === foodName;
    });

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            name: foodName,
            price: Number(price),
            quantity: 1
        });
    }

    localStorage.setItem("cart", JSON.stringify(cart));
    alert(foodName + " added to cart!");
}

function loadCart() {
    let cartItems = document.getElementById("cartItems");
    let cartTotal = document.getElementById("cartTotal");

    if (!cartItems || !cartTotal) return;

    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    cartItems.innerHTML = "";
    let total = 0;

    if (cart.length === 0) {
        cartItems.innerHTML = "<p class='empty-cart'>Your cart is empty.</p>";
        cartTotal.innerText = "₹0";
        return;
    }

    cart.forEach(function (item, index) {
        let amount = Number(item.price);
        let itemTotal = amount * item.quantity;
        total += itemTotal;

        cartItems.innerHTML += `
            <div class="cart-item">
                <div>
                    <h3>${item.name}</h3>
                    <p>₹${item.price}</p>
                    <p>Total: ₹${itemTotal}</p>
                </div>

                <div class="quantity-box">
                    <button onclick="decreaseQuantity(${index})">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="increaseQuantity(${index})">+</button>
                </div>
            </div>
        `;
    });

    cartTotal.innerText = "₹" + total;
}

function increaseQuantity(index) {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];
    cart[index].quantity += 1;
    localStorage.setItem("cart", JSON.stringify(cart));
    loadCart();
}

function decreaseQuantity(index) {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    if (cart[index].quantity > 1) {
        cart[index].quantity -= 1;
    } else {
        cart.splice(index, 1);
    }

    localStorage.setItem("cart", JSON.stringify(cart));
    loadCart();
}

function clearCart() {
    localStorage.removeItem("cart");
    loadCart();
}

function checkoutCart() {
    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    let total = 0;

    cart.forEach(function (item) {
        total += Number(item.price) * item.quantity;
    });

    localStorage.setItem("cartTotal", "₹" + total);
    window.location.href = "payment.html";
}


/* ================= PAYMENT / ORDER ================= */

function loadPaymentPage() {
    let paymentAmount = document.getElementById("paymentAmount");
    if (!paymentAmount) return;

    let total = localStorage.getItem("cartTotal") || "₹0";
    paymentAmount.innerText = total;
}

async function completePayment() {
    let method = document.getElementById("paymentMethod").value;
    let name = document.getElementById("paymentName").value;
    let ref = document.getElementById("paymentRef").value;

    if (method === "" || name === "" || ref === "") {
        alert("Please fill all payment details");
        return;
    }

    let cart = JSON.parse(localStorage.getItem("cart")) || [];

    if (cart.length === 0) {
        alert("Cart is empty!");
        return;
    }

    let restaurant = localStorage.getItem("selectedRestaurant") || "Selected Restaurant";
    let userName = localStorage.getItem("userName") || "Guest User";
    let userEmail = localStorage.getItem("userEmail") || "";
    let userId = localStorage.getItem("userId") || "";
    let total = localStorage.getItem("cartTotal") || "₹0";

    let orderedItems = cart.map(function (item) {
        return item.name + " x " + item.quantity;
    }).join(", ");

    let orderId = "DE" + Math.floor(Math.random() * 100000);

    let orderData = {
        orderId: orderId,
        userId: userId,
        userName: userName,
        userEmail: userEmail,
        restaurant: restaurant,
        items: cart,
        total: total,
        paymentMethod: method,
        paymentName: name,
        paymentReference: ref,
        status: "Pending"
    };

    if (window.saveOrderToFirestore) {
        await window.saveOrderToFirestore(orderData);
    }

    let orders = JSON.parse(localStorage.getItem("orders")) || [];
    orders.push(orderData);
    localStorage.setItem("orders", JSON.stringify(orders));

    localStorage.setItem("receiptName", userName);
    localStorage.setItem("receiptRestaurant", restaurant);
    localStorage.setItem("receiptFood", orderedItems);
    localStorage.setItem("receiptAmount", total);
    localStorage.setItem("paymentMethod", method);
    localStorage.setItem("receiptId", orderId);

    localStorage.removeItem("cart");

    window.location.href = "receipt.html";
}


/* ================= BOOKING ================= */

async function bookTable() {
    let restaurant = localStorage.getItem("selectedRestaurant") || "Selected Restaurant";
    let userId = localStorage.getItem("userId") || "";
    let userName = localStorage.getItem("userName") || "Guest User";
    let userEmail = localStorage.getItem("userEmail") || "";

    let date = document.getElementById("bookingDate").value;
    let time = document.getElementById("bookingTime").value;
    let guests = document.getElementById("bookingGuests").value;

    if (date === "" || time === "" || guests === "") {
        alert("Please fill booking date, time and guests");
        return;
    }

    let bookingData = {
        userId: userId,
        userName: userName,
        userEmail: userEmail,
        restaurant: restaurant,
        date: date,
        time: time,
        guests: guests,
        type: "Table Booking",
        status: "Confirmed"
    };

    if (window.saveBookingToFirestore) {
        await window.saveBookingToFirestore(bookingData);
    }

    let bookings = JSON.parse(localStorage.getItem("bookings")) || [];
    bookings.push(bookingData);
    localStorage.setItem("bookings", JSON.stringify(bookings));

    alert("Table booked successfully!");

    document.getElementById("bookingDate").value = "";
    document.getElementById("bookingTime").value = "";
    document.getElementById("bookingGuests").value = "";
}


/* ================= PROFILE ================= */

function loadProfile() {
    let name = localStorage.getItem("userName") || "Guest User";
    let email = localStorage.getItem("userEmail") || "Not Available";
    let phone = localStorage.getItem("userPhone") || "Not Available";

    if (document.getElementById("userName")) {
        document.getElementById("userName").innerText = name;
    }

    if (document.getElementById("userEmail")) {
        document.getElementById("userEmail").innerText = email;
    }

    if (document.getElementById("userPhone")) {
        document.getElementById("userPhone").innerText = phone;
    }

    let orders = JSON.parse(localStorage.getItem("orders")) || [];
    let bookings = JSON.parse(localStorage.getItem("bookings")) || [];
    let favorites = JSON.parse(localStorage.getItem("favorites")) || [];
    let profileReviews = JSON.parse(localStorage.getItem("profileReviews")) || [];

    if (document.getElementById("totalOrders")) {
        document.getElementById("totalOrders").innerText = orders.length;
    }

    if (document.getElementById("totalBookings")) {
        document.getElementById("totalBookings").innerText = bookings.length;
    }

    if (document.getElementById("totalFavorites")) {
        document.getElementById("totalFavorites").innerText = favorites.length;
    }

    if (document.getElementById("totalReviews")) {
        document.getElementById("totalReviews").innerText = profileReviews.length;
    }

    displayOrders();
    displayBookings();
    displayFavorites();
    displayProfileReviews();
    showSection("orders");
}

function showSection(section) {
    let sections = ["orders", "favorites", "bookings", "reviews"];

    sections.forEach(function (sec) {
        let box = document.getElementById(sec + "Section");
        if (box) box.style.display = "none";
    });

    let selected = document.getElementById(section + "Section");

    if (selected) {
        selected.style.display = "block";
    }

    let menuItems = document.querySelectorAll(".menu-item");
    menuItems.forEach(function (item) {
        item.classList.remove("active");
    });

    if (section === "orders" && menuItems[0]) menuItems[0].classList.add("active");
    if (section === "favorites" && menuItems[1]) menuItems[1].classList.add("active");
    if (section === "bookings" && menuItems[2]) menuItems[2].classList.add("active");
    if (section === "reviews" && menuItems[3]) menuItems[3].classList.add("active");
}

function displayOrders() {
    let list = document.getElementById("ordersList");
    if (!list) return;

    let orders = JSON.parse(localStorage.getItem("orders")) || [];

    if (orders.length === 0) {
        list.innerHTML = "<li class='profile-item'>No orders found.</li>";
        return;
    }

    list.innerHTML = "";

    orders.forEach(function (order) {
        let items = "";

        if (order.items && Array.isArray(order.items)) {
            items = order.items.map(function (item) {
                return item.name + " x " + item.quantity;
            }).join(", ");
        } else {
            items = order.item || order.food || "Food Item";
        }

        list.innerHTML += `
            <li class="profile-item">
                <h3>${order.restaurant || "Restaurant"}</h3>
                <p><b>Order ID:</b> ${order.orderId || "Not Available"}</p>
                <p><b>Items:</b> ${items}</p>
                <p><b>Total:</b> ${order.total || "₹" + (order.price || 0)}</p>
                <p><b>Status:</b> ${order.status || "Order Placed"}</p>
            </li>
        `;
    });
}

function displayBookings() {
    let list = document.getElementById("bookingList");
    if (!list) return;

    let bookings = JSON.parse(localStorage.getItem("bookings")) || [];

    if (bookings.length === 0) {
        list.innerHTML = "<li class='profile-item'>No bookings found.</li>";
        return;
    }

    list.innerHTML = "";

    bookings.forEach(function (booking) {
        list.innerHTML += `
            <li class="profile-item">
                <h3>${booking.restaurant || "Restaurant"}</h3>
                <p><b>Date:</b> ${booking.date || "Not selected"}</p>
                <p><b>Time:</b> ${booking.time || "Not selected"}</p>
                <p><b>Guests:</b> ${booking.guests || "Not mentioned"}</p>
                <p><b>Status:</b> ${booking.status || "Confirmed"}</p>
            </li>
        `;
    });
}

function displayFavorites() {
    let list = document.getElementById("favoriteList");
    if (!list) return;

    let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

    if (favorites.length === 0) {
        list.innerHTML = "<li class='profile-item'>No favorites found.</li>";
        return;
    }

    list.innerHTML = "";

    favorites.forEach(function (fav) {
        list.innerHTML += `
            <li class="profile-item">
                <h3>${fav.restaurant || fav.name || fav}</h3>
            </li>
        `;
    });
}

function displayProfileReviews() {
    let list = document.getElementById("reviewList");
    if (!list) return;

    let reviews = JSON.parse(localStorage.getItem("profileReviews")) || [];

    if (reviews.length === 0) {
        list.innerHTML = "<li class='profile-item'>No reviews found.</li>";
        return;
    }

    list.innerHTML = "";

    reviews.forEach(function (review) {
        list.innerHTML += `
            <li class="profile-item">
                <h3>${review.restaurant || "Restaurant"}</h3>
                <p><b>Rating:</b> ${review.rating || 0} ⭐</p>
                <p>${review.comment || review.review || "No comment"}</p>
            </li>
        `;
    });
}

function editProfile() {
    let newName = prompt("Enter your name:", localStorage.getItem("userName") || "");
    let newPhone = prompt("Enter your phone number:", localStorage.getItem("userPhone") || "");

    if (newName) localStorage.setItem("userName", newName);
    if (newPhone) localStorage.setItem("userPhone", newPhone);

    loadProfile();
}


/* ================= REVIEWS ================= */

async function submitReview() {
    let rating = document.getElementById("reviewRating").value;
    let reviewText = document.getElementById("reviewText").value;

    let restaurant = localStorage.getItem("selectedRestaurant") || "Restaurant";
    let userName = localStorage.getItem("userName") || "Guest User";
    let userId = localStorage.getItem("userId");

    if (rating === "" || reviewText === "") {
        alert("Please select rating and write review");
        return;
    }

    let allReviews = JSON.parse(localStorage.getItem("reviews")) || {};

    if (!allReviews[restaurant]) {
        allReviews[restaurant] = [];
    }

    allReviews[restaurant].push({
        user: userName,
        rating: rating,
        text: reviewText
    });

    localStorage.setItem("reviews", JSON.stringify(allReviews));

    let profileReviews = JSON.parse(localStorage.getItem("profileReviews")) || [];

    profileReviews.push({
        userId: userId,
        userName: userName,
        restaurant: restaurant,
        rating: rating,
        comment: reviewText
    });

    localStorage.setItem("profileReviews", JSON.stringify(profileReviews));

    if (window.saveReviewToFirestore) {
        await window.saveReviewToFirestore({
            userId: userId,
            userName: userName,
            restaurant: restaurant,
            rating: rating,
            review: reviewText
        });
    }

    document.getElementById("reviewRating").value = "";
    document.getElementById("reviewText").value = "";

    loadReviews();

    alert("Review submitted successfully!");
}

function loadReviews() {
    let reviewList = document.getElementById("reviewList");
    if (!reviewList) return;

    let restaurant = localStorage.getItem("selectedRestaurant") || "Restaurant";
    let allReviews = JSON.parse(localStorage.getItem("reviews")) || {};
    let reviews = allReviews[restaurant] || [];

    reviewList.innerHTML = "";

    if (reviews.length === 0) {
        reviewList.innerHTML =
            "<p class='no-review'>No reviews yet. Be the first to review!</p>";
        return;
    }

    reviews.forEach(function (review) {
        let stars = "⭐".repeat(Number(review.rating));

        reviewList.innerHTML += `
            <div class="review-card">
                <h3>${review.user}</h3>
                <p class="review-stars">${stars}</p>
                <p>${review.text}</p>
            </div>
        `;
    });
}


/* ================= FAVORITES ================= */

async function addToFavorites(restaurantName) {
    let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

    let userId = localStorage.getItem("userId");
    let userName = localStorage.getItem("userName");

    let alreadyExists = favorites.some(function (fav) {
        return fav === restaurantName || fav.restaurant === restaurantName || fav.name === restaurantName;
    });

    if (alreadyExists) {
        alert(restaurantName + " is already in favorites!");
        return;
    }

    favorites.push({
        userId: userId,
        userName: userName,
        restaurant: restaurantName
    });

    localStorage.setItem("favorites", JSON.stringify(favorites));

    if (window.saveFavoriteToFirestore) {
        await window.saveFavoriteToFirestore({
            userId: userId,
            userName: userName,
            restaurant: restaurantName
        });
    }

    alert(restaurantName + " added to favorites!");
}

function removeFavorite(restaurantName) {
    let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

    favorites = favorites.filter(function (fav) {
        return fav !== restaurantName && fav.restaurant !== restaurantName && fav.name !== restaurantName;
    });

    localStorage.setItem("favorites", JSON.stringify(favorites));
    displayFavorites();
}


/* ================= RECEIPT ================= */

function loadReceipt() {
    if (!document.getElementById("receiptName")) return;

    document.getElementById("receiptName").innerText =
        localStorage.getItem("receiptName") || "Guest User";

    document.getElementById("receiptRestaurant").innerText =
        localStorage.getItem("receiptRestaurant") || "Not Available";

    document.getElementById("receiptFood").innerText =
        localStorage.getItem("receiptFood") || "Not Available";

    document.getElementById("receiptAmount").innerText =
        localStorage.getItem("receiptAmount") || "₹0";

    document.getElementById("receiptId").innerText =
        localStorage.getItem("receiptId") || "Not Available";
}


/* ================= ADMIN ================= */

async function loadAdminDashboard() {
    let userCount = document.getElementById("adminUsers");
    if (!userCount) return;

    let users = JSON.parse(localStorage.getItem("users")) || [];
    let orders = JSON.parse(localStorage.getItem("orders")) || [];
    let bookings = JSON.parse(localStorage.getItem("bookings")) || [];
    let reviews = JSON.parse(localStorage.getItem("profileReviews")) || [];
    let favorites = JSON.parse(localStorage.getItem("favorites")) || [];

    document.getElementById("adminUsers").innerText = users.length;
    document.getElementById("adminOrders").innerText = orders.length;
    document.getElementById("adminBookings").innerText = bookings.length;
    document.getElementById("adminReviews").innerText = reviews.length;

    if (document.getElementById("adminFavorites")) {
        document.getElementById("adminFavorites").innerText = favorites.length;
    }

    let orderList = document.getElementById("adminOrderList");
    let bookingList = document.getElementById("adminBookingList");
    let reviewList = document.getElementById("adminReviewList");
    let favoriteList = document.getElementById("adminFavoriteList");

    if (orderList) {
        orderList.innerHTML = "";

        if (orders.length === 0) {
            orderList.innerHTML = "<li>No orders found.</li>";
        } else {
            orders.forEach(function (order) {
                orderList.innerHTML += `
                    <li class="profile-item">
                        ${order.restaurant || "Restaurant"} - 
                        ${order.total || "₹0"} - 
                        ${order.status || "Pending"}
                    </li>
                `;
            });
        }
    }

    if (bookingList) {
        bookingList.innerHTML = "";

        if (bookings.length === 0) {
            bookingList.innerHTML = "<li>No bookings found.</li>";
        } else {
            bookings.forEach(function (booking) {
                bookingList.innerHTML += `
                    <li class="profile-item">
                        ${booking.restaurant || "Restaurant"} - 
                        ${booking.date || "Date"} - 
                        ${booking.time || "Time"}
                    </li>
                `;
            });
        }
    }

    if (reviewList) {
        reviewList.innerHTML = "";

        if (reviews.length === 0) {
            reviewList.innerHTML = "<li>No reviews found.</li>";
        } else {
            reviews.forEach(function (review) {
                reviewList.innerHTML += `
                    <li class="profile-item">
                        ${review.restaurant || "Restaurant"} - 
                        ${review.rating || 0} ⭐ - 
                        ${review.comment || review.review || "No comment"}
                    </li>
                `;
            });
        }
    }

    if (favoriteList) {
        favoriteList.innerHTML = "";

        if (favorites.length === 0) {
            favoriteList.innerHTML = "<li>No favorites found.</li>";
        } else {
            favorites.forEach(function (fav) {
                favoriteList.innerHTML += `
                    <li class="profile-item">
                        ${fav.restaurant || fav.name || fav}
                    </li>
                `;
            });
        }
    }
}


/* ================= LOGIN / THEME ================= */

function checkLoginStatus() {
    let userEmail = localStorage.getItem("userEmail");
    let logoutLink = document.getElementById("logoutLink");

    if (!logoutLink) return;

    if (userEmail) {
        logoutLink.style.display = "inline-block";
    } else {
        logoutLink.style.display = "none";
    }
}

function toggleDarkMode() {
    document.body.classList.toggle("dark-mode");

    if (document.body.classList.contains("dark-mode")) {
        localStorage.setItem("theme", "dark");
    } else {
        localStorage.setItem("theme", "light");
    }
}

function loadTheme() {
    let theme = localStorage.getItem("theme");

    if (theme === "dark") {
        document.body.classList.add("dark-mode");
    }
}

function logout() {
    localStorage.removeItem("userEmail");
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    alert("Logged out successfully!");
    window.location.href = "index.html";
}


/* ================= PAGE LOAD ================= */

window.addEventListener("load", function () {
    loadTheme();
    checkLoginStatus();

    if (document.getElementById("restaurantList")) {
        showRestaurants();
    }

    if (document.getElementById("menuContainer")) {
        loadMenu();
    }

    if (document.getElementById("ordersSection")) {
        loadProfile();
    }

    if (document.getElementById("receiptName")) {
        loadReceipt();
    }

    if (document.getElementById("cartItems")) {
        loadCart();
    }

    if (document.getElementById("paymentAmount")) {
        loadPaymentPage();
    }

    if (document.getElementById("reviewRating")) {
        loadReviews();
    }

    if (document.getElementById("adminUsers")) {
        loadAdminDashboard();
    }
});