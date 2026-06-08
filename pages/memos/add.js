const db = wx.cloud.database();

Page({
  data: {
    memoId: '',   // 编辑时传入的id
    title: '',
    content: ''
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ memoId: options.id });
      this.loadMemo(options.id);
      wx.setNavigationBarTitle({ title: '编辑备忘录' });
    } else {
      wx.setNavigationBarTitle({ title: '新建备忘录' });
    }
  },

  async loadMemo(id) {
    try {
      const res = await db.collection('memos').doc(id).get();
      if (res.data) {
        this.setData({
          title: res.data.title || '',
          content: res.data.content || ''
        });
      }
    } catch (err) {
      console.error('加载备忘录失败', err);
      wx.showToast({ title: '数据加载失败', icon: 'none' });
    }
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },

  onContentInput(e) {
    this.setData({ content: e.detail.value });
  },

  async saveMemo() {
    const { memoId, title, content } = this.data;
    if (!title.trim() && !content.trim()) {
      wx.showToast({ title: '标题或内容不能为空', icon: 'none' });
      return;
    }

    const openid = wx.getStorageSync('openid');
    if (!openid) {
      wx.showToast({ title: '未登录', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '保存中...' });

    try {
      const data = {
        title: title.trim(),
        content: content.trim(),
        updateTime: new Date()
      };

      if (memoId) {
        // 编辑
        await db.collection('memos').doc(memoId).update({ data });
      } else {
        // 新增
        data.openid = openid;   // 显式存储 openid，兼容云开发自动 _openid
        data.createTime = new Date();
        await db.collection('memos').add({ data });
      }

      wx.hideLoading();
      wx.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => {
        wx.navigateBack();
      }, 1000);
    } catch (err) {
      wx.hideLoading();
      console.error('保存失败', err);
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  }
});