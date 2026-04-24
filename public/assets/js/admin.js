// ES Module — Admin Panel Logic
// Fetches ALL data from Firebase Firestore "menus" collection.
// No dependency on data.js or static dummy data.
import {
    db, collection, addDoc, getDocs, doc, getDoc, updateDoc, deleteDoc, serverTimestamp, logoutAdmin
} from '../../firebase.js';

// ===============================
// 🚪 LOGOUT
// ===============================
document.getElementById('logoutBtn').addEventListener('click', async () => {
    try {
        await logoutAdmin();
    } catch (error) {
        sessionStorage.removeItem('isAdmin');
        window.location.href = 'login.html';
    }
});

// ===============================
// 📋 FETCH & RENDER TABLE FROM FIRESTORE
// ===============================
async function loadAndRenderTable() {
    const tbody = document.getElementById('adminTableBody');
    tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:2rem;">Loading from Firebase...</td></tr>';

    try {
        // Fetch ALL documents from Firestore "menus" collection
        const querySnapshot = await getDocs(collection(db, "menus"));
        const messes = [];
        querySnapshot.forEach((docSnap) => {
            // Include doc.id so we can edit/delete later
            messes.push({ id: docSnap.id, ...docSnap.data() });
        });

        console.log(`📋 Loaded ${messes.length} messes from Firestore`);

        if (messes.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:2rem; color: var(--text-secondary);">No messes added yet. Use the form to add one!</td></tr>';
            return;
        }

        // Render each Firestore document as a table row
        tbody.innerHTML = messes.map(mess => {
            const badgeClass = getAvailabilityBadgeClass(mess.availability || 'Available');
            return `
            <tr>
                <td><strong>${mess.mess_name || ''}</strong></td>
                <td>${mess.location || ''}</td>
                <td><span class="badge ${badgeClass}">${mess.availability || ''}</span></td>
                <td>
                    <button class="action-btn" onclick="editMess('${mess.id}')">✏️ Edit</button>
                    <button class="action-btn" onclick="deleteMess('${mess.id}')" style="color: #ff6b6b;">🗑️ Delete</button>
                </td>
            </tr>
        `}).join('');
    } catch (error) {
        console.error("Error loading messes from Firestore:", error);
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:2rem; color: #ff6b6b;">Error loading data. Check Firebase connection.</td></tr>';
    }
}

// ===============================
// ✏️ EDIT MESS (load Firestore doc into form)
// ===============================
window.editMess = async function (id) {
    try {
        const docSnap = await getDoc(doc(db, "menus", id));
        if (!docSnap.exists()) {
            alert("Mess not found in database.");
            return;
        }

        const mess = docSnap.data();
        document.getElementById('formTitle').innerText = `Edit: ${mess.mess_name || 'Unnamed'}`;
        document.getElementById('messId').value = id;
        document.getElementById('name').value = mess.mess_name || '';
        document.getElementById('location').value = mess.location || '';
        document.getElementById('availability').value = mess.availability || 'Available';
        document.getElementById('lunch').value = mess.lunch_menu || '';
        document.getElementById('dinner').value = mess.dinner_menu || '';

        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        console.error("Error loading mess for edit:", error);
        alert("Error loading mess data.");
    }
};

// ===============================
// 🗑️ DELETE MESS
// ===============================
window.deleteMess = async function (id) {
    if (!confirm("Are you sure you want to delete this mess?")) return;

    try {
        await deleteDoc(doc(db, "menus", id));
        alert("Mess deleted successfully!");
        // Refresh the table immediately
        loadAndRenderTable();
    } catch (error) {
        console.error("Error deleting mess:", error);
        alert("Error deleting mess.");
    }
};

// ===============================
// 🔄 RESET FORM
// ===============================
function resetForm() {
    document.getElementById('adminForm').reset();
    document.getElementById('messId').value = '';
    document.getElementById('formTitle').innerText = 'Add New Mess';
}
window.resetForm = resetForm;

// Cancel button
document.getElementById('cancelBtn').addEventListener('click', resetForm);

// ===============================
// 💾 FORM SUBMIT — Add or Update in Firestore
// ===============================
document.getElementById('adminForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = document.getElementById('messId').value;
    const messName = document.getElementById('name').value.trim();
    const locationVal = document.getElementById('location').value.trim();
    const availabilityVal = document.getElementById('availability').value;
    const lunchVal = document.getElementById('lunch').value.trim();
    const dinnerVal = document.getElementById('dinner').value.trim();

    // Validate — do not store empty values
    if (!messName || !locationVal || !lunchVal || !dinnerVal) {
        alert("Please fill in all fields before submitting.");
        return;
    }

    // Map form inputs → Firestore fields
    const data = {
        mess_name: messName,          // Input #name → mess_name
        location: locationVal,         // Input #location → location
        availability: availabilityVal, // Input #availability → availability
        lunch_menu: lunchVal,          // Input #lunch → lunch_menu
        dinner_menu: dinnerVal,        // Input #dinner → dinner_menu
        updated_at: serverTimestamp()
    };

    try {
        if (id) {
            // UPDATE existing Firestore document
            await updateDoc(doc(db, "menus", id), data);
            alert('Mess updated successfully!');
        } else {
            // CREATE new Firestore document
            data.created_at = serverTimestamp();
            await addDoc(collection(db, "menus"), data);
            alert('New mess added to database!');
        }

        // Reset form and refresh table with latest Firestore data
        resetForm();
        loadAndRenderTable();
    } catch (error) {
        console.error("Error saving mess:", error);
        alert("Error saving: " + error.message);
    }
});

// ===============================
// 🚀 INITIAL LOAD — Fetch Firestore data on page load
// ===============================
loadAndRenderTable();
