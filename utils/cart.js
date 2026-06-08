const CART_KEY = 'my_cart';
const TEMP_CART_KEY = 'temp_cart';

function getCart() {
  return wx.getStorageSync(CART_KEY) || [];
}
function setCart(cart) {
  wx.setStorageSync(CART_KEY, cart);
}
function addToCart(recipe) {
  const cart = getCart();
  const exists = cart.find(item => item.id === recipe.id);
  if (!exists) {
    cart.push({ id: recipe.id, name: recipe.name, imageUrl: recipe.imageUrl || '', categoryName: recipe.categoryName || '' });
    setCart(cart);
    return true;
  }
  return false;
}
function removeFromCart(recipeId) {
  let cart = getCart();
  cart = cart.filter(item => item.id !== recipeId);
  setCart(cart);
}
function clearCart() {
  wx.removeStorageSync(CART_KEY);
}
function getTempCart() {
  return wx.getStorageSync(TEMP_CART_KEY) || [];
}
function addToTempCart(recipe) {
  const temp = getTempCart();
  const exists = temp.find(item => item.id === recipe.id);
  if (!exists) {
    temp.push({ id: recipe.id, name: recipe.name, imageUrl: recipe.imageUrl || '', categoryName: recipe.categoryName || '' });
    wx.setStorageSync(TEMP_CART_KEY, temp);
    return true;
  }
  return false;
}
function removeFromTempCart(recipeId) {
  let temp = getTempCart();
  temp = temp.filter(item => item.id !== recipeId);
  wx.setStorageSync(TEMP_CART_KEY, temp);
}
function commitCart() {
  const temp = getTempCart();
  const cart = getCart();
  temp.forEach(item => {
    if (!cart.find(c => c.id === item.id)) {
      cart.push(item);
    }
  });
  setCart(cart);
  wx.removeStorageSync(TEMP_CART_KEY);
}
function clearTempCart() {
  wx.removeStorageSync(TEMP_CART_KEY);
}

module.exports = { getCart, addToCart, removeFromCart, clearCart, getTempCart, addToTempCart, removeFromTempCart, commitCart, clearTempCart };