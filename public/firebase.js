// 🔥 Firebase Modular SDK (ES Modules)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    getAuth,
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    updateProfile,
    signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    doc,
    getDoc,
    updateDoc,
    deleteDoc,
    setDoc,
    serverTimestamp,
    query,
    where,
    orderBy
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// 🔥 Firebase Config
const firebaseConfig = {
    apiKey: "AIzaSyBjFtGYVth1CEYemE-LiVdktrce2LApUi0",
    authDomain: "messmate-1010.firebaseapp.com",
    projectId: "messmate-1010",
    storageBucket: "messmate-1010.appspot.com",
    messagingSenderId: "708972877017",
    appId: "1:708972877017:web:c0582c63a1413f46c99ac8"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ===============================
// 🔐 LOGIN FUNCTION
// ===============================
export async function loginAdmin(email, password) {
    try {
        await signInWithEmailAndPassword(auth, email, password);
        sessionStorage.setItem('isAdmin', 'true');
        alert("Login Successful");
        window.location.href = "admin.html";
    } catch (error) {
        console.error(error);
        alert("Login Failed: " + error.message);
        throw error;
    }
}

// ===============================
// 📝 REGISTER FUNCTION
// ===============================
export async function registerUser(email, password, name) {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Update display name
        await updateProfile(user, { displayName: name || '' });

        // Store user info in Firestore
        await setDoc(doc(db, "users", user.uid), {
            name: name || '',
            email: email,
            role: 'user',
            created_at: serverTimestamp()
        });

        // Show success and redirect
        sessionStorage.setItem('isAdmin', 'true');
        alert("Account created successfully! Welcome, " + (name || email));
        window.location.href = "admin.html";
    } catch (error) {
        console.error(error);
        alert("Registration Failed: " + error.message);
        throw error;
    }
}

// ===============================
// 🚪 LOGOUT FUNCTION
// ===============================
export async function logoutAdmin() {
    try {
        await signOut(auth);
        sessionStorage.removeItem('isAdmin');
        alert("Logged Out");
        window.location.href = "login.html";
    } catch (error) {
        console.error(error);
    }
}

// ===============================
// ➕ ADD MENU FUNCTION
// ===============================
export async function addMenu(messName, lunch, dinner, location, availability) {
    try {
        await addDoc(collection(db, "menus"), {
            mess_name: messName,
            lunch_menu: lunch,
            dinner_menu: dinner,
            location: location,
            availability: availability,
            created_at: serverTimestamp()
        });
        alert("Menu Added Successfully!");
    } catch (error) {
        console.error(error);
        alert("Error adding menu");
    }
}

// ===============================
// 📥 LOAD MENUS FUNCTION
// ===============================
export async function loadMenus() {
    try {
        const querySnapshot = await getDocs(collection(db, "menus"));
        const menus = [];
        querySnapshot.forEach((docSnap) => {
            menus.push(docSnap.data());
        });
        return menus;
    } catch (error) {
        console.error(error);
        return [];
    }
}

// ===============================
// ⭐ SUBMIT RATING FUNCTION
// ===============================
export async function submitRating(messName, ratingValue) {
    try {
        if (ratingValue < 1 || ratingValue > 5) {
            throw new Error("Rating must be between 1 and 5");
        }
        await addDoc(collection(db, "ratings"), {
            mess_name: messName,
            rating: ratingValue,
            timestamp: serverTimestamp()
        });
        return { success: true };
    } catch (error) {
        console.error("Error submitting rating:", error);
        return { success: false, error: error.message };
    }
}

// ===============================
// 📊 GET RATINGS FOR A MESS
// ===============================
export async function getRatingsForMess(messName) {
    try {
        const q = query(
            collection(db, "ratings"),
            where("mess_name", "==", messName)
        );
        const snapshot = await getDocs(q);
        const ratings = [];
        snapshot.forEach((docSnap) => {
            ratings.push({ id: docSnap.id, ...docSnap.data() });
        });
        return ratings;
    } catch (error) {
        console.error("Error fetching ratings for", messName, error);
        return [];
    }
}

// ===============================
// 📊 GET ALL RATINGS (BULK)
// ===============================
export async function getAllRatings() {
    try {
        const snapshot = await getDocs(collection(db, "ratings"));
        const ratingsMap = new Map();

        snapshot.forEach((docSnap) => {
            const data = docSnap.data();
            const name = data.mess_name;
            if (!ratingsMap.has(name)) {
                ratingsMap.set(name, { total: 0, count: 0 });
            }
            const entry = ratingsMap.get(name);
            entry.total += data.rating;
            entry.count += 1;
        });

        // Convert totals to averages
        const result = new Map();
        ratingsMap.forEach((val, key) => {
            result.set(key, {
                average: Math.round((val.total / val.count) * 10) / 10,
                count: val.count
            });
        });

        return result;
    } catch (error) {
        console.error("Error fetching all ratings:", error);
        return new Map();
    }
}

// Export Firebase instances and helpers for use in other modules
export { db, auth, collection, addDoc, getDocs, doc, getDoc, updateDoc, deleteDoc, setDoc, serverTimestamp, query, where, orderBy };

console.log("🔥 Firebase Connected Successfully (Modular SDK)");
