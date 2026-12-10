export type PromotionSettings = {
  banner_enabled:boolean; featured_enabled:boolean; featured_key:string|null; featured_period:'day'|'week';
  banner_starts_at:string|null; banner_ends_at:string|null; featured_starts_at:string|null; featured_ends_at:string|null;
};
export function promotionVisible(enabled:boolean,start:string|null,end:string|null,now=Date.now()) {
  return enabled && (!start || Date.parse(start)<=now) && (!end || Date.parse(end)>now);
}
