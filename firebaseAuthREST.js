/*Handles REST-based sign-up and login using API key*/


import axios from 'axios';

const FIREBASE_API_KEY = 'AIzaSyDLoaqEosv28YBP8O-X-mtIwHehRCFo02w';

// ✅ Sign up new user
export async function signupUser(email, password) {
  const response = await axios.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${FIREBASE_API_KEY}`,
    {
      email,
      password,
      returnSecureToken: true,
    }
  );

  return response.data; // includes localId (uid), idToken, etc.
}

// ✅ Log in existing user
export async function loginUser(email, password) {
  const response = await axios.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${FIREBASE_API_KEY}`,
    {
      email,
      password,
      returnSecureToken: true,
    }
  );

  return response.data; // includes localId (uid), idToken, etc.
}

// ✅ Send password reset email
export async function sendPasswordReset(email) {
  const response = await axios.post(
    `https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${FIREBASE_API_KEY}`,
    {
      requestType: 'PASSWORD_RESET',
      email,
    }
  );

  return response.data; // returns { email: string }
}

// ✅ Delete user account using ID token
export async function deleteAccount(idToken) {
  try {
    const response = await axios.post(
      `https://identitytoolkit.googleapis.com/v1/accounts:delete?key=${FIREBASE_API_KEY}`,
      {
        idToken,
      }
    );

    return response.data; // Will be empty if successful
  } catch (error) {
    console.error("❌ Failed to delete account:", error.response?.data || error.message);
    throw error;
  }
}
