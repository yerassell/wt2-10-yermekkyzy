const rowsContainer = document.querySelector('#rows');
const rowTemplate = document.querySelector('#row-template');
const addButton = document.querySelector('#add-row');
const MAX_ROWS = 10;

if (rowsContainer && rowTemplate && addButton) {
  const rows = () => [...rowsContainer.querySelectorAll('.course-row')];

  function refresh() {
    const count = rows().length;
    addButton.disabled = count >= MAX_ROWS;
    rows().forEach((row, index) => {
      row.querySelector('.remove-row')?.setAttribute('aria-label', `Remove course ${index + 1}`);
    });
  }

  addButton.addEventListener('click', () => {
    if (rows().length >= MAX_ROWS) return;
    rowsContainer.append(rowTemplate.content.cloneNode(true));
    refresh();
  });

  rowsContainer.addEventListener('click', (event) => {
    const button = event.target.closest('.remove-row');
    if (!button) return;
    if (rows().length === 1) return; 
    button.closest('.course-row').remove();
    refresh();
  });

  refresh();
}