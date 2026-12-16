if (!customElements.get('tyt-dual-ball-selector')) {
  customElements.define('tyt-dual-ball-selector', class extends HTMLElement {
    connectedCallback() {
      this.root = this.closest('product-info');
      const hasBallColour = Boolean(this.querySelector('[data-dimension="color"]'));
      this.dimensions = hasBallColour ? ['size', 'color', 'addon'] : ['size', 'addon'];
      const bases = hasBallColour
        ? { PP3PL30049: ['2', 'gold'], TC09TY001: ['2', 'black'], PP3PL30050: ['2.5', 'gold'], TC09TY002: ['2.5', 'black'] }
        : { PP3PL30039: ['2'], PP3PL30054: ['2.5'] };
      const addons = {'':'none',PP3PL440001:'straps','RC-1-30-BBL':'rope',B0GS57W3KL:'lock',PP3PL30046:'extender'};
      try {
        const raw = JSON.parse(this.querySelector('[data-variants]').textContent);
        this.variants = raw.map(v => {const parts=v.sku.split('+').map(s=>s.trim());const b=bases[parts[0]],addon=addons[parts[1]||''];if(!b||!addon||parts.length>2)throw Error('Unknown SKU');return {...v,size:b[0],color:b[1],addon};});
        if(new Set(this.variants.map(v=>[v.size,v.color,v.addon].join('|'))).size!==this.variants.length)throw Error('Duplicate combination');
        if(!this.root || !this.selected())return;
      } catch {return;}
      const params = new URLSearchParams(window.location.search);
      const hasExplicitVariant = params.get('variant') === String(this.selected().id) || Boolean(params.get('option_values'));
      this.toggleAttribute('data-awaiting-size', !hasExplicitVariant);
      this.guardPurchase = (event) => {
        if (this.hasAttribute('data-awaiting-size') && event.target.matches('form[data-type="add-to-cart-form"]')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          this.querySelector('[data-dimension="size"] input:enabled')?.focus();
        }
      };
      this.root.addEventListener('submit', this.guardPurchase, true);
      this.onChange=this.change.bind(this);
      this.addEventListener('change',this.onChange);
      this.observer=new MutationObserver(()=>{const id=this.selected()?.id;if(id && id!==this.renderedId)this.sync(true);});
      this.observer.observe(this.root,{childList:true,subtree:true});
      this.sync();
      this.hidden=false;
      this.root.classList.add('tyt-dual-ready');
    }
    disconnectedCallback() {
      this.observer?.disconnect();
      clearTimeout(this.timer);
      this.removeEventListener('change', this.onChange);
      this.root?.removeEventListener('submit', this.guardPurchase, true);
      this.root?.classList.remove('tyt-dual-ready');
    }
    selected(){try{return JSON.parse(this.root.querySelector('variant-selects [data-selected-variant]').textContent);}catch{return null;}}
    values(){return Object.fromEntries(this.dimensions.map(d=>[d,this.querySelector(`[data-dimension=${d}] input:checked`)?.value]));}
    matching(s){return this.variants.find(v=>v.size===s.size&&v.color===s.color&&v.addon===s.addon);}
    sync(confirmedSize = false){
      const v=this.variants.find(v=>v.id===this.selected()?.id);if(!v)return;
      if (confirmedSize) this.removeAttribute('data-awaiting-size');
      const awaitingSize = this.hasAttribute('data-awaiting-size');
      this.renderedId=v.id;clearTimeout(this.timer);this.busy=false;this.setAttribute('aria-busy','false');this.dataset.state='success';
      for(const d of this.dimensions)for(const input of this.querySelectorAll(`[data-dimension=${d}] input`))input.checked=!awaitingSize && input.value===v[d];
      this.availability();
      this.querySelector('.tyt-dual-status').textContent=awaitingSize ? this.dataset.chooseSize : this.wasReset ? this.dataset.reset : '';this.wasReset=false;
    }
    availability(){
      const s=this.values();
      for(const d of this.dimensions)for(const input of this.querySelectorAll(`[data-dimension=${d}] input`)){
        const candidate={...s,[d]:input.value};
        const available=d==='addon'?this.matching(candidate)?.available:this.variants.some(v=>v.size===candidate.size&&(d==='size'||v.color===candidate.color)&&v.available);
        input.disabled = !!this.busy || !available || (d !== 'size' && this.hasAttribute('data-awaiting-size'));
      }
      this.querySelector('[data-extender-note]').hidden=s.size!=='2.5';
    }
    change(event){
      event.stopPropagation();if(!event.target.matches('input'))return;
      const s = this.values();
      if (this.hasAttribute('data-awaiting-size')) {
        if (this.dimensions.includes('color')) s.color = 'gold';
        s.addon = 'straps';
      }
      let v=this.matching(s);
      this.wasReset=false;
      if(!v?.available){v=this.matching({...s,addon:'none'});this.wasReset=true;}
      if(!v?.available){this.sync();return;}
      const native=this.root.querySelector('variant-selects');
      const input=Array.from(native.querySelectorAll('input[type=radio]')).find(i=>i.value===v.title);
      const select=native.querySelector('select');
      if(!input&&!select){this.sync();return;}
      if(v.id===this.renderedId){this.sync(true);return;}
      this.busy=true;this.setAttribute('aria-busy','true');this.dataset.state='loading';this.availability();this.querySelector('.tyt-dual-status').textContent=this.dataset.loading;
      this.timer=setTimeout(()=>{this.sync();this.dataset.state='error';this.querySelector('.tyt-dual-status').textContent=this.dataset.error;},20000);
      if(input){input.checked=true;input.dispatchEvent(new Event('change',{bubbles:true}));}
      else{select.value=v.title;select.dispatchEvent(new Event('change',{bubbles:true}));}
    }
  });
}
