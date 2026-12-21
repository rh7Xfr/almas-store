// إعدادات Firebase لموقع شركة الماس (هاي قيم عامة وآمنة تنحط بالموقع)
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCDIVfLST2dBZhFbFih2i2G_95eYQhgadE",
  authDomain: "almas-store-60fb6.firebaseapp.com",
  projectId: "almas-store-60fb6",
  storageBucket: "almas-store-60fb6.firebasestorage.app",
  messagingSenderId: "543864077796",
  appId: "1:543864077796:web:e84fc86eabe5b183ba9bf1"
};

// المالكين: يدخلون اللوحة ويضيفون ويحذفون المشرفين (لازم تنضاف هم بقواعد Firestore)
export const OWNERS = ["mhmdaldstwr1@gmail.com", "mhmdaldstwr8@gmail.com"];
export const ADMINS = OWNERS;

export const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";
