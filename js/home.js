// The homepage film, shot by shot. T runs 0..11, one unit per chapter of the page.
import { Film } from './film.js';
import hero from './shots/hero.js';
import rough from './shots/ground.js';
import plan from './shots/plan.js';
import way from './shots/way.js';
import core from './shots/core.js';
import dig from './shots/dig.js';
import hats from './shots/hats.js';
import kinds from './shots/kinds.js';
import city from './shots/city.js';
import road from './shots/road.js';

export class Home extends Film {
  constructor(world, pack) { super(world, pack); for (const shot of [hero, rough, plan, way, core, dig, hats, kinds, city, road]) [shot(this)].flat().forEach(s => this.add(s)); }
  /** the four kinds of work arrive in a second download */
  kinds(pack) { Object.assign(this.k.p, pack); (this.build || []).forEach(f => f()); this.build = []; }
}
