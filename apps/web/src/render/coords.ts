export const VIEW = { width: 640, height: 360, floorY: 300, zoom: 2 } as const;
export const toScreen = (x: number, y: number) => ({ x: x / 100, y: VIEW.floorY - y / 100 });
