const db = wx.cloud.database();

Page({
  data: {
    nickname: '',
    avatarUrl: '',
    signature: '',
    registerTime: ''
  },

  onLoad() {
    this.loadProfile();
  },

  async loadProfile() {
    const openid = wx.getStorageSync('openid');
    const res = await db.collection('users').where({ openid }).get();
    if (res.data.length > 0) {
      const user = res.data[0];
      let registerTime = '';
      if (user.createTime) {
        if (typeof user.createTime === 'string') {
          registerTime = user.createTime.slice(0, 10);
        } else if (user.createTime instanceof Date) {
          registerTime = user.createTime.toISOString().slice(0, 10);
        }
      }
      this.setData({
        nickname: user.nickname || '',
        avatarUrl: user.avatarUrl || '',
        signature: user.signature || '',
        registerTime
      });
    }
  },

  onInput(e) {
    this.setData({ [e.currentTarget.dataset.field]: e.detail.value });
  },

  changeAvatar() {
    wx.chooseImage({
      count: 1,
      success: res => {
        wx.cloud.uploadFile({
          cloudPath: 'avatar/' + Date.now() + '.png',
          filePath: res.tempFilePaths[0],
          success: uploadRes => this.setData({ avatarUrl: uploadRes.fileID })
        });
      }
    });
  },

  async saveProfile() {
    if (!this.data.nickname.trim()) return;
    const openid = wx.getStorageSync('openid');
    await db.collection('users').where({ openid }).update({
      data: {
        nickname: this.data.nickname,
        avatarUrl: this.data.avatarUrl,
        signature: this.data.signature
      }
    });
    wx.showToast({ title: '已更新' });
    setTimeout(() => wx.navigateBack(), 1000);
  }
});