const db = wx.cloud.database();

Page({
  data: {
    id: '',
    title: '',
    calendarType: 0,
    date: '',
    // 阴历
    lunarYearIndex: [0],
    lunarMonthIndex: 0,
    lunarDayIndex: 0,
    lunarYearRange: [],         // 用于非重复年份
    selectedLunarYear: new Date().getFullYear(),
    birthYearList: [],          // 出生年份列表
    birthYearIndex: 0,
    selectedBirthYear: null,
    lunarMonths: Array.from({length: 12}, (_, i) => i + 1),
    lunarDays: Array.from({length: 30}, (_, i) => i + 1),
    repeatYearly: false,
    note: ''
  },

  onLoad(options) {
    // 年份范围 1900-2100
    const years = [];
    for (let y = 1900; y <= 2100; y++) years.push(y);
    const currentYear = new Date().getFullYear();
    const defaultYearIndex = years.indexOf(currentYear);
    this.setData({
      lunarYearRange: [years],
      lunarYearIndex: [defaultYearIndex],
      selectedLunarYear: currentYear,
      birthYearList: years,
      birthYearIndex: years.indexOf(currentYear),
      selectedBirthYear: currentYear
    });

    if (options.id) {
      this.setData({ id: options.id });
      wx.setNavigationBarTitle({ title: '编辑纪念日' });
      this.loadData(options.id);
    } else {
      wx.setNavigationBarTitle({ title: '新建纪念日' });
    }
  },

  async loadData(id) {
    try {
      const res = await db.collection('anniversary').doc(id).get();
      if (res.data) {
        const d = res.data;
        const calendarType = d.calendarType || 0;
        const repeatYearly = d.repeatYearly || false;
        const lunarMonthIndex = d.lunarMonth ? d.lunarMonth - 1 : 0;
        const lunarDayIndex = d.lunarDay ? d.lunarDay - 1 : 0;
        let lunarYearIndex = this.data.lunarYearIndex;
        let selectedLunarYear = this.data.selectedLunarYear;
        let birthYearIndex = this.data.birthYearIndex;
        let selectedBirthYear = this.data.selectedBirthYear;

        if (d.lunarYear) {
          const yearList = this.data.lunarYearRange[0];
          const idx = yearList.indexOf(d.lunarYear);
          if (idx >= 0) {
            lunarYearIndex = [idx];
            selectedLunarYear = d.lunarYear;
          }
        }
        if (d.birthYear) {
          const yearList = this.data.birthYearList;
          const idx = yearList.indexOf(d.birthYear);
          if (idx >= 0) {
            birthYearIndex = idx;
            selectedBirthYear = d.birthYear;
          }
        }

        this.setData({
          title: d.title || '',
          calendarType,
          date: d.date || '',
          repeatYearly,
          note: d.note || '',
          lunarMonthIndex,
          lunarDayIndex,
          lunarYearIndex,
          selectedLunarYear,
          birthYearIndex,
          selectedBirthYear
        });
      }
    } catch (err) {
      console.error('加载失败', err);
      wx.showToast({ title: '数据加载失败', icon: 'none' });
    }
  },

  setCalendarType(e) {
    this.setData({ calendarType: parseInt(e.currentTarget.dataset.type) });
  },
  onTitleInput(e) { this.setData({ title: e.detail.value }); },
  onDateChange(e) { this.setData({ date: e.detail.value }); },
  onLunarYearChange(e) {
    const index = e.detail.value[0];
    const year = this.data.lunarYearRange[0][index];
    this.setData({ lunarYearIndex: [index], selectedLunarYear: year });
  },
  onBirthYearChange(e) {
    const index = parseInt(e.detail.value);
    const year = this.data.birthYearList[index];
    this.setData({ birthYearIndex: index, selectedBirthYear: year });
  },
  onLunarMonthChange(e) { this.setData({ lunarMonthIndex: parseInt(e.detail.value) }); },
  onLunarDayChange(e) { this.setData({ lunarDayIndex: parseInt(e.detail.value) }); },
  onRepeatChange(e) { this.setData({ repeatYearly: e.detail.value }); },
  onNoteInput(e) { this.setData({ note: e.detail.value }); },

  async save() {
    const { id, title, calendarType, date, lunarMonthIndex, lunarDayIndex, selectedLunarYear, selectedBirthYear, repeatYearly, note } = this.data;
    if (!title.trim()) {
      wx.showToast({ title: '标题不能为空', icon: 'none' });
      return;
    }
    if (calendarType === 0 && !date) {
      wx.showToast({ title: '请选择阳历日期', icon: 'none' });
      return;
    }
    if (calendarType === 1) {
      const lunarMonth = lunarMonthIndex + 1;
      const lunarDay = lunarDayIndex + 1;
      if (!lunarMonth || !lunarDay) {
        wx.showToast({ title: '请选择阴历月日', icon: 'none' });
        return;
      }
      if (!repeatYearly && !selectedLunarYear) {
        wx.showToast({ title: '请选择阴历年份', icon: 'none' });
        return;
      }

      wx.showLoading({ title: '转换日期...' });
      try {
        const calcYear = repeatYearly ? new Date().getFullYear() : selectedLunarYear;
        const res = await wx.cloud.callFunction({
          name: 'calendarService',
          data: {
            action: 'lunarToSolar',
            data: { year: calcYear, month: lunarMonth, day: lunarDay }
          }
        });
        wx.hideLoading();
        if (res.result.success) {
          const solarDate = res.result.solar.dateStr;
          const dataToSave = {
            title: title.trim(),
            date: solarDate,
            calendarType,
            repeatYearly,
            note: note.trim(),
            lunarMonth,
            lunarDay
          };
          if (!repeatYearly) {
            dataToSave.lunarYear = selectedLunarYear;
          } else {
            // 每年重复时保存出生年份（可选）
            if (selectedBirthYear) {
              dataToSave.birthYear = selectedBirthYear;
            }
          }
          await this.saveToDb(id, dataToSave);
        } else {
          wx.showToast({ title: '日期转换失败', icon: 'none' });
        }
      } catch (e) {
        wx.hideLoading();
        wx.showToast({ title: '网络异常', icon: 'none' });
      }
      return;
    }

    // 阳历直接保存
    await this.saveToDb(id, {
      title: title.trim(),
      date,
      calendarType: 0,
      repeatYearly,
      note: note.trim()
    });
  },

  async saveToDb(id, data) {
    const openid = wx.getStorageSync('openid');
    if (!openid) {
      wx.showToast({ title: '未登录', icon: 'none' });
      return;
    }
    if (!data.date) {
      wx.showToast({ title: '日期不能为空', icon: 'none' });
      return;
    }
    wx.showLoading({ title: '保存中...' });
    try {
      if (id) {
        await db.collection('anniversary').doc(id).update({ data });
      } else {
        data.openid = openid;
        data.createTime = new Date();
        await db.collection('anniversary').add({ data });
      }
      wx.hideLoading();
      wx.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1000);
    } catch (err) {
      wx.hideLoading();
      console.error('保存失败', err);
      wx.showToast({ title: '保存失败', icon: 'none' });
    }
  }
});