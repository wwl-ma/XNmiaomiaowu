const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    unlocked: false,
    hasPassword: false,
    passwordHash: '',
    pwdInput: '',
    errorMsg: '',
    currentCategoryId: '',
    categories: [],
    passwordList: [],
    showMenu: false,            // 控制顶部菜单显示
    showCategoryModal: false,
    newCategoryName: ''
  },

  onShow() {
    this.checkLockStatus();
    if (this.data.unlocked) {
      this.loadCategories();
      this.loadPasswordList();
    }
  },

  // 检查是否已设置解锁密码
  async checkLockStatus() {
    const openid = wx.getStorageSync('openid');
    try {
      const res = await db.collection('password_settings').where({ openid }).get();
      if (res.data.length > 0) {
        this.setData({ hasPassword: true, passwordHash: res.data[0].password });
      }
    } catch (e) {
      // 忽略集合不存在错误
    }
  },

  // 数字键盘点击
  onKeyTap(e) {
    const key = e.currentTarget.dataset.key;
    let { pwdInput } = this.data;
    if (pwdInput.length >= 6) return;
    pwdInput += key;
    this.setData({ pwdInput, errorMsg: '' });
    if (pwdInput.length === 6) {
      this.verifyPassword(pwdInput);
    }
  },

  // 退格键
  onDeleteKey() {
    if (this.data.pwdInput.length > 0) {
      this.setData({ pwdInput: this.data.pwdInput.slice(0, -1) });
    }
  },

  // 验证解锁密码
  async verifyPassword(input) {
    if (!this.data.hasPassword) {
      // 首次设置密码
      this.setPassword(input);
      return;
    }
    if (input === this.data.passwordHash) {
      this.setData({ unlocked: true, pwdInput: '' });
      this.loadCategories();
      this.loadPasswordList();
    } else {
      this.setData({ errorMsg: '密码错误', pwdInput: '' });
    }
  },

  // 设置初始密码
  async setPassword(pwd) {
    const openid = wx.getStorageSync('openid');
    try {
      await db.collection('password_settings').add({ data: { openid, password: pwd } });
      this.setData({ hasPassword: true, passwordHash: pwd, unlocked: true, pwdInput: '' });
      this.loadCategories();
      this.loadPasswordList();
    } catch (e) {
      console.error(e);
      wx.showModal({
        title: '设置失败',
        content: '请先在云开发控制台创建 password_settings 集合（权限：仅创建者可读写），然后重试。',
        showCancel: false
      });
    }
  },

  // 切换顶部菜单
  toggleMenu() {
    this.setData({ showMenu: !this.data.showMenu });
  },

  // 修改解锁密码
  changePassword() {
    this.setData({ showMenu: false }); // 关闭菜单
    wx.showModal({
      title: '修改解锁密码',
      content: '请输入新密码（6位数字）',
      editable: true,
      success: async (res) => {
        if (res.confirm && res.content.length === 6) {
          const openid = wx.getStorageSync('openid');
          const pwd = res.content;
          await db.collection('password_settings').where({ openid }).update({ data: { password: pwd } });
          this.setData({ passwordHash: pwd });
          wx.showToast({ title: '密码已修改' });
        } else if (res.confirm) {
          wx.showToast({ title: '密码必须为6位数字', icon: 'none' });
        }
      }
    });
  },

  // 加载分类列表
  async loadCategories() {
    const openid = wx.getStorageSync('openid');
    const res = await db.collection('password_categories').where({ openid }).get();
    this.setData({ categories: res.data });
  },

  // 新建分类
  async createCategory() {
    const name = this.data.newCategoryName.trim();
    if (!name) {
      wx.showToast({ title: '请输入分类名称', icon: 'none' });
      return;
    }
    const openid = wx.getStorageSync('openid');
    await db.collection('password_categories').add({ data: { openid, name } });
    wx.showToast({ title: '分类已创建' });
    this.setData({ newCategoryName: '' });
    this.loadCategories();
  },

  // 新分类名称输入
  onNewCategoryInput(e) {
    this.setData({ newCategoryName: e.detail.value });
  },

  // 加载密码列表（支持分类过滤）
  async loadPasswordList() {
    const openid = wx.getStorageSync('openid');
    const { currentCategoryId } = this.data;
    let query = db.collection('passwords').where({ openid });
    if (currentCategoryId) {
      query = query.where({ categoryId: currentCategoryId });
    }
    const res = await query.orderBy('createTime', 'desc').get();
    const categories = this.data.categories;
    const list = res.data.map(item => {
      const cat = categories.find(c => c._id === item.categoryId);
      return {
        ...item,
        categoryName: cat ? cat.name : '未分类',
        visibleAccount: false,
        visiblePassword: false
      };
    });
    this.setData({ passwordList: list });
  },

  // 过滤全部
  onFilterAll() {
    this.setData({ currentCategoryId: '' }, () => this.loadPasswordList());
  },

  // 按分类过滤
  onFilterCategory(e) {
    this.setData({ currentCategoryId: e.currentTarget.dataset.id }, () => this.loadPasswordList());
  },

  // 切换账号可见性
  toggleAccount(e) {
    const id = e.currentTarget.dataset.id;
    const list = this.data.passwordList;
    const item = list.find(i => i._id === id);
    if (item) {
      item.visibleAccount = !item.visibleAccount;
      this.setData({ passwordList: list });
    }
  },

  // 切换密码可见性
  togglePassword(e) {
    const id = e.currentTarget.dataset.id;
    const list = this.data.passwordList;
    const item = list.find(i => i._id === id);
    if (item) {
      item.visiblePassword = !item.visiblePassword;
      this.setData({ passwordList: list });
    }
  },

  // 复制账号
  copyAccount(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.passwordList.find(i => i._id === id);
    if (item) {
      wx.setClipboardData({ data: item.account, success: () => wx.showToast({ title: '账号已复制' }) });
    }
  },

  // 复制密码
  copyPassword(e) {
    const id = e.currentTarget.dataset.id;
    const item = this.data.passwordList.find(i => i._id === id);
    if (item) {
      wx.setClipboardData({ data: item.password, success: () => wx.showToast({ title: '密码已复制' }) });
    }
  },

  // 跳转新增页面
  goAdd() {
    this.setData({ showMenu: false });
    wx.navigateTo({ url: '/pages/password/edit' });
  },

  // 跳转编辑页面
  editItem(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/password/edit?id=${id}` });
  },

  // 删除条目
  async deleteItem(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条密码吗？',
      success: async (res) => {
        if (res.confirm) {
          await db.collection('passwords').doc(id).remove();
          this.loadPasswordList();
        }
      }
    });
  },

  // 打开分类管理弹窗
  manageCategories() {
    this.setData({ showMenu: false });
    this.loadCategories();
    this.setData({ showCategoryModal: true, newCategoryName: '' });
  },

  // 关闭分类管理弹窗
  closeCategoryModal() {
    this.setData({ showCategoryModal: false });
  },

  // 删除分类
  async deleteCategory(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '删除分类不会删除密码条目，确定删除吗？',
      success: async (res) => {
        if (res.confirm) {
          await db.collection('password_categories').doc(id).remove();
          this.loadCategories();
        }
      }
    });
  }
});