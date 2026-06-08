const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    recipeList: [],
    loading: false
  },

  onLoad() {
    this.loadData();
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
        wx.showToast({ title: '登录失败，请重试', icon: 'none' });
      }
    }
    return openid || '';
  },

  async loadData() {
    this.setData({ loading: true });
    const openid = await this.getOpenid();
    if (!openid) {
      this.setData({ loading: false });
      return;
    }

    try {
      const res = await db.collection('recipes')
        .where(_.and([
          { isPublic: false },
          _.or([{ openid }, { _openid: openid }])
        ]))
        .orderBy('createTime', 'desc')
        .get();
      this.setData({ recipeList: res.data });
    } catch (err) {
      console.error('加载我的上传失败', err);
    } finally {
      this.setData({ loading: false });
    }
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    if (id) {
      wx.navigateTo({ url: '/pages/function/recipe-detail/recipe-detail?id=' + id });
    }
  },

  // 删除菜谱（调用云函数，解决权限问题）
  deleteItem(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '删除后不可恢复，确定删除吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '删除中...' });
            const result = await wx.cloud.callFunction({
              name: 'recipeService',
              data: {
                action: 'deleteRecipe',
                id: id
              }
            });
            wx.hideLoading();
            if (result.result && result.result.success) {
              wx.showToast({ title: '已删除', icon: 'success' });
              this.loadData();
            } else {
              wx.showToast({ title: '删除失败', icon: 'none' });
            }
          } catch (err) {
            wx.hideLoading();
            console.error('删除失败', err);
            wx.showToast({ title: '删除失败', icon: 'none' });
          }
        }
      }
    });
  }
});