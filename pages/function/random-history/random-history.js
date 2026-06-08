Page({
  data: {
    historyList: []
  },

  onLoad() {
    this.loadHistory();
  },

  // 加载历史记录（通过云函数 recipeService）
  async loadHistory() {
    try {
      const res = await wx.cloud.callFunction({
        name: 'recipeService',
        data: { action: 'randomHistory' }
      });
      if (res.result && res.result.data) {
        this.setData({ historyList: res.result.data });
      } else {
        this.setData({ historyList: [] });
      }
    } catch (err) {
      console.error('加载历史记录失败', err);
      wx.showToast({ title: '加载失败', icon: 'none' });
    }
  },

  // 删除单条记录（调用 historyManager 云函数）
  async deleteRecord(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条随机记录吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const cfRes = await wx.cloud.callFunction({
              name: 'historyManager',
              data: { action: 'delete', id }
            });
            if (cfRes.result && cfRes.result.success) {
              wx.showToast({ title: '已删除', icon: 'success' });
              this.loadHistory();
            } else {
              wx.showToast({ title: '删除失败', icon: 'none' });
            }
          } catch (err) {
            console.error('删除失败', err);
            wx.showToast({ title: '删除失败', icon: 'none' });
          }
        }
      }
    });
  },

  // 清空全部历史（调用 historyManager 云函数）
  clearAll() {
    wx.showModal({
      title: '清空全部历史',
      content: '确定要删除所有随机历史记录吗？此操作不可恢复。',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '清空中...' });
          try {
            const cfRes = await wx.cloud.callFunction({
              name: 'historyManager',
              data: { action: 'clearAll' }
            });
            if (cfRes.result && cfRes.result.cleared !== undefined) {
              wx.hideLoading();
              wx.showToast({ title: `已清空 ${cfRes.result.cleared} 条记录`, icon: 'success' });
              this.loadHistory();
            } else {
              wx.hideLoading();
              wx.showToast({ title: '清空失败', icon: 'none' });
            }
          } catch (err) {
            wx.hideLoading();
            console.error('清空失败', err);
            wx.showToast({ title: '清空失败', icon: 'none' });
          }
        }
      }
    });
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (id) {
      wx.navigateTo({ url: '/pages/function/recipe-detail/recipe-detail?id=' + id });
    }
  }
});