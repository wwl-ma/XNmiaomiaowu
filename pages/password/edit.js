const db = wx.cloud.database();

Page({
  data: {
    id: '',
    title: '',
    account: '',
    password: '',
    note: '',
    categoryIndex: 0,
    categoryNames: [],
    categories: [],
    newCategoryName: ''
  },

  onLoad(options) {
    this.loadCategories();
    if (options.id) {
      this.setData({ id: options.id });
      wx.setNavigationBarTitle({ title: '编辑密码' });
      this.loadData(options.id);
    } else {
      wx.setNavigationBarTitle({ title: '新增密码' });
    }
  },

  async loadCategories() {
    const openid = wx.getStorageSync('openid');
    const res = await db.collection('password_categories').where({ openid }).get();
    const categories = res.data;
    this.setData({
      categories,
      categoryNames: categories.map(c => c.name)
    });
  },

  async loadData(id) {
    const res = await db.collection('passwords').doc(id).get();
    if (res.data) {
      const d = res.data;
      // 找到分类索引
      const categories = this.data.categories;
      const categoryId = d.categoryId;
      let categoryIndex = 0;
      if (categoryId) {
        const idx = categories.findIndex(c => c._id === categoryId);
        if (idx >= 0) categoryIndex = idx;
      }
      this.setData({
        title: d.title || '',
        account: d.account || '',
        password: d.password || '',
        note: d.note || '',
        categoryIndex
      });
    }
  },

  onTitleInput(e) { this.setData({ title: e.detail.value }); },
  onAccountInput(e) { this.setData({ account: e.detail.value }); },
  onPasswordInput(e) { this.setData({ password: e.detail.value }); },
  onNoteInput(e) { this.setData({ note: e.detail.value }); },
  onCategoryChange(e) { this.setData({ categoryIndex: parseInt(e.detail.value) }); },
  onNewCategoryInput(e) { this.setData({ newCategoryName: e.detail.value }); },

  async createCategory() {
    const name = this.data.newCategoryName.trim();
    if (!name) return;
    const openid = wx.getStorageSync('openid');
    await db.collection('password_categories').add({ data: { openid, name } });
    wx.showToast({ title: '分类已创建' });
    this.setData({ newCategoryName: '' });
    this.loadCategories();
    // 自动选择新分类
    const newIdx = this.data.categoryNames.indexOf(name);
    if (newIdx >= 0) this.setData({ categoryIndex: newIdx });
  },

  async save() {
    const { id, title, account, password, note, categories, categoryIndex } = this.data;
    if (!title.trim() || !account.trim() || !password.trim()) {
      wx.showToast({ title: '名称、账号、密码不能为空', icon: 'none' });
      return;
    }
    const openid = wx.getStorageSync('openid');
    const categoryId = categories[categoryIndex] ? categories[categoryIndex]._id : '';
    const data = {
      title: title.trim(),
      account: account.trim(),
      password: password.trim(),
      note: note.trim(),
      categoryId,
      updateTime: new Date()
    };
    wx.showLoading({ title: '保存中...' });
    try {
      if (id) {
        await db.collection('passwords').doc(id).update({ data });
      } else {
        data.openid = openid;
        data.createTime = new Date();
        await db.collection('passwords').add({ data });
      }
      wx.hideLoading();
      wx.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1000);
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  }
});