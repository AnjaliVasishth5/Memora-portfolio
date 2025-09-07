
/* Sets up and exports Firestore (db) */



import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// ✅ Your Firebase project config
const firebaseConfig = {
  apiKey: "AIzaSyDLoaqEosv28YBP8O-X-mtIwHehRCFo02w",
  authDomain: "video-memory-app-fc80c.firebaseapp.com",
  projectId: "video-memory-app-fc80c",
  storageBucket: "video-memory-app-fc80c.appspot.com",
  messagingSenderId: "84901563633",
  appId: "1:84901563633:web:d81a36e2e484692a6eed50",
};

// ✅ Safely initialize once
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// ✅ Firestore still works normally
export const db = getFirestore(app);
export const storage = getStorage(app); 




















// // firebase.js
// import { initializeApp, getApps, getApp } from 'firebase/app';
// import { getAuth } from 'firebase/auth';
// import { getFirestore } from 'firebase/firestore';

// const firebaseConfig = {
//  apiKey: "AIzaSyDLoaqEosv28YBP8O-X-mtIwHehRCFo02w",
//   authDomain: "video-memory-app-fc80c.firebaseapp.com",
//   projectId: "video-memory-app-fc80c",
//   storageBucket: "video-memory-app-fc80c.appspot.com",
//   messagingSenderId: "84901563633",
//   appId: "1:84901563633:web:d81a36e2e484692a6eed50"
// };

// const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// // ✅ DO NOT call getAuth(app) here in Expo Go

// export const getFirebaseApp = () => app;
// export const db = getFirestore(app);





















// // firebase.js
// import { initializeApp, getApps, getApp } from 'firebase/app';
// // import {
// //   initializeAuth,
// //   getAuth,
// //   getReactNativePersistence,
// // } from 'firebase/auth';
// import { getAuth } from 'firebase/auth';

// import { getFirestore } from 'firebase/firestore';
// import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// // ✅ Only initialize the app once
// const firebaseConfig = {
//   apiKey: "AIzaSyDLoaqEosv28YBP8O-X-mtIwHehRCFo02w",
//   authDomain: "video-memory-app-fc80c.firebaseapp.com",
//   projectId: "video-memory-app-fc80c",
//   storageBucket: "video-memory-app-fc80c.firebasestorage.app",
//   messagingSenderId: "84901563633",
//   appId: "1:84901563633:web:d81a36e2e484692a6eed50",
  
// };

// const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
// const auth = getAuth(app);
// const db = getFirestore(app);


// // ✅ Lazy and safe auth initialization
// // let _auth;
// // export const getSafeAuth = () => {
// //   if (!_auth) {
// //     console.log("⚙️  Initializing auth with AsyncStorage...");
// //     try {
// //       _auth = initializeAuth(app, {
// //         persistence: getReactNativePersistence(ReactNativeAsyncStorage),
// //       });
// //       console.log("✅ Auth initialized with AsyncStorage persistence");
// //     } catch (error) {
// //       _auth = getAuth(app);
// //       console.warn("⚠️ Falling back to memory persistence");
// //     }
// //   }
// //   return _auth;
// // };

// // ✅ Firestore (safe at top level)
// // export const db = getFirestore(app);
// export { auth, db };
