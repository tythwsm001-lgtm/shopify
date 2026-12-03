for (const comparison of document.querySelectorAll('.tyt-compare')) {
  const picker = comparison.querySelector('.tyt-compare__picker');
  if (!picker || typeof picker.showModal !== 'function') continue;

  const form = picker.querySelector('form');
  const options = picker.querySelector('.tyt-compare__picker-options');
  const confirm = picker.querySelector('[data-picker-confirm]');
  const title = picker.querySelector('[data-picker-title]');
  let edit;

  function productHeaders(table) {
    return [...table.querySelectorAll('thead [data-compare-handle]')];
  }

  function availableProducts(group, table) {
    const selected = new Set(productHeaders(table).map((header) => header.dataset.compareHandle));
    return [...group.querySelectorAll('template[data-compare-product]')].filter(
      (item) => !selected.has(item.dataset.compareProduct)
    );
  }

  function openPicker(group, table, column) {
    const available = availableProducts(group, table);
    if (!available.length) return;

    const replacing = Boolean(column);
    const size = group.dataset.receiverSize + '″';
    title.textContent = replacing ? 'Replace with a ' + size + ' ball mount' : 'Add a ' + size + ' ball mount';
    confirm.textContent = replacing ? 'Replace' : 'Add to comparison';
    options.replaceChildren(...available.map((item, index) => {
      const option = document.createElement('label');
      const radio = document.createElement('input');
      radio.type = 'radio';
      radio.name = 'compareProduct';
      radio.value = item.dataset.compareProduct;
      radio.checked = index === 0;
      radio.required = true;
      option.append(radio);

      const featuredImage = item.content.querySelector('[data-compare-content="model"] img');
      if (featuredImage) {
        const thumbnail = featuredImage.cloneNode();
        thumbnail.sizes = '52px';
        option.append(thumbnail);
      }

      const name = document.createElement('span');
      name.textContent = item.dataset.title;
      option.append(name);
      return option;
    }));
    edit = { group, table, column, available };
    picker.showModal();
    options.scrollTop = 0;
    options.querySelector('input:checked').focus();
  }

  function addColumnActions(group, table, header) {
    const actions = document.createElement('div');
    actions.className = 'tyt-compare__column-actions';
    const replace = document.createElement('button');
    replace.type = 'button';
    replace.textContent = 'Replace';
    replace.dataset.compareReplace = '';
    replace.addEventListener('click', () => openPicker(group, table, header));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.dataset.compareRemove = '';
    remove.addEventListener('click', () => {
      const columnIndex = header.cellIndex;
      preserveGroupAnchor(group, header);
      for (const row of table.rows) row.deleteCell(columnIndex);
      syncControls(group, table);
      group.querySelector('.tyt-compare__add').focus({ preventScroll: true });
    });
    actions.append(replace, remove);
    header.append(actions);
  }

  function preserveGroupAnchor(group, header) {
    if (header?.id && location.hash === '#' + header.id) {
      history.replaceState(history.state, '', '#' + group.id);
      syncReceiver();
    }
  }

  function syncReceiver() {
    const anchor = document.getElementById(location.hash.slice(1));
    comparison.dataset.activeReceiver = anchor?.closest('.tyt-compare__group')?.dataset.receiverSize || '2';
  }

  function syncControls(group, table) {
    const headers = productHeaders(table);
    const canChoose = availableProducts(group, table).length > 0;
    const add = group.querySelector('.tyt-compare__add');
    add.hidden = false;
    add.disabled = !canChoose;
    for (const header of headers) {
      header.querySelector('[data-compare-replace]').disabled = !canChoose;
      header.querySelector('[data-compare-remove]').disabled = headers.length <= 2;
    }
    table.style.setProperty('--compare-product-count', headers.length);
  }

  for (const group of comparison.querySelectorAll('.tyt-compare__group')) {
    const table = group.querySelector('table');
    for (const header of productHeaders(table)) addColumnActions(group, table, header);
    group.querySelector('.tyt-compare__add').addEventListener('click', () => openPicker(group, table));
    syncControls(group, table);
  }
  syncReceiver();
  window.addEventListener('hashchange', syncReceiver);

  picker.querySelector('[data-picker-close]').addEventListener('click', () => picker.close());
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!edit) return;
    const { group, table, column, available } = edit;
    const selection = new FormData(form).get('compareProduct');
    const product = available.find((item) => item.dataset.compareProduct === selection);
    if (!product) return;

    preserveGroupAnchor(group, column);
    const header = document.createElement('th');
    header.scope = 'col';
    header.dataset.compareHandle = product.dataset.compareProduct;
    if (product.dataset.modelCode) header.id = 'compare-' + product.dataset.modelCode;
    header.append(product.content.querySelector('[data-compare-content="model"]').cloneNode(true));
    const columnIndex = column?.cellIndex;
    const headerRow = table.tHead.rows[0];
    if (column) column.replaceWith(header);
    else headerRow.append(header);

    for (const row of table.tBodies[0].rows) {
      const cell = document.createElement('td');
      if (product.dataset.modelCode) cell.className = 'tyt-compare__cell--' + product.dataset.modelCode;
      const content = product.content.querySelector('[data-compare-content="' + row.dataset.compareKey + '"]');
      cell.append(content.cloneNode(true));
      if (column) row.cells[columnIndex].replaceWith(cell);
      else row.append(cell);
    }
    addColumnActions(group, table, header);
    syncControls(group, table);
    picker.close();
    header.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const focus = header.querySelector('[data-compare-replace]:not(:disabled), [data-compare-remove]:not(:disabled)');
    focus?.focus({ preventScroll: true });
  });
}
