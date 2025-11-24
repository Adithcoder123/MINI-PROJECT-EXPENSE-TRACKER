// firebase/firestore.js
import { 
  collection, 
  addDoc, 
  getDocs,        // ✅ add this
  deleteDoc, 
  doc, 
  updateDoc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, auth } from './config';

// ✅ Add a new expense
export async function addExpense(expenseData) {
  const userId = auth.currentUser?.uid;
  if (!userId) throw new Error('User not authenticated');
  
  const expensesRef = collection(db, 'users', userId, 'expenses');
  await addDoc(expensesRef, {
    ...expenseData,
    createdAt: serverTimestamp(),
  });
}

// ✅ Get all expenses once (optional fallback)
export async function getExpenses() {
  const userId = auth.currentUser?.uid;
  if (!userId) throw new Error('User not authenticated');

  const expensesRef = collection(db, 'users', userId, 'expenses');
  const q = query(expensesRef, orderBy('date', 'desc'));
  const snapshot = await getDocs(q);

  return snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data(),
  }));
}

// ✅ Listen to expenses in realtime
export function listenToExpenses(callback) {
  const userId = auth.currentUser?.uid;
  if (!userId) throw new Error('User not authenticated');

  const expensesRef = collection(db, 'users', userId, 'expenses');
  const q = query(expensesRef, orderBy('date', 'desc'));

  // Real-time listener
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const expenses = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));
    callback(expenses);
  });

  return unsubscribe; // Return to allow cleanup
}

// ✅ Update an expense
export async function updateExpense(expenseId, updatedData) {
  const userId = auth.currentUser?.uid;
  if (!userId) throw new Error('User not authenticated');

  const expenseRef = doc(db, 'users', userId, 'expenses', expenseId);
  await updateDoc(expenseRef, {
    ...updatedData,
    updatedAt: serverTimestamp(),
  });
}

// ✅ Delete an expense
export async function deleteExpense(expenseId) {
  const userId = auth.currentUser?.uid;
  if (!userId) throw new Error('User not authenticated');

  const expenseRef = doc(db, 'users', userId, 'expenses', expenseId);
  await deleteDoc(expenseRef);
}