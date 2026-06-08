const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    anniversaryList: [],
    loading: false
  },

  onLoad() { this.loadData(); },
  onShow() { this.loadData(); },

  calcSolarCountdown(dateStr, repeatYearly) {
    const today = new Date(); today.setHours(0,0,0,0);
    const [y, m, d] = dateStr.split('-').map(Number);
    let target = new Date(y, m-1, d);
    if (repeatYearly) {
      target.setFullYear(today.getFullYear());
      if (target < today) target.setFullYear(target.getFullYear() + 1);
    }
    const diff = Math.ceil((target - today) / (1000*60*60*24));
    if (diff < 0) return { days: diff, text: '已过', nextDate: target };
    if (diff === 0) return { days: 0, text: '今天', nextDate: target };
    return { days: diff, text: `${diff}天`, nextDate: target };
  },

  formatDisplayDate(item) {
    if (item.calendarType === 1) {
      const lunarStr = `阴历 ${item.lunarMonth || '?'}月${item.lunarDay || '?'}日`;
      if (item.birthYear && item.repeatYearly) {
        return `${item.birthYear}年${lunarStr}（每年）`;
      } else if (item.lunarYear && !item.repeatYearly) {
        return `${item.lunarYear}年${lunarStr}`;
      } else {
        return lunarStr + '（每年）';
      }
    }
    if (item.repeatYearly) {
      const parts = item.date.split('-');
      return `${parts[1]}月${parts[2]}日（每年）`;
    }
    return item.date;
  },

  async loadData() {
    this.setData({ loading: true });
    const openid = wx.getStorageSync('openid');
    if (!openid) { this.setData({ loading: false }); return; }

    try {
      const res = await db.collection('anniversary')
        .where(_.or([{ openid }, { _openid: openid }]))
        .get();

      const list = [];

      for (let item of res.data) {
        let countdown = { days: 9999, text: '' };

        if (item.calendarType === 1 && item.repeatYearly) {
          try {
            const cfRes = await wx.cloud.callFunction({
              name: 'calendarService',
              data: {
                action: 'getNextSolar',
                data: { month: item.lunarMonth, day: item.lunarDay, repeatYearly: true }
              }
            });
            if (cfRes.result.success) {
              item.date = cfRes.result.dateStr;
              countdown = { days: cfRes.result.days, text: cfRes.result.days === 0 ? '今天' : `${cfRes.result.days}天`, nextDate: new Date(cfRes.result.dateStr) };
            }
          } catch (e) {}
        } else {
          countdown = this.calcSolarCountdown(item.date, item.repeatYearly);
        }

        const displayDate = this.formatDisplayDate(item);
        list.push({
          ...item,
          countdownDays: countdown.days,
          countdownText: countdown.text,
          displayDate
        });
      }

      list.sort((a, b) => {
        if (a.countdownDays < 0 && b.countdownDays >= 0) return 1;
        if (b.countdownDays < 0 && a.countdownDays >= 0) return -1;
        return a.countdownDays - b.countdownDays;
      });

      this.setData({ anniversaryList: list, loading: false });
    } catch (err) {
      console.error('加载纪念日失败', err);
      this.setData({ loading: false });
    }
  },

  goAdd() { wx.navigateTo({ url: '/pages/anniversary/add' }); },
  goEdit(e) { wx.navigateTo({ url: `/pages/anniversary/add?id=${e.currentTarget.dataset.id}` }); },
  async deleteItem(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '确认删除',
      content: '确定要删除这个纪念日吗？',
      success: async (res) => {
        if (res.confirm) {
          await db.collection('anniversary').doc(id).remove();
          wx.showToast({ title: '已删除', icon: 'success' });
          this.loadData();
        }
      }
    });
  }
});