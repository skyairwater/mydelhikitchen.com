// Sales Report filters, presets, and jQuery DataTable (grouping, sorting, search, export)
// Dependencies: jQuery, DataTables 2.x (Bootstrap 5), RowGroup, Buttons, JSZip

(function () {
    'use strict';

    document.addEventListener('DOMContentLoaded', function () {
        const form = document.getElementById('salesReportFilterForm');
        const startInput = document.getElementById('startDate');
        const endInput = document.getElementById('endDate');
        const categorySelect = document.getElementById('category');
        const groupBySelect = document.getElementById('salesGroupBy');
        const tableEl = document.getElementById('salesOrdersTable');

        // -----------------------------------------------------------------
        // Date presets & category auto-submit
        // -----------------------------------------------------------------
        if (form && startInput && endInput) {
            if (categorySelect) {
                categorySelect.addEventListener('change', function () {
                    form.submit();
                });
            }

            function fmt(date) {
                const y = date.getFullYear();
                const m = String(date.getMonth() + 1).padStart(2, '0');
                const d = String(date.getDate()).padStart(2, '0');
                return `${y}-${m}-${d}`;
            }

            document.querySelectorAll('.btn-sales-preset').forEach(function (btn) {
                btn.addEventListener('click', function () {
                    const range = btn.getAttribute('data-range');
                    const today = new Date();
                    let start = new Date(today);
                    let end = new Date(today);

                    if (range === '7d') {
                        start.setDate(today.getDate() - 6);
                    } else if (range === 'month') {
                        start = new Date(today.getFullYear(), today.getMonth(), 1);
                    } else if (range === 'lastMonth') {
                        start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                        end = new Date(today.getFullYear(), today.getMonth(), 0);
                    } else if (range === 'year') {
                        start = new Date(today.getFullYear(), 0, 1);
                    }

                    startInput.value = fmt(start);
                    endInput.value = fmt(end);
                    form.submit();
                });
            });
        }

        // -----------------------------------------------------------------
        // jQuery DataTable with RowGroup, Sorting, Search & Export Buttons
        // -----------------------------------------------------------------
        if (!tableEl || typeof $ === 'undefined' || typeof $.fn.DataTable === 'undefined') return;

        function extractCellText(val) {
            if (val == null) return '';
            if (typeof val === 'object') {
                val = val.display != null ? val.display : (val['@data-order'] != null ? val['@data-order'] : '');
            }
            const div = document.createElement('div');
            div.innerHTML = String(val);
            return (div.textContent || '').trim();
        }

        function parseCurrency(val) {
            if (typeof val === 'number') return val;
            const raw = (typeof val === 'object' && val !== null)
                ? (val['@data-order'] != null ? val['@data-order'] : val.display)
                : val;
            const cleaned = String(raw || '').replace(/[^0-9.-]+/g, '');
            const num = parseFloat(cleaned);
            return isNaN(num) ? 0 : num;
        }

        function formatCurrency(num) {
            return '$' + Number(num || 0).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            });
        }

        function groupSrcForColumn(colIdx) {
            return function (row) {
                return extractCellText(row[colIdx]) || '(Empty)';
            };
        }

        // All groups are collapsed by default; track only expanded groups
        const expandedGroups = {};

        const dt = $(tableEl).DataTable({
            pageLength: -1,
            lengthMenu: [[25, 50, 100, -1], [25, 50, 100, 'All']],
            order: [[1, 'desc'], [0, 'desc']],
            layout: {
                topStart: {
                    pageLength: {},
                    buttons: [
                        { extend: 'copyHtml5', text: 'Copy' },
                        { extend: 'csvHtml5', text: 'CSV', title: 'DelhiKitchen_Sales_Report' },
                        { extend: 'excelHtml5', text: 'Excel', title: 'DelhiKitchen_Sales_Report' },
                        { extend: 'print', text: 'Print', title: 'Delhi Kitchen - Sales Report' },
                        {
                            text: 'Expand All',
                            action: function () {
                                const groupCol = groupBySelect && groupBySelect.value !== '' ? parseInt(groupBySelect.value, 10) : null;
                                if (groupCol === null) return;
                                dt.rows({ search: 'applied' }).data().each(function (row) {
                                    const key = extractCellText(row[groupCol]) || '(Empty)';
                                    expandedGroups[key] = true;
                                });
                                dt.draw(false);
                            }
                        },
                        {
                            text: 'Collapse All',
                            action: function () {
                                Object.keys(expandedGroups).forEach(function (k) { delete expandedGroups[k]; });
                                dt.draw(false);
                            }
                        }
                    ]
                },
                topEnd: 'search'
            },
            rowGroup: {
                dataSrc: groupSrcForColumn(1),
                startRender: function (rows, group) {
                    const label = extractCellText(group) || '(Empty)';
                    const isExpanded = !!expandedGroups[label];

                    rows.nodes().each(function (r) {
                        r.style.display = isExpanded ? '' : 'none';
                    });

                    const groupTotal = rows
                        .data()
                        .pluck(7)
                        .reduce(function (sum, val) {
                            return sum + parseCurrency(val);
                        }, 0);

                    const count = rows.count();
                    const arrow = isExpanded ? '▾' : '▸';
                    const row = document.createElement('tr');
                    row.setAttribute('data-group-name', label);
                    row.style.cursor = 'pointer';

                    const td = document.createElement('td');
                    td.colSpan = 8;
                    td.textContent = `${arrow} ${label} (${count} ${count === 1 ? 'order' : 'orders'}) — ${formatCurrency(groupTotal)}`;
                    row.appendChild(td);
                    return row;
                }
            },
            footerCallback: function () {
                const api = this.api();
                const filteredTotal = api
                    .column(7, { search: 'applied' })
                    .data()
                    .reduce(function (sum, val) {
                        return sum + parseCurrency(val);
                    }, 0);

                const footerCell = document.getElementById('salesTableFooterTotal');
                if (footerCell) {
                    footerCell.textContent = formatCurrency(filteredTotal);
                }
            },
            language: {
                emptyTable: 'No sales found for the selected filter and date range.',
                search: 'Search:'
            }
        });

        // Toggle expand / collapse on group header click
        $(tableEl).find('tbody').on('click', 'tr.dtrg-start', function () {
            const name = this.getAttribute('data-group-name');
            if (!name) return;
            expandedGroups[name] = !expandedGroups[name];
            dt.draw(false);
        });

        // Dynamic Group By switcher
        if (groupBySelect) {
            groupBySelect.addEventListener('change', function () {
                Object.keys(expandedGroups).forEach(function (k) { delete expandedGroups[k]; });
                const val = groupBySelect.value;
                if (val === '') {
                    dt.rowGroup().disable();
                    dt.rows().nodes().each(function (r) { r.style.display = ''; });
                    dt.draw();
                } else {
                    const colIdx = parseInt(val, 10);
                    const dir = (colIdx === 0 || colIdx === 1) ? 'desc' : 'asc';
                    dt.rowGroup().dataSrc(groupSrcForColumn(colIdx)).enable();
                    dt.order([[colIdx, dir], [0, 'desc']]).draw();
                }
            });
        }
    });
})();
