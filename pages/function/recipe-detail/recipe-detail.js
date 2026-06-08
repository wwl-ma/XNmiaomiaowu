const db = wx.cloud.database();
Page({
  data: { detail: {} },
  onLoad(options) {
    if (options.id) this.loadDetail(options.id);
  },
  onShow() {
    const cartBar = this.selectComponent('#cartBar');
    if (cartBar) cartBar.refresh();
  },
  async loadDetail(id) {
    const res = await db.collection('recipes').doc(id).get();
    const recipe = res.data;
    if (recipe.categoryId) {
      const catRes = await db.collection('recipe_category').doc(recipe.categoryId).get();
      recipe.categoryName = catRes.data ? catRes.data.name : '';
    }
    if (recipe.storeId) {
      const storeRes = await db.collection('dining_stores').doc(recipe.storeId).get();
      if (storeRes.data) {
        recipe.storeName = storeRes.data.storeName;
        recipe.storeBrand = storeRes.data.brand;
        recipe.storeAddress = storeRes.data.address;
      }
    }
    this.setData({ detail: recipe });
  },
  addToTemp() {
    const { detail } = this.data;
    const { addToTempCart } = require('../../../utils/cart');
    addToTempCart({ id: detail._id, name: detail.name, imageUrl: detail.imageUrl, categoryName: detail.categoryName });
    wx.showToast({ title: '已加入暂存' });
    this.selectComponent('#cartBar').refresh();
  }
});