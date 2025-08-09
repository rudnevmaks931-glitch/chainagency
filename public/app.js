const $ = (id) => document.getElementById(id);

const els = {
  mp: $('mp'),
  model: $('model'),
  price: $('price'),
  cogs: $('cogs'),
  sellerDisc: $('sellerDisc'),
  adsPct: $('adsPct'),
  feePct: $('feePct'),
  feeMin: $('feeMin'),
  mpOther: $('mpOther'),
  refundFeeBackPct: $('refundFeeBackPct'),
  acquiringPct: $('acquiringPct'),
  weight: $('weight'),
  dimL: $('dimL'),
  dimW: $('dimW'),
  dimH: $('dimH'),
  volDays: $('volDays'),
  lmBase: $('lmBase'),
  lmPerKg: $('lmPerKg'),
  retShip: $('retShip'),
  retProc: $('retProc'),
  inbound: $('inbound'),
  storageRate: $('storageRate'),
  labeling: $('labeling'),
  pack: $('pack'),
  retRate: $('retRate'),
  writeOffPct: $('writeOffPct'),
  fixedMonthly: $('fixedMonthly'),
  ordersMonthly: $('ordersMonthly'),
  taxRegime: $('taxRegime'),
  osnBox: $('osnBox'),
  vatRate: $('vatRate'),
  calc: $('calc'),
  reset: $('reset'),
  saved: $('saved'),
  compareBtn: $('compareBtn'),
  kpiProfit: $('kpiProfit'),
  kpiMargin: $('kpiMargin'),
  kpiRoi: $('kpiRoi'),
  kpiBreakEven: $('kpiBreakEven'),
  details: $('details'),
  profitBT: $('profitBT'),
  tax: $('tax'),
  taxComment: $('taxComment'),
  profitNT: $('profitNT'),
  monthlyRevenue: $('monthlyRevenue'),
  monthlyProfit: $('monthlyProfit'),
  monthlyTax: $('monthlyTax'),
  monthlyMargin: $('monthlyMargin'),
  comparisonSection: $('comparisonSection'),
  comparisonBody: $('comparisonBody'),
  scenarioSelect: $('scenarioSelect'),
  saveScenario: $('saveScenario'),
  themeToggle: $('themeToggle'),
  exportPdf: $('exportPdf'),
  exportExcel: $('exportExcel'),
  productsList: $('productsList'),
  addProduct: $('addProduct'),
  calcProducts: $('calcProducts'),
  totalProfit: $('totalProfit'),
  avgMargin: $('avgMargin'),
  topProduct: $('topProduct'),
  worstProduct: $('worstProduct'),
  priceSensitivity: $('priceSensitivity'),
  ordersSensitivity: $('ordersSensitivity'),
  priceValue: $('priceValue'),
  ordersValue: $('ordersValue'),
  mainTab: $('mainTab'),
  productsTab: $('productsTab'),
  dashboardTab: $('dashboardTab')
};

let products = [];
let activeAnimations = {};

function initApp() {
  initTheme();
  restoreLocal();
  recalcAndRender();
  initEventListeners();
  renderProductsList();
}

function restoreLocal() {
  try {
    const raw = localStorage.getItem('mp_calc_state');
    if (!raw) return;
    
    const data = JSON.parse(raw);
    Object.keys(data).forEach(k => {
      if (els[k] && 'value' in els[k]) els[k].value = data[k];
    });
    toggleVatField();
  } catch (e) {
    console.error('Restore error:', e);
  }
}

function saveLocal() {
  const fields = {};
  Object.keys(els).forEach(k => {
    if (els[k] && 'value' in els[k]) fields[k] = els[k].value;
  });
  
  try {
    localStorage.setItem('mp_calc_state', JSON.stringify(fields));
    els.saved.style.display = 'inline-flex';
    setTimeout(() => els.saved.style.display = 'none', 1500);
  } catch (e) {
    console.error('Local storage error:', e);
  }
}

function toggleVatField() {
  els.osnBox.className = els.taxRegime.value === 'OSN' ? 
    'input-group tax-toggle' : 'input-group tax-toggle hidden';
}

function animateValue(element, start, end, duration = 800, isPercent = false) {
  if (activeAnimations[element.id]) {
    cancelAnimationFrame(activeAnimations[element.id]);
  }
  
  const startTime = performance.now();
  const formatValue = (value) => {
    if (isPercent) return `${value >= 0 ? '+' : ''}${value.toFixed(2)} %`;
    return `${value >= 0 ? '+' : ''}${fmt(value)} ₽`;
  };
  
  const animate = (timestamp) => {
    const elapsed = timestamp - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const current = start + (end - start) * progress;
    
    element.textContent = formatValue(current);
    
    if (progress < 1) {
      activeAnimations[element.id] = requestAnimationFrame(animate);
    } else {
      element.textContent = formatValue(end);
      delete activeAnimations[element.id];
    }
  };
  
  activeAnimations[element.id] = requestAnimationFrame(animate);
}

function render(res) {
  els.kpiProfit.className = res.profitNet >= 0 ? 'ok' : 'err';
  els.kpiMargin.className = res.marginNet >= 0 ? 'ok' : 'err';
  els.kpiRoi.className = res.roi >= 0 ? 'ok' : 'err';
  
  const currentProfit = parseFloat(els.kpiProfit.textContent) || 0;
  const currentMargin = parseFloat(els.kpiMargin.textContent) || 0;
  const currentRoi = parseFloat(els.kpiRoi.textContent) || 0;
  
  animateValue(els.kpiProfit, currentProfit, res.profitNet);
  animateValue(els.kpiMargin, currentMargin, res.marginNet, 800, true);
  animateValue(els.kpiRoi, currentRoi, res.roi, 800, true);
  
  els.kpiBreakEven.textContent = res.breakEven > 0 ? fmtInt(res.breakEven) : '—';
  els.kpiBreakEven.className = res.breakEven > 0 && res.breakEven < res.ordersMonthly ? 'ok' : 'warn';
  
  const rows = [
    ['Выручка после скидки', fmt(res.netRevenue), `Цена ${fmt(res.price)} ₽ - скидка ${Math.round(res.sellerDisc * 100)}%`],
    ['Комиссия маркетплейса', '-' + fmt(res.commission), `Процент: ${Math.round(res.feePct * 100)}%`],
    ['Эквайринг', '-' + fmt(res.acquiring), `Комиссия ${Math.round(res.acquiringPct * 100)}%`],
    ['Дополнительные сборы', '-' + fmt(res.mpOther), 'Штрафы, услуги и т.п.'],
    ['Себестоимость товара', '-' + fmt(res.cogs), 'Закупка и доставка до склада'],
    ['Рекламный бюджет', '-' + fmt(res.ads), `TACoS ${Math.round(res.adsPct * 100)}%`],
    ['Доставка покупателю', '-' + fmt(res.lastMile), `Вес: ${f2(res.weight)} кг`],
    ['Приёмка на склад', '-' + fmt(res.inbound), ''],
    ['Хранение товара', '-' + fmt(res.storage), `Объём: ${(res.vol).toFixed(4)} м³ × ${res.days} дн`],
    ['Маркировка товара', '-' + fmt(res.labeling), ''],
    ['Упаковка и комплектация', '-' + fmt(res.pack), ''],
    ['Возвраты', '-' + fmt(res.expectedReturnsCost), `Процент возвратов: ${Math.round(res.retRate * 100)}%`],
    ['Фиксированные расходы', '-' + fmt(res.fixedPerOrder), 'Аренда, зарплаты, ПО']
  ];
  
  els.details.innerHTML = rows.map(r => `
    <tr>
      <td>${r[0]}</td>
      <td>${r[1]}</td>
      <td class="hint">${r[2] || ''}</td>
    </tr>
  `).join('');
  
  els.profitBT.textContent = fmt(res.profitBeforeTax);
  els.profitBT.className = res.profitBeforeTax >= 0 ? 'ok' : 'err';
  
  els.tax.textContent = '-' + fmt(res.tax);
  els.taxComment.textContent = res.taxComment || '';
  
  els.profitNT.textContent = fmt(res.profitNet);
  els.profitNT.className = res.profitNet >= 0 ? 'ok' : 'err';
  
  els.monthlyRevenue.textContent = fmt(res.monthlyRevenue) + ' ₽';
  els.monthlyProfit.textContent = fmt(res.monthlyProfit) + ' ₽';
  els.monthlyTax.textContent = fmt(res.monthlyTax) + ' ₽';
  els.monthlyMargin.textContent = f2(res.marginNet) + ' %';
  
  if (window.updateCharts) {
    updateCharts(res);
  }
}

function recalcProducts() {
  const results = Calculator.computeAllProducts(els, products);
  if (!results) return;
  
  els.totalProfit.textContent = fmt(results.totalProfitNet) + ' ₽';
  els.avgMargin.textContent = f2(results.avgMargin) + ' %';
  els.topProduct.textContent = results.topProduct || '—';
  els.worstProduct.textContent = results.worstProduct || '—';
  
  if (window.updateProductsChart) {
    updateProductsChart(results);
  }
}

function compareMarketplaces() {
  const results = Calculator.comparePlatforms(els);
  renderComparison(results);
}

function renderComparison(results) {
  const indicators = [
    {name: 'Комиссия, ₽', key: 'commission', type: 'cost'},
    {name: 'Эквайринг, ₽', key: 'acquiring', type: 'cost'},
    {name: 'Логистика, ₽', key: 'lastMile', type: 'cost'},
    {name: 'Хранение, ₽', key: 'storage', type: 'cost'},
    {name: 'Прибыль на заказ, ₽', key: 'profitNet', type: 'profit'},
    {name: 'Маржинальность, %', key: 'marginNet', format: v => v.toFixed(1), type: 'profit'},
    {name: 'ROI, %', key: 'roi', format: v => v.toFixed(1), type: 'profit'}
  ];
  
  let html = '';
  
  indicators.forEach(ind => {
    html += `<tr><td class="indicator">${ind.name}</td>`;
    
    const values = {};
    ['WB', 'OZON', 'YM'].forEach(mp => {
      let value = results[mp][ind.key];
      if (ind.format) value = ind.format(value);
      values[mp] = value;
    });
    
    let bestValue, worstValue;
    if (ind.type === 'profit') {
      bestValue = Math.max(...Object.values(values));
      worstValue = Math.min(...Object.values(values));
    } else {
      bestValue = Math.min(...Object.values(values));
      worstValue = Math.max(...Object.values(values));
    }
    
    ['WB', 'OZON', 'YM'].forEach(mp => {
      let value = values[mp];
      let cellClass = '';
      
      if (value == bestValue) {
        cellClass = 'best-value';
      } else if (value == worstValue) {
        cellClass = 'worst-value';
      }
      
      html += `<td class="${cellClass}">${value}</td>`;
    });
    
    html += '</tr>';
  });
  
  els.comparisonBody.innerHTML = html;
  els.comparisonSection.classList.remove('hidden');
  els.comparisonSection.scrollIntoView({ behavior: 'smooth' });
}

function recalcAndRender() {
  const res = Calculator.compute(els);
  render(res);
  saveLocal();
  els.comparisonSection.classList.add('hidden');
}

function exportToPdf() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('p', 'mm', 'a4');
  const element = document.querySelector('.container');
  
  html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false
  }).then(canvas => {
    const imgData = canvas.toDataURL('image/png');
    const imgWidth = 210;
    const pageHeight = 297;
    const imgHeight = canvas.height * imgWidth / canvas.width;
    let heightLeft = imgHeight;
    let position = 0;
    
    doc.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
    
    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      doc.addPage();
      doc.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }
    
    doc.save('расчет-экономики.pdf');
  });
}

function exportToExcel() {
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const tbody = document.createElement('tbody');
  
  const headRow = document.createElement('tr');
  ['Показатель', 'Значение'].forEach(text => {
    const th = document.createElement('th');
    th.textContent = text;
    headRow.appendChild(th);
  });
  thead.appendChild(headRow);
  
  const rows = [
    ['Прибыль на заказ', els.kpiProfit.textContent],
    ['Маржинальность', els.kpiMargin.textContent],
    ['ROI', els.kpiRoi.textContent],
    ['Точка безубыточности', els.kpiBreakEven.textContent],
    ['Выручка за месяц', els.monthlyRevenue.textContent],
    ['Прибыль за месяц', els.monthlyProfit.textContent],
    ['Налоги за месяц', els.monthlyTax.textContent],
    ['Рентабельность', els.monthlyMargin.textContent]
  ];
  
  rows.forEach(row => {
    const tr = document.createElement('tr');
    row.forEach(text => {
      const td = document.createElement('td');
      td.textContent = text;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  
  table.appendChild(thead);
  table.appendChild(tbody);
  
  let csv = '';
  const rowsCSV = table.querySelectorAll('tr');
  
  rowsCSV.forEach(row => {
    const cols = row.querySelectorAll('th, td');
    const rowData = Array.from(cols).map(cell => `"${cell.textContent.replace(/"/g, '""')}"`);
    csv += rowData.join(';') + '\n';
  });
  
  const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'расчет-экономики.csv';
  link.click();
}

function addProduct() {
  const newId = Date.now();
  const newProduct = {
    id: newId,
    name: `Товар ${products.length + 1}`,
    price: 1990,
    cogs: 650,
    weight: 0.5,
    dimL: 25,
    dimW: 18,
    dimH: 8,
    sellerDisc: Number(els.sellerDisc.value) || 10
  };
  
  products.push(newProduct);
  renderProductsList();
}

function deleteProduct(id) {
  products = products.filter(p => p.id !== id);
  renderProductsList();
}

function renderProductsList() {
  els.productsList.innerHTML = '';
  
  products.forEach((product, index) => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td><input type="text" class="product-name" placeholder="Название" value="${product.name}"></td>
      <td><input type="number" min="0" step="0.01" class="product-price" value="${product.price}"></td>
      <td><input type="number" min="0" step="0.01" class="product-cogs" value="${product.cogs}"></td>
      <td><input type="number" min="0" step="0.001" class="product-weight" value="${product.weight}"></td>
      <td>
        <div class="dimensions-grid">
          <input type="number" min="0" step="0.1" class="product-dimL" value="${product.dimL}" placeholder="Д">
          <input type="number" min="0" step="0.1" class="product-dimW" value="${product.dimW}" placeholder="Ш">
          <input type="number" min="0" step="0.1" class="product-dimH" value="${product.dimH}" placeholder="В">
        </div>
      </td>
      <td>
        <button class="btn sec delete-product" data-id="${product.id}" style="padding: 8px 12px;">
          <span>🗑️</span>
        </button>
      </td>
    `;
    
    els.productsList.appendChild(row);
  });
  
  document.querySelectorAll('.product-name').forEach((el, i) => {
    el.addEventListener('change', (e) => {
      products[i].name = e.target.value;
    });
  });
  
  document.querySelectorAll('.product-price').forEach((el, i) => {
    el.addEventListener('change', (e) => {
      products[i].price = Number(e.target.value);
    });
  });
  
  document.querySelectorAll('.product-cogs').forEach((el, i) => {
    el.addEventListener('change', (e) => {
      products[i].cogs = Number(e.target.value);
    });
  });
  
  document.querySelectorAll('.product-weight').forEach((el, i) => {
    el.addEventListener('change', (e) => {
      products[i].weight = Number(e.target.value);
    });
  });
  
  document.querySelectorAll('.product-dimL').forEach((el, i) => {
    el.addEventListener('change', (e) => {
      products[i].dimL = Number(e.target.value);
    });
  });
  
  document.querySelectorAll('.product-dimW').forEach((el, i) => {
    el.addEventListener('change', (e) => {
      products[i].dimW = Number(e.target.value);
    });
  });
  
  document.querySelectorAll('.product-dimH').forEach((el, i) => {
    el.addEventListener('change', (e) => {
      products[i].dimH = Number(e.target.value);
    });
  });
  
  document.querySelectorAll('.delete-product').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = Number(e.target.closest('button').dataset.id);
      deleteProduct(id);
    });
  });
}

function initTheme() {
  const savedTheme = localStorage.getItem('theme') || 'dark';
  if (savedTheme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    els.themeToggle.innerHTML = '🌙';
  } else {
    els.themeToggle.innerHTML = '🌓';
  }
}

function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') !== 'light';
  
  if (isDark) {
    html.setAttribute('data-theme', 'light');
    localStorage.setItem('theme', 'light');
    els.themeToggle.innerHTML = '🌙';
  } else {
    html.removeAttribute('data-theme');
    localStorage.setItem('theme', 'dark');
    els.themeToggle.innerHTML = '🌓';
  }
}

function initEventListeners() {
  ['mp', 'model'].forEach(id => {
    els[id].addEventListener('change', () => { 
      Calculator.applyPreset(els);
      recalcAndRender(); 
    });
  });
  
  Object.keys(els).forEach(k => {
    const el = els[k];
    if (!el || !('value' in el)) return;
    
    el.addEventListener('input', () => {
      if (el === els.taxRegime) toggleVatField();
    });
    
    el.addEventListener('change', recalcAndRender);
  });
  
  els.scenarioSelect.addEventListener('change', (e) => {
    const scenario = e.target.value;
    if (scenario && Calculator.SCENARIOS[scenario]) {
      Calculator.applyScenario(els, scenario);
      recalcAndRender();
    }
  });
  
  els.saveScenario.addEventListener('click', () => {
    const name = prompt('Введите название сценария:');
    if (name) {
      const key = name.toLowerCase().replace(/\s+/g, '_');
      Calculator.SCENARIOS[key] = {
        name,
        sellerDisc: Number(els.sellerDisc.value),
        adsPct: Number(els.adsPct.value),
        retRate: Number(els.retRate.value),
        ordersMonthly: Number(els.ordersMonthly.value)
      };
      
      const option = document.createElement('option');
      option.value = key;
      option.textContent = name;
      els.scenarioSelect.appendChild(option);
      
      alert(`Сценарий "${name}" сохранён!`);
    }
  });
  
  els.calc.addEventListener('click', recalcAndRender);
  els.reset.addEventListener('click', () => { 
    Calculator.applyPreset(els); 
    recalcAndRender(); 
  });
  els.compareBtn.addEventListener('click', compareMarketplaces);
  els.exportPdf.addEventListener('click', exportToPdf);
  els.exportExcel.addEventListener('click', exportToExcel);
  els.themeToggle.addEventListener('click', toggleTheme);
  els.addProduct.addEventListener('click', addProduct);
  els.calcProducts.addEventListener('click', recalcProducts);
  
  els.priceSensitivity.addEventListener('input', (e) => {
    els.priceValue.textContent = fmt(e.target.value);
    els.price.value = e.target.value;
    recalcAndRender();
  });
  
  els.ordersSensitivity.addEventListener('input', (e) => {
    els.ordersValue.textContent = fmtInt(e.target.value);
    els.ordersMonthly.value = e.target.value;
    recalcAndRender();
  });
  
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabId = `${tab.dataset.tab}Tab`;
      document.querySelectorAll('.tab-content').forEach(t => t.classList.add('hidden'));
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      $(tabId).classList.remove('hidden');
      tab.classList.add('active');
    });
  });
}

const f2 = (n) => Number(n || 0).toFixed(2);
const fmt = (n) => new Intl.NumberFormat('ru-RU', { 
  minimumFractionDigits: 2, 
  maximumFractionDigits: 2 
}).format(Number(n || 0));

const fmtInt = (n) => new Intl.NumberFormat('ru-RU').format(Number(n || 0));

document.addEventListener('DOMContentLoaded', initApp);
