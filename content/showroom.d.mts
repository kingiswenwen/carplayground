export const approvedIds: ReadonlySet<string>;
export function approvedModel(model:{id:string; sha256:string; playSha256?:string; catalogKey?:string}): boolean;
export function visibleAsset(name:string): boolean;
export function exhibition<T extends {
  cars:{id:string}[];
  activities:{carIds:string[]}[];
  assets:{id:string;path:string}[];
  speech:Record<string,unknown>;
}>(registry:T):T;
