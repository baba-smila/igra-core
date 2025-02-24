export type Index<TGroups extends string = string> = {
  groups?: Record<TGroups, [number, number]>;
  position?: number;
  length?: number;
  zeroBased?: boolean;
};
