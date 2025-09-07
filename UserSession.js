import AsyncStorage from '@react-native-async-storage/async-storage';

let UID = null;
let ID_TOKEN = null;

/** UID Functions */
export async function setUID(uid) {
  UID = uid;
  await AsyncStorage.setItem('UID', uid);
}

export async function getUID() {
  if (UID) return UID;
  try {
    const stored = await AsyncStorage.getItem('UID');
    UID = stored;
    return stored;
  } catch {
    return null;
  }
}

export async function clearUID() {
  UID = null;
  await AsyncStorage.removeItem('UID');
}

/** ID Token Functions */
export async function setIDToken(token) {
  ID_TOKEN = token;
  await AsyncStorage.setItem('ID_TOKEN', token);
}

export async function getIDToken() {
  if (ID_TOKEN) return ID_TOKEN;
  try {
    const stored = await AsyncStorage.getItem('ID_TOKEN');
    ID_TOKEN = stored;
    return stored;
  } catch {
    return null;
  }
}

/** Role Functions */
export async function setRole(role) {
  await AsyncStorage.setItem('ROLE', role); // role is a string: 'creator', 'requester', or 'both'
}

export async function getRole() {
  try {
    return await AsyncStorage.getItem('ROLE');
  } catch {
    return null;
  }
}

export async function clearRole() {
  await AsyncStorage.removeItem('ROLE');
}

/** Clear entire session */
export async function clearSession() {
  UID = null;
  ID_TOKEN = null;
  await AsyncStorage.multiRemove(['UID', 'ID_TOKEN', 'ROLE']);
}
