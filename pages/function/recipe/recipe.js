const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    categories: [],
    currentCategoryId: '',
    recipeList: [],
    pageSize: 10,
    hasMore: true,
    loading: false
  },
  onLoad() {
    this.loadCategories();
    this.loadRecipes();
  },
  onShow() {
    const cartBar = this.selectComponent('#cartBar');
    if (cartBar) cartBar.refresh();
  },
  async loadCategories() {
    const res = await db.collection('recipe_category').get();
    this.setData({ categories: res.data });
  },
  // 获取当前用户的 openid
  async getOpenid() {
    let openid = wx.getStorageSync('openid');
    if (!openid) {
      try {
        const res = await wx.cloud.callFunction({ name: 'login' });
        openid = res.result.openid;
        wx.setStorageSync('openid', openid);
      } catch (e) {
        console.error('获取 openid 失败', e);
      }
    }
    return openid || '';
  },
  async loadRecipes() {
    if (this.data.loading || !this.data.hasMore) return;
    this.setData({ loading: true });
    const { currentCategoryId, recipeList, pageSize } = this.data;
    const openid = await this.getOpenid();
    
    const conditions = [{ isPublic: true }];
    if (openid) {
      conditions.push({ _openid: openid, isPublic: false });
    }
    let query = db.collection('recipes').where(_.or(conditions));
    if (currentCategoryId) {
      query = query.where({ categoryId: currentCategoryId });
    }
    const res = await query.skip(recipeList.length).limit(pageSize).get();
    const newList = res.data;
    this.setData({
      recipeList: recipeList.concat(newList),
      hasMore: newList.length === pageSize,
      loading: false
    });
  },
  onCategoryTap(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({ currentCategoryId: id, recipeList: [], hasMore: true }, () => this.loadRecipes());
  },
  onReachBottom() { this.loadRecipes(); },
  onRecipeTap(e) { wx.navigateTo({ url: '/pages/function/recipe-detail/recipe-detail?id=' + e.currentTarget.dataset.id }); },
  addToTemp(e) {
    const item = e.currentTarget.dataset.item;
    if (item) {
      const { addToTempCart } = require('../../../utils/cart');
      addToTempCart({
        id: item._id,
        name: item.name,
        imageUrl: item.imageUrl || '',
        categoryName: item.categoryName || ''
      });
      wx.showToast({ title: '已加入暂存' });
      const cartBar = this.selectComponent('#cartBar');
      if (cartBar) cartBar.refresh();
    }
  }
});