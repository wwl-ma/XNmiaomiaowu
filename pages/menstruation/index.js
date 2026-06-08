Page({
  data: {
    currentYear: new Date().getFullYear(),
    currentMonth: new Date().getMonth() + 1,
    dateList: [],
    historyCount: 0,
    lastDuration: 0,
    avgCycle: 0,
    nextPeriodDate: '',
    daysUntilNext: 0,
    // 选择起止日期
    selecting: false,
    selectedStartDate: ''
  },

  onLoad() { this.refresh(); },
  onShow() { this.refresh(); },

  async refresh() {
    const openid = wx.getStorageSync('openid');
    if (!openid) return;
    try {
      const statsRes = await wx.cloud.callFunction({ name: 'periodCalc', data: { action: 'calculate' } });
      const recordsRes = await wx.cloud.callFunction({ name: 'periodCalc', data: { action: 'getRecords' } });
      const stats = statsRes.result;
      const records = recordsRes.result.data;
      this.setData({
        lastDuration: stats.lastDuration,
        avgCycle: stats.avgCycle,
        nextPeriodDate: stats.nextPeriodDate,
        daysUntilNext: stats.daysUntilNext,
        historyCount: stats.historyCount
      });
      this.renderCalendar(records, stats, this.data.selecting, this.data.selectedStartDate);
    } catch (e) {
      console.error('加载数据失败', e);
    }
  },

  renderCalendar(records, stats, selecting, selectedStartDate) {
    const { currentYear, currentMonth } = this.data;
    const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
    const firstDay = new Date(currentYear, currentMonth - 1, 1).getDay();
    const dateList = [];
    for (let i = 0; i < firstDay; i++) dateList.push({ date: '', day: '', class: '' });

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonth).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      let cls = '';

      // 已完成的经期日
      records.forEach(r => {
        const s = new Date(r.startDate), e = new Date(r.endDate), cur = new Date(dateStr);
        if (cur >= s && cur <= e) cls = 'period-real';
      });

      // 预测经期
      if (!cls && stats.nextPeriodDate) {
        const ps = new Date(stats.nextPeriodDate);
        const pe = new Date(ps);
        pe.setDate(pe.getDate() + (stats.lastDuration||5) - 1);
        const cur = new Date(dateStr);
        if (cur >= ps && cur <= pe) cls = 'period-pred';
      }

      // 排卵期
      if (!cls && stats.nextPeriodDate) {
        const os = new Date(stats.nextPeriodDate);
        os.setDate(os.getDate() - 16);
        const oe = new Date(stats.nextPeriodDate);
        oe.setDate(oe.getDate() - 12);
        const cur = new Date(dateStr);
        if (cur >= os && cur <= oe) cls = 'ovulation';
      }

      // 选择模式下的视觉提示
      if (selecting && selectedStartDate) {
        const start = new Date(selectedStartDate);
        const cur = new Date(dateStr);
        if (dateStr === selectedStartDate) {
          cls = 'start-cell'; // 开始日期高亮
        } else if (cur > start) {
          cls = 'selected-range'; // 可能的结束区间
        }
      }

      dateList.push({ date: dateStr, day: d, class: cls });
    }
    this.setData({ dateList });
  },

  // 点击日期
  onDateTap(e) {
    const date = e.currentTarget.dataset.date;
    if (!date) return;
    const { selecting, selectedStartDate } = this.data;

    if (!selecting) {
      // 第一次点击：选择开始日期
      this.setData({
        selecting: true,
        selectedStartDate: date
      }, () => {
        this.refresh(); // 刷新日历以高亮开始日
        wx.showToast({ title: '请再点击结束日期', icon: 'none' });
      });
    } else {
      // 第二次点击：选择结束日期
      const start = new Date(selectedStartDate);
      const end = new Date(date);
      if (end < start) {
        wx.showToast({ title: '结束日期不能早于开始日期', icon: 'none' });
        return;
      }

      const duration = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
      wx.showModal({
        title: '确认录入',
        content: `经期：${selectedStartDate} 至 ${date}，共 ${duration} 天`,
        success: async (res) => {
          if (res.confirm) {
            wx.showLoading({ title: '保存中' });
            try {
              await wx.cloud.callFunction({
                name: 'periodCalc',
                data: {
                  action: 'add',
                  record: { startDate: selectedStartDate, endDate: date }
                }
              });
              // 重置选择状态
              this.setData({ selecting: false, selectedStartDate: '' }, () => {
                this.refresh();
              });
              wx.hideLoading();
              wx.showToast({ title: '已保存' });
            } catch (e) {
              wx.hideLoading();
              wx.showToast({ title: '保存失败', icon: 'none' });
            }
          } else {
            // 取消确认，重置选择
            this.setData({ selecting: false, selectedStartDate: '' }, () => this.refresh());
          }
        }
      });
    }
  },

  // 取消当前选择
  cancelSelect() {
    this.setData({ selecting: false, selectedStartDate: '' }, () => this.refresh());
    wx.showToast({ title: '已取消', icon: 'none' });
  },

  prevMonth() {
    let { currentYear, currentMonth } = this.data;
    if (currentMonth === 1) { currentYear--; currentMonth = 12; }
    else currentMonth--;
    this.setData({ currentYear, currentMonth }, () => this.refresh());
  },

  nextMonth() {
    let { currentYear, currentMonth } = this.data;
    if (currentMonth === 12) { currentYear++; currentMonth = 1; }
    else currentMonth++;
    this.setData({ currentYear, currentMonth }, () => this.refresh());
  },

  goHistory() {
    wx.navigateTo({ url: '/pages/menstruation/history' });
  }
});