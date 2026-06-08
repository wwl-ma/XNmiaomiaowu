const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    memoList: [],
    loading: false
  },

  onLoad() {
    this.loadMemos();
  },

  onShow() {
    this.loadMemos();
  },

  async loadMemos() {
    this.setData({ loading: true });
    try {
      const openid = wx.getStorageSync('openid');
      if (!openid) {
        wx.showToast({ title: '未登录', icon: 'none' });
        return;
      }
      // 查询当前用户的备忘录，按创建时间倒序
      const res = await db.collection('memos')
        .where(_.or([{ openid }, { _openid: openid }]))
        .orderBy('createTime', 'desc')
        .get();
      // 格式化时间
      const list = res.data.map(item => {
        let timeStr = '';
        if (item.createTime) {
          const d = new Date(item.createTime);
          timeStr = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
        }
        return { ...item, createTime: timeStr };
      });
      this.setData({ memoList: list, loading: false });
    } catch (err) {
      console.error('加载备忘录失败', err);
      this.setData({ loading: false });
    }
  },

  // 跳转新增页
  goAdd() {
    wx.navigateTo({ url: '/pages/memos/add' });
  },

  // 跳转编辑页
  goEdit(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/memos/add?id=${id}` });
  },

  // 删除备忘录
  async deleteMemo(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条备忘录吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await db.collection('memos').doc(id).remove();
            wx.showToast({ title: '已删除', icon: 'success' });
            this.loadMemos();
          } catch (err) {
            console.error('删除失败', err);
            wx.showToast({ title: '删除失败', icon: 'none' });
          }
        }
      }
    });
  }
});