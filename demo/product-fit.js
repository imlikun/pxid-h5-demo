(function () {
  const variants = [
    { slug:'p5-long-seat', id:'long-seat', shelf:'p5-parts', model:'Mantis P5', name:'Mantis P5 加长坐垫' },
    { slug:'p5-bottle-cage', id:'bottle', shelf:'p5-parts' },
    { slug:'p4-lcd-display', id:'display', shelf:'p4-parts', model:'Mantis P4', name:'Mantis P4 LCD 骑行仪表' },
    { slug:'p4-phone-mount', id:'city-stand', shelf:'p4-parts' },
  ].map(variant => ({ ...variant, cover:'./assets/v2/' + variant.slug + '.webp' }));

  window.PXIDProductFit = {
    forShelf: shelf => variants.filter(variant => variant.shelf === shelf),
    forPage: slug => variants.find(variant => variant.slug === slug),
  };
})();
