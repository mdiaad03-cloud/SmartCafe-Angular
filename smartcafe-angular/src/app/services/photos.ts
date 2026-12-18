const photos:Record<string,string>={
  'iced caramel macchiato':'caramel-macchiato',
  'iced white chocolate mocha':'iced-spanish-latte',
  'flat white':'cappuccino',
  'latte':'cappuccino',
  'mocha':'mocha-frappuccino',
  'java chip frappuccino':'mocha-frappuccino',
  'strawberry acai refresher':'strawberry-refresher',
  'mango dragonfruit refresher':'karkadeh-berry-cooler'
};

export function photo(drink:{name:string,image?:string}){
  if (drink.image && /^(https?:\/\/|\/)/.test(drink.image)) return drink.image;
  const name=drink.name.toLowerCase().trim();
  const file=photos[name] || name.replace(/[^a-z0-9]+/g,'-');
  return 'assets/drinks/'+file+'.jpg';
}
