const db = wx.cloud.database();
const _ = db.command;

Page({
  data: {
    statusBarHeight: 20,
    dateInfo: {
      week: '',
      fullDate: ''
    },
    upcomingAnniversary: null
  },

  onLoad() {
    const systemInfo = wx.getSystemInfoSync();
    const now = new Date();
    const weeks = ['日', '一', '二', '三', '四', '五', '六'];
    this.setData({
      statusBarHeight: systemInfo.statusBarHeight,
      dateInfo: {
        week: '星期' + weeks[now.getDay()],
        fullDate: `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`
      }
    });
    this.loadUpcomingAnniversary();
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0
      });
    }
  },

  async loadUpcomingAnniversary() {
    try {
      const openid = wx.getStorageSync('openid');
      if (!openid) return;
      const res = await db.collection('anniversary')
        .where(_.or([{
          openid
        }, {
          _openid: openid
        }]))
        .get();
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let nearest = null;
      let minDays = Infinity;
      for (let item of res.data) {
        if (!item.repeatYearly) continue;
        let days;
        if (item.calendarType === 1 && item.lunarMonth && item.lunarDay) {
          const cf = await wx.cloud.callFunction({
            name: 'calendarService',
            data: {
              action: 'getNextSolar',
              data: {
                month: item.lunarMonth,
                day: item.lunarDay,
                repeatYearly: true
              }
            }
          });
          if (cf.result.success) days = cf.result.days;
          else continue;
        } else {
          const [y, m, d] = item.date.split('-').map(Number);
          let target = new Date(today.getFullYear(), m - 1, d);
          if (target < today) target.setFullYear(target.getFullYear() + 1);
          days = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
        }
        if (days >= 0 && days <= 3 && days < minDays) {
          minDays = days;
          nearest = {
            title: item.title,
            days: days === 0 ? '今天' : days + '天'
          };
        }
      }
      if (nearest) this.setData({
        upcomingAnniversary: nearest
      });
    } catch (e) {
      console.error('获取纪念日失败', e);
    }
  },

  goToRecipeHome() {
    wx.navigateTo({
      url: '/pages/function/recipe-home/recipe-home'
    });
  },
  goToMenstruation() {
    wx.navigateTo({
      url: '/pages/menstruation/index'
    });
  },
  goToMemos() {
    wx.navigateTo({
      url: '/pages/memos/list'
    });
  },
  goToAnniversary() {
    wx.navigateTo({
      url: '/pages/anniversary/list'
    });
  },
  goToTools() {
    wx.navigateTo({
      url: '/pages/tools/index'
    });
  },
  goToPassword() {
    wx.navigateTo({
      url: '/pages/password/list'
    });
  },
  onMoreTap() {
    wx.showActionSheet({
      itemList: ['分享', '关于']
    });
  }
});