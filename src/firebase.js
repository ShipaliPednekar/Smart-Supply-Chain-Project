import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyBmpNzlb-AbYedxPvkLprDO6FX_i46pibk",
  authDomain: "smart-supply-chain-a2ed1.firebaseapp.com",
  databaseURL: "https://smart-supply-chain-a2ed1-default-rtdb.firebaseio.com",
  projectId: "smart-supply-chain-a2ed1",
  storageBucket: "smart-supply-chain-a2ed1.appspot.com",
  messagingSenderId: "1001905189593",
  appId: "1:1001905189593:web:24ca53b1af3e00128584c8"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export { db };
