// src/services/storage.js
import * as SecureStore from 'expo-secure-store';

export const storeToken = async (token) => {
  await SecureStore.setItemAsync('userToken', token);
};

export const getToken = async () => {
  return await SecureStore.getItemAsync('userToken');
};

export const removeToken = async () => {
  await SecureStore.deleteItemAsync('userToken');
};

export const storeUser = async (user) => {
  await SecureStore.setItemAsync('user', JSON.stringify(user));
};

export const getUser = async () => {
  const user = await SecureStore.getItemAsync('user');
  return user ? JSON.parse(user) : null;
};

export const removeUser = async () => {
  await SecureStore.deleteItemAsync('user');
};

export const clearAll = async () => {
  await removeToken();
  await removeUser();
};