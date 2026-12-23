
  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyBDtbrFrB5NQ-8uMIQe2YUoBAoxNx6rA_U",
    authDomain: "ela45547-cell-crimson-lotus.firebaseapp.com",
    projectId: "ela45547-cell-crimson-lotus",
    storageBucket: "ela45547-cell-crimson-lotus.firebasestorage.app",
    messagingSenderId: "926832399610",
    appId: "1:926832399610:web:d1cf3f7ada8e379498a543"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
import { getFirestore } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

export const db = getFirestore(app);