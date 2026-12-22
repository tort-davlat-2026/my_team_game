import { isHidden } from '../sim/core/geometry.js';
import { isVisibleTo } from '../sim/core/Vision.js';

/** Dushman texnikasi, uning izi, radar belgisi va nishon uchun bitta ko'rish qoidasi. */
export function visibleOnMap(world, viewer, entity) {
  return !viewer || entity.owner === viewer ||
    (!isHidden(entity, world.tick) && isVisibleTo(world, viewer, entity));
}
