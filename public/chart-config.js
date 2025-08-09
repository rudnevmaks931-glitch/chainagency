const ChartConfig = {
  expensesChart: null,
  productsChart: null,
  sensitivityChart: null,
  forecastChart: null,
  distributionChart: null,
  breakEvenChart: null,
  returnsChart: null,

  init() {
  },

  updateCharts(res) {
    this.updateExpensesChart(res);
    this.updateSensitivityChart(res);
    this.updateForecastChart(res);
    this.updateDistributionChart(res);
    this.updateBreakEvenChart(res);
    this.updateReturnsChart(res);
  },

  updateExpensesChart(res) {
    const ctx = document.getElementById('expensesChart').getContext('2d');
    const data = {
      labels: ['Прибыль', 'Комиссии', 'Логистика', 'Реклама', 'Налоги', 'Себестоимость', 'Фикс-расходы'],
      datasets: [{
        data: [
          Math.max(0, res.profitNet),
          res.commission + res.acquiring,
          res.lastMile + res.storage,
          res.ads,
          res.tax,
          res.cogs,
          res.fixedPerOrder
        ],
        backgroundColor: [
          '#38e29b',
          '#D77D31',
          '#4d8df5',
          '#f7c325',
          '#ff6b6b',
          '#a1abc0',
          '#7e5bef'
        ]
      }]
    };

    if (this.expensesChart) {
      this.expensesChart.data = data;
      this.expensesChart.update();
    } else {
      this.expensesChart = new Chart(ctx, {
        type: 'doughnut',
        data: data,
        options: {
          cutout: '70%',
          plugins: {
            legend: { 
              position: 'right',
              labels: {
                padding: 20,
                usePointStyle: true,
                pointStyle: 'circle'
              }
            },
            tooltip: { 
              callbacks: {
                label: ctx => `${ctx.label}: ${fmt(ctx.raw)} ₽ (${((ctx.raw / res.netRevenue) * 100).toFixed(1)}%)`
              }
            }
          },
          animation: { 
            animateScale: true,
            animateRotate: true
          }
        }
      });
    }
  },

  updateProductsChart(results) {
    const ctx = document.getElementById('productsChart').getContext('2d');
    
    if (this.productsChart) {
      this.productsChart.destroy();
    }
    
    const labels = results.productResults.map(p => p.name);
    const profitData = results.productResults.map(p => p.profitNet);
    const marginData = results.productResults.map(p => p.marginNet);
    
    this.productsChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Прибыль на заказ (₽)',
            data: profitData,
            backgroundColor: '#D77D31',
            borderColor: '#ffaa5e',
            borderWidth: 1
          },
          {
            label: 'Маржинальность (%)',
            data: marginData,
            type: 'line',
            borderColor: '#38e29b',
            backgroundColor: 'transparent',
            borderWidth: 2,
            pointRadius: 4,
            pointBackgroundColor: '#38e29b',
            yAxisID: 'y1'
          }
        ]
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Прибыль (₽)'
            }
          },
          y1: {
            beginAtZero: true,
            position: 'right',
            title: {
              display: true,
              text: 'Маржинальность (%)'
            },
            grid: {
              drawOnChartArea: false
            }
          }
        }
      }
    });
  },
  
  updateSensitivityChart(res) {
    const ctx = document.getElementById('sensitivityChart').getContext('2d');
    
    if (this.sensitivityChart) {
      this.sensitivityChart.destroy();
    }
    
    const pricePoints = [];
    const profitPoints = [];
    
    const minPrice = Math.max(100, res.price * 0.5);
    const maxPrice = res.price * 2;
    const step = (maxPrice - minPrice) / 10;
    
    for (let p = minPrice; p <= maxPrice; p += step) {
      const newRes = Calculator.compute({ price: p });
      pricePoints.push(p);
      profitPoints.push(newRes.profitNet);
    }
    
    this.sensitivityChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: pricePoints.map(p => fmt(p)),
        datasets: [{
          label: 'Прибыль на заказ (₽)',
          data: profitPoints,
          borderColor: '#38e29b',
          backgroundColor: 'rgba(56, 226, 155, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.3
        }]
      },
      options: {
        responsive: true,
        plugins: {
          title: {
            display: true,
            text: 'Зависимость прибыли от цены'
          }
        },
        scales: {
          x: {
            title: {
              display: true,
              text: 'Цена продажи (₽)'
            }
          },
          y: {
            title: {
              display: true,
              text: 'Прибыль (₽)'
            }
          }
        }
      }
    });
  },
  
  updateForecastChart(res) {
    const ctx = document.getElementById('forecastChart').getContext('2d');
    
    if (this.forecastChart) {
      this.forecastChart.destroy();
    }
    
    const months = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
    const profitData = [];
    
    for (let i = 0; i < 12; i++) {
      const growth = 1 + (i * 0.05);
      profitData.push(res.monthlyProfit * growth);
    }
    
    this.forecastChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: months,
        datasets: [{
          label: 'Прогноз прибыли',
          data: profitData,
          backgroundColor: 'rgba(56, 226, 155, 0.6)',
          borderColor: '#38e29b',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            display: false
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Прибыль (₽)'
            }
          }
        }
      }
    });
  },
  
  updateDistributionChart(res) {
    const ctx = document.getElementById('distributionChart').getContext('2d');
    
    if (this.distributionChart) {
      this.distributionChart.destroy();
    }
    
    const data = [
      res.commission + res.acquiring,
      res.lastMile + res.storage,
      res.ads,
      res.tax,
      res.cogs,
      res.fixedPerOrder
    ];
    
    this.distributionChart = new Chart(ctx, {
      type: 'polarArea',
      data: {
        labels: ['Комиссии', 'Логистика', 'Реклама', 'Налоги', 'Себестоимость', 'Фикс-расходы'],
        datasets: [{
          data: data,
          backgroundColor: [
            'rgba(215, 125, 49, 0.6)',
            'rgba(77, 141, 245, 0.6)',
            'rgba(247, 195, 37, 0.6)',
            'rgba(255, 107, 107, 0.6)',
            'rgba(161, 171, 192, 0.6)',
            'rgba(126, 91, 239, 0.6)'
          ],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'right'
          },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.label}: ${fmt(ctx.raw)} ₽`
            }
          }
        }
      }
    });
  },
  
  updateBreakEvenChart(res) {
    const ctx = document.getElementById('breakEvenChart').getContext('2d');
    
    if (this.breakEvenChart) {
      this.breakEvenChart.destroy();
    }
    
    const orders = [];
    const costs = [];
    const revenue = [];
    const breakEvenPoint = res.breakEven;
    
    for (let i = 0; i <= res.ordersMonthly * 2; i += 100) {
      orders.push(i);
      costs.push(res.fixedMonthly + (res.variableCosts * i));
      revenue.push(res.netRevenue * i);
    }
    
    this.breakEvenChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: orders,
        datasets: [
          {
            label: 'Общие расходы',
            data: costs,
            borderColor: '#ff6b6b',
            backgroundColor: 'rgba(255, 107, 107, 0.1)',
            borderWidth: 2,
            fill: true
          },
          {
            label: 'Выручка',
            data: revenue,
            borderColor: '#38e29b',
            backgroundColor: 'rgba(56, 226, 155, 0.1)',
            borderWidth: 2,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        scales: {
          x: {
            title: {
              display: true,
              text: 'Количество заказов'
            }
          },
          y: {
            title: {
              display: true,
              text: 'Сумма (₽)'
            }
          }
        },
        plugins: {
          annotation: {
            annotations: {
              line1: {
                type: 'line',
                mode: 'vertical',
                scaleID: 'x',
                value: breakEvenPoint,
                borderColor: '#ff6b6b',
                borderWidth: 2,
                label: {
                  enabled: true,
                  content: `Точка безубыт.: ${breakEvenPoint}`,
                  position: 'top'
                }
              }
            }
          }
        }
      }
    });
  },
  
  updateReturnsChart(res) {
    const ctx = document.getElementById('returnsChart').getContext('2d');
    
    if (this.returnsChart) {
      this.returnsChart.destroy();
    }
    
    const data = {
      good: 100 - res.retRate * 100,
      returns: res.retRate * 100 * (1 - res.writeOffPct/100),
      writeOff: res.retRate * 100 * (res.writeOffPct/100)
    };
    
    this.returnsChart = new Chart(ctx, {
      type: 'pie',
      data: {
        labels: ['Успешные продажи', 'Возвраты', 'Списания'],
        datasets: [{
          data: [data.good, data.returns, data.writeOff],
          backgroundColor: [
            'rgba(56, 226, 155, 0.6)',
            'rgba(247, 195, 37, 0.6)',
            'rgba(255, 107, 107, 0.6)'
          ],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'right'
          },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.label}: ${ctx.raw.toFixed(1)}%`
            }
          }
        }
      }
    });
  }
};

function fmt(n) {
  return new Intl.NumberFormat('ru-RU', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  }).format(Number(n || 0));
}

if (typeof Calculator !== 'undefined' && typeof Chart !== 'undefined') {
  window.ChartConfig = ChartConfig;
  window.updateCharts = ChartConfig.updateCharts.bind(ChartConfig);
  window.updateProductsChart = ChartConfig.updateProductsChart.bind(ChartConfig);
} else {
  console.error("Required dependencies are missing");
}
