const db = wx.cloud.database();

Page({
  data: {
    imageUrl: '', name: '', categoryIndex: -1, categoryNames: [], categories: [],
    selectedCategoryType: 0, description: '', storeIndex: -1, storeNames: [], stores: [],
    ingredients: [], steps: []
  },
  onLoad() {
    this.loadCategories();
    this.loadStores();
  },
  async loadCategories() {
    const res = await db.collection('recipe_category').get();
    const list = res.data;
    this.setData({ categories: list, categoryNames: list.map(c => c.name) });
  },
  async loadStores() {
    const res = await db.collection('dining_stores').get();
    const list = res.data;
    this.setData({ stores: list, storeNames: list.map(s => s.storeName) });
  },
  chooseImage() {
    wx.chooseImage({
      count: 1,
      success: res => {
        wx.cloud.uploadFile({
          cloudPath: 'recipe/' + Date.now() + '.png',
          filePath: res.tempFilePaths[0],
          success: uploadRes => this.setData({ imageUrl: uploadRes.fileID })
        });
      }
    });
  },
  onInput(e) { this.setData({ [e.currentTarget.dataset.field]: e.detail.value }); },
  onCategoryChange(e) {
    const idx = Number(e.detail.value);
    const cat = this.data.categories[idx];
    this.setData({ categoryIndex: idx, selectedCategoryType: cat ? cat.type : 0 });
  },
  onStoreChange(e) { this.setData({ storeIndex: Number(e.detail.value) }); },
  addIng() { this.data.ingredients.push({ name: '', amount: '' }); this.setData({ ingredients: this.data.ingredients }); },
  removeIng(e) { this.data.ingredients.splice(e.currentTarget.dataset.index, 1); this.setData({ ingredients: this.data.ingredients }); },
  onIngInput(e) { const { index, field } = e.currentTarget.dataset; this.data.ingredients[index][field] = e.detail.value; },
  addStep() { this.data.steps.push({ stepOrder: this.data.steps.length + 1, description: '' }); this.setData({ steps: this.data.steps }); },
  removeStep(e) { this.data.steps.splice(e.currentTarget.dataset.index, 1); this.data.steps.forEach((s, i) => s.stepOrder = i + 1); this.setData({ steps: this.data.steps }); },
  onStepInput(e) { this.data.steps[e.currentTarget.dataset.index].description = e.detail.value; },
  async submit() {
    const { name, categories, categoryIndex, description, selectedCategoryType, storeIndex, stores, imageUrl } = this.data;
    if (!name || categoryIndex < 0) return;
    const data = {
      name, categoryId: categories[categoryIndex]._id, description, imageUrl, isPublic: false,
      createTime: new Date(),
      ingredients: this.data.ingredients.filter(i => i.name).map((item, idx) => ({ name: item.name, amount: item.amount, sortOrder: idx + 1 })),
      steps: this.data.steps.filter(s => s.description).map((item, idx) => ({ stepOrder: idx + 1, description: item.description }))
    };
    if (selectedCategoryType === 1 && storeIndex >= 0) data.storeId = stores[storeIndex]._id;
    await db.collection('recipes').add({ data });
    wx.showToast({ title: '提交成功' });
    setTimeout(() => wx.navigateBack(), 1500);
  }
});