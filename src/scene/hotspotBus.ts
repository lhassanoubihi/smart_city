import type { SystemId } from "../data";

/** Registered DOM pins, projected every frame by <HotspotProjector />. */
const pins = new Map<SystemId, HTMLElement>();

/** Vertical offset of the floating plinth, written by <Diorama />. */
export const plotOffset = { y: 0 };

export const registerPin = (id: SystemId, element: HTMLElement | null): void => {
  if (element) pins.set(id, element);
  else pins.delete(id);
};

export const getPins = (): Map<SystemId, HTMLElement> => pins;
