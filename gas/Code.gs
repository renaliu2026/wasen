/**
 * 和煎 WA SEN — 線上點餐 × Google Sheet 後台（Google Apps Script）
 *
 * 功能
 *  - doPost：接收網站送出的訂單，驗證資料、以「商品價格」工作表重新計算金額，寫入「訂單」與「訂單明細」
 *  - doGet ：健康檢查，確認部署網址可用
 *  - setup ：一鍵建立工作表、表頭、狀態下拉選單與商品價格
 *  - 選填：新訂單 Email 通知店家（指令碼屬性 NOTIFY_EMAIL）、寄送訂單確認信給顧客（CUSTOMER_EMAIL = true）
 *
 * 安裝步驟請看同資料夾的 README.md。
 */

const SHEET = { ORDERS: '訂單', ITEMS: '訂單明細', PRODUCTS: '商品價格' };
const ORDER_HEADERS = ['訂單編號', '建立時間', '狀態', '取餐方式', '取餐門市', '姓名', '電話', 'Email', '宅配地址', '備註', '商品摘要', '件數', '總金額', '來源'];
const ITEM_HEADERS = ['訂單編號', '建立時間', '商品代碼', '商品名稱', '單價', '數量', '小計'];
const PRODUCT_HEADERS = ['商品代碼', '商品名稱', '單價', '供應中'];
const STATUSES = ['新訂單', '製作中', '可取餐', '已出貨', '已完成', '已取消'];
const FULFILLMENTS = ['外帶', '內用', '宅配'];
const STORES = ['新竹旗艦店', '台北信義店'];
const DEFAULT_PRODUCTS = [
  ['signature', '招牌鍋貼 10 顆', 60], ['corn', '玉米鍋貼 10 顆', 65], ['kimchi-pot', '泡菜鍋貼 10 顆', 65],
  ['chive', '韭菜鍋貼 10 顆', 65], ['cabbage', '高麗菜鮮肉水餃 10 顆', 70], ['chive-dumpling', '韭菜鮮肉水餃 10 顆', 75],
  ['beef', '牛肉湯', 50], ['corn-soup', '玉米湯', 50], ['hot-sour', '酸辣湯', 50],
  ['tofu', '皮蛋豆腐', 35], ['bean-curd', '豆干', 35], ['kimchi', '泡菜', 35], ['gift', '招牌招財鍋貼禮盒 50 入', 399]
];
const TZ = 'Asia/Taipei';

/* ---------- 網站 API ---------- */

function doGet() {
  return json_({ ok: true, service: 'wasen-orders', time: new Date().toISOString() });
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.website) return json_({ ok: true, orderId: 'WS-IGNORED' }); // 防機器人（隱藏欄位被填寫）
    const order = validate_(body);

    const cache = CacheService.getScriptCache();
    const dupKey = 'order:' + order.key;
    const existing = cache.get(dupKey);
    if (existing) return json_(Object.assign({ ok: true, duplicate: true }, JSON.parse(existing)));

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    let result;
    try {
      const again = cache.get(dupKey);
      if (again) return json_(Object.assign({ ok: true, duplicate: true }, JSON.parse(again)));
      result = saveOrder_(order);
      cache.put(dupKey, JSON.stringify(result), 600);
    } finally {
      lock.releaseLock();
    }
    notify_(order, result);
    return json_(Object.assign({ ok: true }, result));
  } catch (err) {
    const known = err && err.userMessage;
    if (!known) console.error(err && err.stack || err);
    return json_({ ok: false, error: known ? err.userMessage : '系統忙碌中，請稍後再試或直接來電訂購。' });
  }
}

/* ---------- 驗證 ---------- */

function validate_(b) {
  const text = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  const order = {
    key: text(b.key, 64),
    fulfillment: text(b.fulfillment, 10),
    pickup: text(b.pickup, 20),
    name: text(b.name, 60),
    phone: text(b.phone, 25),
    email: text(b.email, 120),
    address: text(b.address, 180),
    note: text(b.note, 200),
    source: text(b.source, 40) || 'website'
  };
  if (!/^[A-Za-z0-9-]{8,64}$/.test(order.key)) fail_('訂單資料不完整，請重新整理頁面後再試。');
  if (FULFILLMENTS.indexOf(order.fulfillment) < 0) fail_('請選擇取餐方式。');
  if (order.fulfillment === '宅配') {
    order.pickup = '';
    if (order.address.length < 5) fail_('請填寫完整的宅配地址。');
  } else {
    order.address = '';
    if (STORES.indexOf(order.pickup) < 0) fail_('請選擇取餐門市。');
  }
  if (!order.name) fail_('請填寫聯絡姓名。');
  if (!/^\+?[0-9][0-9\s()\-]{7,24}$/.test(order.phone)) fail_('電話格式不正確。');
  if (order.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.email)) fail_('Email 格式不正確。');

  const prices = loadProducts_();
  const merged = {};
  (Array.isArray(b.items) ? b.items : []).slice(0, 50).forEach(function (it) {
    const id = text(it && it.id, 40), qty = Math.floor(Number(it && it.quantity));
    if (!prices[id]) fail_('部分商品目前無法供應，請重新整理頁面後再試。');
    if (!(qty >= 1 && qty <= 99)) fail_('商品數量需介於 1 到 99。');
    merged[id] = Math.min(99, (merged[id] || 0) + qty);
  });
  order.items = Object.keys(merged).map(function (id) {
    const p = prices[id];
    return { id: id, name: p.name, price: p.price, quantity: merged[id], subtotal: p.price * merged[id] };
  });
  if (!order.items.length) fail_('購物車沒有商品。');
  order.count = order.items.reduce(function (s, i) { return s + i.quantity; }, 0);
  order.total = order.items.reduce(function (s, i) { return s + i.subtotal; }, 0);
  return order;
}

function fail_(message) { const err = new Error(message); err.userMessage = message; throw err; }

function loadProducts_() {
  const sheet = ss_().getSheetByName(SHEET.PRODUCTS);
  if (!sheet) fail_('訂單系統尚未初始化。');
  const map = {};
  sheet.getDataRange().getValues().slice(1).forEach(function (r) {
    const id = String(r[0]).trim(), price = Number(r[2]), active = r[3] !== false && String(r[3]).toUpperCase() !== 'FALSE';
    if (id && price > 0 && active) map[id] = { name: String(r[1]), price: price };
  });
  return map;
}

/* ---------- 寫入 ---------- */

function saveOrder_(order) {
  const book = ss_();
  const now = new Date();
  const orderId = nextOrderId_(now);
  const summary = order.items.map(function (i) { return i.name + ' ×' + i.quantity; }).join('、');
  book.getSheetByName(SHEET.ORDERS).appendRow([
    orderId, now, STATUSES[0], order.fulfillment, order.pickup, safe_(order.name), safe_(order.phone),
    safe_(order.email), safe_(order.address), safe_(order.note), summary, order.count, order.total, safe_(order.source)
  ]);
  const itemSheet = book.getSheetByName(SHEET.ITEMS);
  const rows = order.items.map(function (i) { return [orderId, now, i.id, i.name, i.price, i.quantity, i.subtotal]; });
  itemSheet.getRange(itemSheet.getLastRow() + 1, 1, rows.length, ITEM_HEADERS.length).setValues(rows);
  return { orderId: orderId, total: order.total, count: order.count, items: order.items.map(function (i) { return { name: i.name, quantity: i.quantity, subtotal: i.subtotal }; }) };
}

// 訂單編號：WS-YYMMDD-流水號（每日重新計算，呼叫時已持有鎖）
function nextOrderId_(now) {
  const day = Utilities.formatDate(now, TZ, 'yyMMdd');
  const props = PropertiesService.getScriptProperties();
  const last = (props.getProperty('SEQ') || '').split(':');
  const seq = last[0] === day ? Number(last[1]) + 1 : 1;
  props.setProperty('SEQ', day + ':' + seq);
  return 'WS-' + day + '-' + ('000' + seq).slice(-4);
}

// 避免使用者輸入被試算表當成公式執行（=、+、-、@ 開頭）
function safe_(v) { return /^[=+\-@]/.test(v) ? "'" + v : v; }

/* ---------- 通知 ---------- */

function notify_(order, result) {
  const props = PropertiesService.getScriptProperties();
  const lines = [
    '訂單編號：' + result.orderId,
    '取餐方式：' + order.fulfillment + (order.pickup ? '（' + order.pickup + '）' : ''),
    order.address ? '宅配地址：' + order.address : '',
    '姓名：' + order.name, '電話：' + order.phone, order.email ? 'Email：' + order.email : '',
    '', order.items.map(function (i) { return '・' + i.name + ' × ' + i.quantity + '　NT$' + i.subtotal; }).join('\n'),
    '', '總金額：NT$' + order.total
  ].filter(function (l, i, a) { return l !== '' || a[i - 1] !== ''; }).join('\n');
  try {
    const shopEmail = props.getProperty('NOTIFY_EMAIL');
    if (shopEmail) MailApp.sendEmail(shopEmail, '【和煎】新訂單 ' + result.orderId + '（NT$' + order.total + '）', lines + '\n\n訂單試算表：' + ss_().getUrl());
    if (order.email && props.getProperty('CUSTOMER_EMAIL') === 'true') {
      MailApp.sendEmail(order.email, '【和煎 WA SEN】訂單確認 ' + result.orderId,
        order.name + ' 您好，\n\n感謝您的訂購，我們已收到您的訂單：\n\n' + lines + '\n\n如需更改訂單，請直接來電門市。\n和煎 WA SEN', { name: '和煎 WA SEN' });
    }
  } catch (err) {
    console.error('通知寄送失敗：' + err); // 寄信失敗不影響訂單成立
  }
}

/* ---------- 後台設定 ---------- */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('和煎訂單')
    .addItem('初始化／修復工作表', 'setup')
    .addItem('測試寫入一筆訂單', 'testOrder')
    .addToUi();
}

function setup() {
  const book = ss_();
  book.setSpreadsheetTimeZone(TZ);
  const orders = ensureSheet_(book, SHEET.ORDERS, ORDER_HEADERS);
  orders.getRange('B:B').setNumberFormat('yyyy/mm/dd hh:mm');
  orders.getRange('M:M').setNumberFormat('"NT$"#,##0');
  orders.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  const rules = [['新訂單', '#fde7d9'], ['製作中', '#fff3c4'], ['可取餐', '#d9f0d3'], ['已出貨', '#d6e6f5'], ['已完成', '#e8e8e8'], ['已取消', '#f5d0d0']]
    .map(function (r) {
      return SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$C2="' + r[0] + '"').setBackground(r[1]).setRanges([orders.getRange('A2:N')]).build();
    });
  orders.setConditionalFormatRules(rules);
  [120, 130, 80, 70, 100, 90, 120, 170, 220, 160, 280, 50, 80, 80].forEach(function (w, i) { orders.setColumnWidth(i + 1, w); });

  const items = ensureSheet_(book, SHEET.ITEMS, ITEM_HEADERS);
  items.getRange('B:B').setNumberFormat('yyyy/mm/dd hh:mm');
  items.getRange('E:E').setNumberFormat('"NT$"#,##0');
  items.getRange('G:G').setNumberFormat('"NT$"#,##0');

  const products = ensureSheet_(book, SHEET.PRODUCTS, PRODUCT_HEADERS);
  if (products.getLastRow() < 2) {
    products.getRange(2, 1, DEFAULT_PRODUCTS.length, 4).setValues(DEFAULT_PRODUCTS.map(function (p) { return p.concat([true]); }));
  }
  products.getRange(2, 4, Math.max(1, products.getLastRow() - 1), 1).insertCheckboxes();
  products.getRange('C:C').setNumberFormat('"NT$"#,##0');

  const blank = book.getSheetByName('工作表1') || book.getSheetByName('Sheet1');
  if (blank && blank.getLastRow() === 0 && book.getSheets().length > 1) book.deleteSheet(blank);
  return '初始化完成';
}

function ensureSheet_(book, name, headers) {
  const sheet = book.getSheetByName(name) || book.insertSheet(name);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#2c1e14').setFontColor('#fff4e5');
  sheet.setFrozenRows(1);
  return sheet;
}

// 在編輯器執行，確認寫入流程正常（會新增一筆「測試」訂單，可再手動刪除）
function testOrder() {
  const res = doPost({ postData: { contents: JSON.stringify({
    key: 'test-' + Date.now(), fulfillment: '外帶', pickup: STORES[0], name: '測試', phone: '0912-345-678',
    items: [{ id: 'signature', quantity: 2 }, { id: 'beef', quantity: 1 }], source: 'test'
  }) } });
  console.log(res.getContent());
  return res.getContent();
}

function ss_() {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
