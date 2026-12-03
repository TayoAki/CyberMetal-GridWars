// Fixed hero reels: ability name, icon, underlying Classic GridWars chip.
const hero = (id, name, role, element, color, abilities) => ({ id, name, role, element, color, abilities: abilities.map(([name, icon, key]) => ({ name, icon, key })) });
export const HEROES = [
 hero('torren','Torren','Vanguard','null','#ffa954',[['Earthbreaker','◆','shockwave'],['Iron rush','➤','dashatk'],['Stoneguard','⬡','barr100'],['Second wind','✚','recov50']]),
 hero('vey','Vey','Ranger','wood','#a8dd79',[['Hawkeye volley','➶','cannon'],['Scattershot','⋔','spreader'],['Vine arc','❧','boomer1'],['Field remedy','✚','recov50']]),
 hero('sable','Sable','Arcanist','null','#bd97ff',[['Astral collapse','✦','hicannon'],['Starfall','✧','snglbomb'],['Ward','⬡','barr100'],['Mend','✚','recov80']]),
 hero('brann','Brann','Paladin','null','#ffe3a1',[['Oathkeeper','✦','shockwave'],['Shield charge','➤','dashatk'],['Aegis','⬡','barr100'],['Restore','✚','recov80']]),
 hero('nyx','Nyx','Assassin','null','#ff7893',[['Shadow execution','⚔','stepsword'],['Shadow dash','➤','dashatk'],['Blade fan','⋔','spreader'],['Vanish','⬡','barrier']]),
 hero('ember','Ember','Pyromancer','fire','#ff8b56',[['Phoenix eruption','♨','heatshot'],['Firebomb','✹','lavaball'],['Flame wave','≈','redwave'],['Phoenix','✚','recov50']]),
 hero('volt','Volt','Storm monk','elec','#83eaff',[['Storm circuit','ϟ','zapring3'],['Thunder rush','➤','dashatk'],['Storm blade','⚔','elecsword'],['Static shell','⬡','barrier']]),
 hero('iris','Iris','Frost witch','aqua','#a3deff',[['Winter prison','❄','bubbler'],['Icefall','◆','iceball'],['Tidal surge','≈','wave'],['Iceguard','⬡','barr100']]),
 hero('rook','Rook','Artificer','null','#ffc274',[['Pocket sentry','⊙','hicannon'],['Scrap bomb','✹','snglbomb'],['Rocket fist','➤','dashatk'],['Repair','✚','recov50']]),
 hero('mira','Mira','Wind dancer','null','#77e3cd',[['Cyclone dance','≋','airshot3'],['Cyclone','◎','tornado'],['Windstep','➤','dashatk'],['Breath','✚','recov50']]),
 hero('thorn','Thorn','Wildkeeper','wood','#b3e077',[['Briar cage','❧','boomer1'],['Root spear','♠','lance'],['Wild surge','≈','mudwave'],['Regrowth','✚','recov80']]),
 hero('lumen','Lumen','Sun priest','null','#ffe688',[['Dawn sanctuary','✦','cannon'],['Dawn wave','≈','shockwave'],['Halo','⬡','barr100'],['Rally','✚','recov120']]),
];
export const DISTRICTS = [
 { name:'Arrival Plaza', faction:'Scrap Gang', map:'briar', area:'boot', villains:['scrapboss','scraprunner','scrapgunner'] },
 { name:'Metro Junction', faction:'Static Brood', map:'brook', area:'coolant', villains:['tunnelqueen','tunnelcrawler','tunnelspitter'] },
 { name:'Skyline Relay', faction:'Null Syndicate', map:'crownwood', area:'rival', villains:['nullregent','nullguard','nulldrone'] },
];
