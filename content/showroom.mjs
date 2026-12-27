// Source registration and permission to display a car are separate. An older
// decision must not admit a different mesh under a recycled catalogue ID.
import models from './vehicle-models.json' with {type:'json'};
import reviews from './vehicle-review.json' with {type:'json'};

const decisions = new Map(reviews.map(row => [row.id, row]));
export function approvedModel(model) {
  const row = decisions.get(model.id);
  return row?.display === true && row.catalogKey === model.catalogKey &&
    row.sha256 === model.sha256 && row.playSha256 === model.playSha256 &&
    !!row.photoPage && !!row.note;
}
export const approvedIds = new Set(models.filter(approvedModel).map(model => model.id));

export function visibleAsset(name) {
  const id = name.match(/car\d{2,3}(?!\d)/i)?.[0];
  return !id || approvedIds.has(id.toUpperCase());
}

export function exhibition(registry) {
  return {
    ...registry,
    cars: registry.cars.filter(car => approvedIds.has(car.id)),
    activities: registry.activities.map(activity => ({
      ...activity, carIds: activity.carIds.filter(id => approvedIds.has(id)),
    })),
    assets: registry.assets.filter(asset => visibleAsset(asset.id) && visibleAsset(asset.path)),
    speech: Object.fromEntries(Object.entries(registry.speech).filter(([key]) => visibleAsset(key))),
  };
}
