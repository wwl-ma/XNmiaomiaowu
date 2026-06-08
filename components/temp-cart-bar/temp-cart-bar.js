const { getTempCart, removeFromTempCart, commitCart } = require('../../utils/cart');
Component({
  data: { show: false, items: [] },
  methods: {
    refresh() { const items = getTempCart(); this.setData({ show: items.length > 0, items }); },
    removeItem(e) { removeFromTempCart(e.currentTarget.dataset.id); this.refresh(); },
    confirm() { commitCart(); this.refresh(); wx.showToast({ title: '已加入自选清单', icon: 'success' }); }
  }
});