if (!customElements.get('tyt-card-variants')) {
  customElements.define('tyt-card-variants', class extends HTMLElement {
    connectedCallback() {
      if (this.picker) return;

      const select = this.querySelector('select');
      const checkout = this.closest('form')?.querySelector('button[type="submit"]');
      if (!select || !checkout) return;

      const card = this.closest('.tyt-ball-mount-card');
      const basePrice = card?.querySelector('[data-card-base-price]');
      const variantPrice = card?.querySelector('[data-card-variant-price]');
      const image = card?.querySelector('.card__media img');
      const media = image?.parentElement;
      const originalImage = image && {
        src: image.getAttribute('src'),
        srcset: image.getAttribute('srcset'),
        alt: image.alt,
      };

      const picker = document.createElement('details');
      picker.className = 'tyt-card-variants__picker';
      const summary = document.createElement('summary');
      const selection = document.createElement('span');
      selection.className = 'tyt-card-variants__selection';
      summary.append(selection);
      const choices = document.createElement('ul');
      choices.className = 'tyt-card-variants__choices';
      const buttons = new Map();

      for (const option of select.options) {
        if (!option.value || option.disabled) continue;
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = option.dataset.label;
        button.addEventListener('click', () => {
          select.value = option.value;
          select.dispatchEvent(new Event('change', { bubbles: true }));
          picker.open = false;
          summary.focus();
        });
        item.append(button);
        choices.append(item);
        buttons.set(option.value, button);
      }

      const update = () => {
        const option = select.selectedOptions[0];
        const hasSelection = Boolean(option?.value);
        selection.textContent = hasSelection ? option.dataset.label : 'Choose an option';
        checkout.disabled = !hasSelection;
        for (const [value, button] of buttons) {
          button.setAttribute('aria-pressed', String(value === select.value));
        }
        if (hasSelection && basePrice && variantPrice) {
          const price = document.createElement('strong');
          price.textContent = option.dataset.price;
          variantPrice.replaceChildren(price);
          if (option.dataset.comparePrice) {
            const comparePrice = document.createElement('s');
            comparePrice.textContent = option.dataset.comparePrice;
            variantPrice.prepend(comparePrice);
          }
          basePrice.hidden = true;
          variantPrice.hidden = false;
        }
        if (!image) return;

        const variantImage = option?.dataset.image;
        media.classList.toggle('media--hover-effect', !variantImage);
        media.classList.toggle('tyt-card-variant-image', Boolean(variantImage));
        image.srcset = variantImage
          ? option.dataset.imageSmall + ' 320w, ' + variantImage + ' 640w'
          : originalImage.srcset;
        image.src = variantImage || originalImage.src;
        image.alt = option?.dataset.imageAlt || originalImage.alt;
      };

      picker.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && picker.open) {
          picker.open = false;
          summary.focus();
        }
      });
      picker.addEventListener('focusout', (event) => {
        // Some browsers do not focus a tapped button before firing its click.
        if (event.relatedTarget && !picker.contains(event.relatedTarget)) picker.open = false;
      });
      select.addEventListener('change', update);
      picker.append(summary, choices);
      this.append(picker);
      this.picker = picker;
      select.hidden = true;
      update();
    }
  });

  document.addEventListener('pointerdown', (event) => {
    for (const picker of document.querySelectorAll('.tyt-card-variants__picker[open]')) {
      if (!picker.contains(event.target)) picker.open = false;
    }
  });
}

if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.addEventListener('pointerover', (event) => {
    if (event.pointerType !== 'mouse') return;
    const card = event.target.closest('.tyt-ball-mount-card');
    const template = card?.querySelector('template[data-tyt-hover-image]');
    const media = template?.previousElementSibling;
    if (!media || media.classList.contains('tyt-card-variant-image') || template.dataset.loading) return;

    const secondaryImage = document.importNode(template.content.querySelector('img'), true);
    template.dataset.loading = 'true';
    secondaryImage.loading = 'eager';
    secondaryImage.decode().then(() => {
      media.append(secondaryImage);
      template.remove();
    }).catch(() => {
      template.remove();
    });
  });
}
