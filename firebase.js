import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

import {
    getFirestore,
    doc,
    setDoc,
    getDoc,
    collection,
    addDoc,
    serverTimestamp,
    query,
    where,
    getDocs,
    updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBJM_M_71VpeXRbSSXLvFuVHQM4WmgM4Zw",
    authDomain: "dineease-a500d.firebaseapp.com",
    projectId: "dineease-a500d",
    storageBucket: "dineease-a500d.firebasestorage.app",
    messagingSenderId: "916417888763",
    appId: "1:916417888763:web:8fea68b1e5feeb27fa0b5e",
    measurementId: "G-L23KW1ZM79"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// SIGNUP
window.signupUser = function () {
    let name = document.getElementById("signupName").value;
    let email = document.getElementById("signupEmail").value;
    let password = document.getElementById("signupPassword").value;
    let phone = prompt("Enter Phone Number");

    if (name === "" || email === "" || password === "" || phone === "" || phone === null) {
        alert("Please fill all details");
        return;
    }

    createUserWithEmailAndPassword(auth, email, password)
    .then(async (userCredential) => {
        const user = userCredential.user;

        await setDoc(doc(db, "users", user.uid), {
            name: name,
            email: email,
            phone: phone,
            createdAt: serverTimestamp()
        });

        localStorage.setItem("userName", name);
        localStorage.setItem("userEmail", email);
        localStorage.setItem("userPhone", phone);
        localStorage.setItem("userId", user.uid);

        alert("Signup Successful!");
        window.location.href = "location.html";
    })
    .catch((error) => {
        alert(error.message);
    });
};

// LOGIN
window.loginUser = function () {
    let email = document.getElementById("loginEmail").value;
    let password = document.getElementById("loginPassword").value;

    signInWithEmailAndPassword(auth, email, password)
    .then(async (userCredential) => {
        const user = userCredential.user;
        const userDoc = await getDoc(doc(db, "users", user.uid));

        if (userDoc.exists()) {
            const data = userDoc.data();

            localStorage.setItem("userName", data.name);
            localStorage.setItem("userEmail", data.email);
            localStorage.setItem("userPhone", data.phone);
            localStorage.setItem("userId", user.uid);
        }

        alert("Login Successful!");
        window.location.href = "location.html";
    })
    .catch((error) => {
        alert(error.message);
    });
};

// SAVE ORDER
window.saveOrderToFirestore = async function(orderData) {
    try {
        await addDoc(collection(db, "orders"), {
            ...orderData,
            createdAt: serverTimestamp()
        });
        console.log("Order saved");
    } catch (error) {
        alert("Order not saved: " + error.message);
    }
};

// SAVE BOOKING
window.saveBookingToFirestore = async function(bookingData) {
    try {
        await addDoc(collection(db, "bookings"), {
            ...bookingData,
            createdAt: serverTimestamp()
        });
        console.log("Booking saved");
    } catch (error) {
        alert("Booking not saved: " + error.message);
    }
};

// SAVE REVIEW
window.saveReviewToFirestore = async function(reviewData) {
    try {
        await addDoc(collection(db, "reviews"), {
            ...reviewData,
            createdAt: serverTimestamp()
        });
        console.log("Review saved");
    } catch (error) {
        alert("Review not saved: " + error.message);
    }
};

// SAVE FAVORITE
window.saveFavoriteToFirestore = async function(favoriteData) {
    try {
        await addDoc(collection(db, "favorites"), {
            ...favoriteData,
            createdAt: serverTimestamp()
        });
        console.log("Favorite saved");
    } catch (error) {
        alert("Favorite not saved: " + error.message);
    }
};

// GET PROFILE DASHBOARD
window.getUserDashboardData = async function(userId) {
    let dashboard = {
        orders: [],
        bookings: [],
        reviews: [],
        favorites: []
    };

    try {
        let ordersSnapshot = await getDocs(
            query(collection(db, "orders"), where("userId", "==", userId))
        );

        let bookingsSnapshot = await getDocs(
            query(collection(db, "bookings"), where("userId", "==", userId))
        );

        let reviewsSnapshot = await getDocs(
            query(collection(db, "reviews"), where("userId", "==", userId))
        );

        let favoritesSnapshot = await getDocs(
            query(collection(db, "favorites"), where("userId", "==", userId))
        );

        ordersSnapshot.forEach((doc) => dashboard.orders.push(doc.data()));
        bookingsSnapshot.forEach((doc) => dashboard.bookings.push(doc.data()));
        reviewsSnapshot.forEach((doc) => dashboard.reviews.push(doc.data()));
        favoritesSnapshot.forEach((doc) => dashboard.favorites.push(doc.data()));

        return dashboard;

    } catch (error) {
        console.error(error);
        alert("Could not load profile dashboard");
        return dashboard;
    }
};
// ADMIN DASHBOARD DATA

window.getAdminDashboardData = async function() {
    try {
        let usersSnapshot = await getDocs(collection(db, "users"));
        let ordersSnapshot = await getDocs(collection(db, "orders"));
        let bookingsSnapshot = await getDocs(collection(db, "bookings"));
        let reviewsSnapshot = await getDocs(collection(db, "reviews"));
        let favoritesSnapshot = await getDocs(collection(db, "favorites"));

        let dashboard = {
            users: usersSnapshot.size,
            orders: ordersSnapshot.size,
            bookings: bookingsSnapshot.size,
            reviews: reviewsSnapshot.size,
            favorites: favoritesSnapshot.size,
            orderList: []
        };

        ordersSnapshot.forEach((document) => {
            dashboard.orderList.push({
                docId: document.id,
                ...document.data()
            });
        });

        return dashboard;

    } catch(error) {
        console.error(error);
        alert("Admin dashboard load failed");
    }
};
window.updateOrderStatus = async function(orderDocId, newStatus) {
    try {
        await updateDoc(doc(db, "orders", orderDocId), {
            status: newStatus
        });

        alert("Order status updated to " + newStatus);
        loadAdminDashboard();

    } catch(error) {
        console.error(error);
        alert("Status update failed: " + error.message);
    }
};
// GET RESTAURANTS FROM FIRESTORE

window.getRestaurantsFromFirestore = async function() {

    try {

        let snapshot =
        await getDocs(collection(db, "restaurants"));

        let restaurants = [];

        snapshot.forEach((doc) => {

            restaurants.push({
                id: doc.id,
                ...doc.data()
            });

        });

        return restaurants;

    } catch(error) {

        console.error(error);

        return [];
    }
};
window.getRestaurantsFromFirestore = async function() {
    try {
        let snapshot = await getDocs(collection(db, "restaurants"));
        let restaurants = [];

        snapshot.forEach((doc) => {
            restaurants.push({
                id: doc.id,
                ...doc.data()
            });
        });

        return restaurants;
    } catch(error) {
        console.error(error);
        return [];
    }
};
window.addDefaultMenuItems = async function() {

    const menuItems = [
        {
            restaurant: "Spicy Treats",
            name: "Chicken Biryani",
            price: "₹250",
            rating: "4.7",
            image: "https://images.pexels.com/photos/12737656/pexels-photo-12737656.jpeg"
        },
        {
            restaurant: "Spicy Treats",
            name: "Paneer Butter Masala",
            price: "₹220",
            rating: "4.5",
            image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=800"
        },
        {
            restaurant: "Food Palace",
            name: "Veg Fried Rice",
            price: "₹180",
            rating: "4.4",
            image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=800"
        },
        {
            restaurant: "Tasty Bites",
            name: "Pizza",
            price: "₹299",
            rating: "4.6",
            image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800"
        },
        {
            restaurant: "Tasty Bites",
            name: "Burger",
            price: "₹149",
            rating: "4.3",
            image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800"
        },
        {
            restaurant: "Royal Dine",
            name: "Chocolate Dessert",
            price: "₹120",
            rating: "4.8",
            image: "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=800"
        }
    ];

    try {

        await Promise.all(
            menuItems.map(item =>
                addDoc(
                    collection(db, "menuItems"),
                    item
                )
            )
        );

        alert("Menu items added successfully!");

    } catch(error) {

        console.error(error);

        alert(error.message);
    }
};
window.getMenuItemsFromFirestore = async function(restaurantName) {
    try {
        let menuQuery = query(
            collection(db, "menuItems"),
            where("restaurant", "==", restaurantName)
        );

        let snapshot = await getDocs(menuQuery);
        let menuItems = [];

        snapshot.forEach((doc) => {
            menuItems.push({
                id: doc.id,
                ...doc.data()
            });
        });

        return menuItems;
    } catch(error) {
        console.error(error);
        return [];
    }
};

// LOGOUT
window.goHome = function () {
    signOut(auth)
    .then(() => {
        localStorage.clear();
        window.location.href = "index.html";
    })
    .catch((error) => {
        alert(error.message);
    });
};
// ADD DEFAULT RESTAURANTS TO FIRESTORE

window.addDefaultRestaurants = async function () {

    const restaurants = [

        {
            name: "Spicy Treats",
            cuisine: "Biryani, North Indian, Spicy Food",
            rating: "4.5",
            offer: "20% off on orders above ₹499",
            image: "https://images.pexels.com/photos/12737656/pexels-photo-12737656.jpeg"
        },

        {
            name: "Food Palace",
            cuisine: "South Indian, Meals, Tiffins",
            rating: "4.3",
            offer: "Free dessert on table booking",
            image: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800"
        },

        {
            name: "Tasty Bites",
            cuisine: "Fast Food, Pizza, Burger",
            rating: "4.6",
            offer: "15% off on pre-orders",
            image: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800"
        },

        {
            name: "Royal Dine",
            cuisine: "Chinese, Starters, Family Restaurant",
            rating: "4.4",
            offer: "Book table and get 10% off",
            image: "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800"
        }
    ];

    try {

        await Promise.all(
            restaurants.map((restaurant) =>
                addDoc(
                    collection(db, "restaurants"),
                    restaurant
                )
            )
        );

        alert("All restaurants added successfully!");

    } catch (error) {

        console.error(error);
        alert(error.message);
    }
};