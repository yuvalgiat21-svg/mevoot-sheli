/* החיבור לפרויקט הקיים בגוגל, אותה כניסה כמו בשאר המערכות. הערכים כאן מזהים ציבוריים ולא סוד: ההגנה היא בכללי ההרשאות.
   כתובת שמסתיימת ב-?demo פותחת הדגמה עם נתונים מומצאים, בלי חיבור. */
const FIREBASE = /[?&]demo/.test(location.search) ? null : {
  apiKey: "AIzaSyDytvmAX1Sm8KEKINOreUeRutDbnxinVXA",
  authDomain: "yudbet-almog.firebaseapp.com",
  databaseURL: "https://yudbet-almog-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "yudbet-almog",
  storageBucket: "yudbet-almog.firebasestorage.app",
  messagingSenderId: "933488998542",
  appId: "1:933488998542:web:c3a36396573c808ba071df",
};
