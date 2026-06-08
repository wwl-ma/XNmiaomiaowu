Page({
  data: {
    records: []
  },

  onLoad() {
    this.loadData();
  },
  onShow() {
    this.loadData();
  },

  async loadData() {
    const res = await wx.cloud.callFunction({ name: 'periodCalc', data: { action: 'getRecords' } });
    const records = res.result.data.map(r => ({
      ...r,
      duration: Math.ceil((new Date(r.endDate) - new Date(r.startDate)) / (1000 * 60 * 60 * 24)) + 1
    }));
    this.setData({ records });
  },

  // 删除记录（带确认弹窗）
  async deleteRecord(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这条经期记录吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await wx.cloud.callFunction({
              name: 'periodCalc',
              data: { action: 'delete', id }
            });
            wx.showToast({ title: '已删除', icon: 'success' });
            this.loadData(); // 重新加载列表
          } catch (err) {
            console.error('删除失败', err);
            wx.showToast({ title: '删除失败', icon: 'none' });
          }
        }
      }
    });
  }
});