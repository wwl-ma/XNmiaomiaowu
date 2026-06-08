Component({
  data: { visible: false, form: { startDate: '', endDate: '', flow: '中', pain: '无痛', symptoms: [], note: '' } },
  methods: {
    show(date) { this.setData({ visible: true, 'form.startDate': date || '' }); },
    close() { this.setData({ visible: false }); },
    nop() {},
    onStartChange(e) { this.setData({ 'form.startDate': e.detail.value }); },
    onEndChange(e) { this.setData({ 'form.endDate': e.detail.value }); },
    async save() {
      if (!this.data.form.startDate || !this.data.form.endDate) return;
      await wx.cloud.callFunction({ name: 'periodCalc', data: { action: 'add', record: this.data.form } });
      this.close();
      this.triggerEvent('save');
    }
  }
});