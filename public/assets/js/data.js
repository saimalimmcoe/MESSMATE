// ES Module — imports Firestore from the central firebase.js module
import { db, collection, getDocs } from '../../firebase.js';
import { getAllRatings } from '../../firebase.js';

// Default mock data for Pune locations
const defaultMesses = [
  {
    id: 'm1',
    name: 'Annapurna Dining Hall',
    location: 'Kothrud',
    rating: 4.5,
    type: 'Veg',
    availability: 'Available',
    lat: 18.5074,
    lng: 73.8197,
    image: 'https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&q=80&w=800',
    lunch: 'Roti, Dal Tadka, Paneer Masala, Jeera Rice, Gulab Jamun',
    dinner: 'Bhakri, Pithla, Thecha, Rice, Buttermilk'
  },
  {
    id: 'm2',
    name: "Student's Corner Mess",
    location: 'Viman Nagar',
    rating: 4.2,
    type: 'Non-Veg',
    availability: 'Limited',
    lat: 18.5679,
    lng: 73.9143,
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&q=80&w=800',
    lunch: 'Chapati, Chicken Curry, Rice, Salad',
    dinner: 'Bhurji Pav, Egg Curry, Rice'
  },
  {
    id: 'm3',
    name: 'Shivneri Thali',
    location: 'Hinjewadi',
    rating: 4.7,
    type: 'Veg',
    availability: 'Sold Out',
    lat: 18.5913,
    lng: 73.7389,
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=800',
    lunch: 'Puri, Shrikhand, Aloo Sabzi, Dal, Rice',
    dinner: 'Roti, Mixed Veg, Dal Fry, Rice'
  },
  {
    id: 'm4',
    name: 'Katraj Grand Mess',
    location: 'Katraj',
    rating: 4.0,
    type: 'Veg',
    availability: 'Available',
    lat: 18.4529,
    lng: 73.8580,
    image: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&q=80&w=800',
    lunch: 'Chapati, Rajma, Jeera Rice, Curd',
    dinner: 'Roti, Palak Paneer, Dal, Rice'
  },
  {
    id: 'm5',
    name: 'Deccan Delis',
    location: 'Deccan Gymkhana',
    rating: 4.8,
    type: 'Veg & Non-Veg',
    availability: 'Available',
    lat: 18.5156,
    lng: 73.8415,
    image: 'https://images.unsplash.com/photo-1628294895950-9805252327bc?auto=format&fit=crop&q=80&w=800',
    lunch: 'Chicken Malvani, Bhakri, Rice, Sol Kadhi',
    dinner: 'Mutton Thali, Roti, Rice'
  }
];

/**
 * Normalize a Firestore document into the same shape as defaultMesses.
 * Firestore docs use mess_name/lunch_menu/dinner_menu; defaultMesses use name/lunch/dinner.
 */
function normalizeFirestoreMess(d) {
  return {
    id: d.id || d._firestoreId || ('fb_' + Date.now() + Math.random()),
    name: d.mess_name || d.name || 'Unnamed Mess',
    location: d.location || '',
    rating: d.rating || 4.0,
    type: d.type || 'Veg',
    availability: d.availability || 'Available',
    lat: d.lat || 18.5204,
    lng: d.lng || 73.8567,
    image: d.image || 'https://images.unsplash.com/photo-1544148103-0773bf10d330?auto=format&fit=crop&q=80&w=800',
    lunch: d.lunch_menu || d.lunch || 'Menu not available',
    dinner: d.dinner_menu || d.dinner || 'Menu not available',
    _source: 'firestore'
  };
}

/**
 * Fetch messes from Firestore, merge with defaults, enrich with ratings, and return unified array.
 * This is async — callers must await it.
 */
export async function getMesses() {
  // Start with defaults
  let allMesses = [...defaultMesses];

  try {
    const querySnapshot = await getDocs(collection(db, "menus"));
    const firestoreMesses = [];
    querySnapshot.forEach((docSnap) => {
      const normalized = normalizeFirestoreMess({ _firestoreId: docSnap.id, ...docSnap.data() });
      // Use the Firestore doc ID as the mess id
      normalized.id = docSnap.id;
      firestoreMesses.push(normalized);
    });

    // Merge: add Firestore messes that don't duplicate a default
    firestoreMesses.forEach(fbMess => {
      const isDuplicate = allMesses.some(m =>
        m.name.toLowerCase() === fbMess.name.toLowerCase() &&
        m.location.toLowerCase() === fbMess.location.toLowerCase()
      );
      if (!isDuplicate) {
        allMesses.push(fbMess);
      }
    });
  } catch (error) {
    console.warn("Could not fetch from Firestore, using defaults only:", error);
  }

  // Enrich with dynamic ratings from the ratings collection
  try {
    const ratingsMap = await getAllRatings();
    allMesses = allMesses.map(mess => {
      const ratingData = ratingsMap.get(mess.name);
      if (ratingData) {
        mess.ratingAvg = ratingData.average;
        mess.ratingCount = ratingData.count;
      } else {
        // Fallback: use the hardcoded default rating
        mess.ratingAvg = mess.rating || 0;
        mess.ratingCount = 0;
      }
      return mess;
    });
  } catch (error) {
    console.warn("Could not fetch ratings, using defaults:", error);
    allMesses = allMesses.map(mess => {
      mess.ratingAvg = mess.rating || 0;
      mess.ratingCount = 0;
      return mess;
    });
  }

  return allMesses;
}

/**
 * Synchronous fallback — returns only the hardcoded defaults.
 */
export function getDefaultMesses() {
  return [...defaultMesses];
}
