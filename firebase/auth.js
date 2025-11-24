// firebase/auth.js
import { auth } from './config.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from 'firebase/auth';

/**
 * signUpUser(email, password)
 * Creates a new user account with email/password.
 * Returns the user object on success, throws an Error on failure.
 */
export async function signUpUser(email, password) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    // userCredential.user contains uid, email, etc.
    return userCredential.user;
  } catch (error) {
    // Re-throw the error so UI can show error.message
    throw error;
  }
}

/**
 * signInUser(email, password)
 * Signs in an existing user.
 * Returns the user object on success, throws an Error on failure.
 */
export async function signInUser(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (error) {
    throw error;
  }
}

/**
 * signOutUser()
 * Signs out the currently authenticated user.
 */
export async function signOutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
}