const { addToTempCart } = require('../../../utils/cart');

Page({
  data: {
    type: 0,
    count: 3,
    maxCount: 10,
    resultList: []
  },
  onShow() {
    const cartBar = this.selectComponent('#cartBar');
    if (cartBar) cartBar.refresh();
  },
  switchType(e) {
    const type = Number(e.currentTarget.dataset.type);
    this.setData({ type, maxCount: type === 0 ? 10 : 5, count: 3, resultList: [] });
  },
  decrease() {
    if (this.data.count > 1) this.setData({ count: this.data.count - 1, resultList: [] });
  },
  increase() {
    if (this.data.count < this.data.maxCount) this.setData({ count: this.data.count + 1, resultList: [] });
  },
  generate() {
    wx.showLoading({ title: '随机中...' });
    wx.cloud.callFunction({
      name: 'recipeService',
      data: { action: 'random', type: this.data.type, count: this.data.count }
    }).then(res => {
      wx.hideLoading();
      const result = res.result;
      if (result.error) {
        wx.showToast({ title: result.error, icon: 'none' });
      } else if (result.data && result.data.length > 0) {
        this.setData({ resultList: result.data });
      } else {
        wx.showToast({ title: '暂无可用菜谱', icon: 'none' });
      }
    }).catch(err => {
      wx.hideLoading();
      console.error('随机失败', err);
      wx.showToast({ title: '请求失败，请重试', icon: 'none' });
    });
  },
  goDetail(e) {
    wx.navigateTo({ url: '/pages/function/recipe-detail/recipe-detail?id=' + e.currentTarget.dataset.id });
  },
  addToTemp(e) {
    const item = e.currentTarget.dataset.item;
    if (item) {
      addToTempCart({
        id: item._id,            // 关键：将 _id 映射为 id
        name: item.name,
        imageUrl: item.imageUrl || '',
        categoryName: item.categoryName || ''
      });
      wx.showToast({ title: '已加入暂存' });
      const cartBar = this.selectComponent('#cartBar');
      if (cartBar) cartBar.refresh();
    }
  },
  goHistory() {
    wx.navigateTo({ url: '/pages/function/random-history/random-history' });
  }
});