const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

function calcStats(records) {
  if (!records || records.length === 0) return { lastDuration: 0, avgCycle: 0, nextPeriodDate: '', daysUntilNext: 0, historyCount: 0 };
  records.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  const last = records[records.length - 1];
  const lastDuration = Math.ceil((new Date(last.endDate) - new Date(last.startDate)) / (1000 * 60 * 60 * 24)) + 1;
  let totalCycle = 0, count = 0;
  for (let i = 1; i < records.length; i++) {
    const prev = new Date(records[i - 1].startDate);
    const curr = new Date(records[i].startDate);
    const cycle = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
    if (cycle > 0) { totalCycle += cycle; count++; }
  }
  const avgCycle = count > 0 ? Math.round(totalCycle / count) : 28;
  const nextStart = new Date(last.startDate);
  nextStart.setDate(nextStart.getDate() + avgCycle);
  const nextPeriodDate = nextStart.toISOString().slice(0, 10);
  const today = new Date(); today.setHours(0,0,0,0);
  const daysUntilNext = Math.ceil((nextStart - today) / (1000 * 60 * 60 * 24));
  return { lastDuration, avgCycle, nextPeriodDate, daysUntilNext, historyCount: records.length };
}

exports.main = async (event, context) => {
  const openid = cloud.getWXContext().OPENID;
  const { action } = event;

  // 获取所有记录（用于日历标红和统计）
  if (action === 'getRecords') {
    const res = await db.collection('period_records')
      .where({ openid })
      .orderBy('startDate', 'desc')
      .get();
    return { data: res.data };
  }

  // 计算统计数据
  if (action === 'calculate') {
    const res = await db.collection('period_records')
      .where({ openid })
      .orderBy('startDate', 'asc')
      .get();
    return calcStats(res.data);
  }

  // 添加一次性记录（包含开始和结束日期）
  if (action === 'add') {
    const { record } = event;
    if (!record.startDate || !record.endDate) return { error: '请选择开始和结束日期' };
    await db.collection('period_records').add({
      data: {
        openid,
        startDate: record.startDate,
        endDate: record.endDate,
        flow: record.flow || '中',
        pain: record.pain || '无痛',
        symptoms: record.symptoms || [],
        note: record.note || '',
        createTime: new Date()
      }
    });
    return { success: true };
  }

  // 删除记录
  if (action === 'delete') {
    await db.collection('period_records').doc(event.id).remove();
    return { success: true };
  }

  return { error: '未知操作' };
};