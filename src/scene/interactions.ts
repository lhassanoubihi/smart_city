import type { ThreeEvent } from "@react-three/fiber";
import type { DistrictId, SystemId } from "../data";
import { useCity } from "../store";

const setCursor = (cursor: string): void => {
  document.body.style.cursor = cursor;
};

/** Clicking a district glides the camera in; a drag never counts as a click. */
export const districtHandlers = (district: DistrictId) => ({
  onClick: (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6) return;
    event.stopPropagation();
    useCity.getState().focusDistrict(district);
  },
  onPointerOver: (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setCursor("pointer");
  },
  onPointerOut: () => setCursor("auto"),
});

/** Selecting an equipment opens its row in the Systems tab. */
export const systemHandlers = (id: SystemId) => ({
  onClick: (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 6) return;
    event.stopPropagation();
    useCity.getState().selectSystem(id);
  },
  onPointerOver: (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    setCursor("pointer");
  },
  onPointerOut: () => setCursor("auto"),
});
