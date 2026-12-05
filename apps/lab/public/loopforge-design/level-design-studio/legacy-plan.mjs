// The shipped v1 preset supplies the legacy validation template and stock-save fingerprint.
export default {
  "schema": "loopforge.level-design-studio/1",
  "rooms": {
    "forge": {"west": 0, "north": 0, "east": 80, "south": 56},
    "lobby": {"west": -45.5, "north": -42.75, "east": 0, "south": 0},
    "dispatch": {"west": 0, "north": -42.75, "east": 30, "south": 0},
    "security": {"west": 30, "north": -42.75, "east": 80, "south": 0},
    "theatre": {"west": 80, "north": -29, "east": 175, "south": 16.5},
    "logistics": {"west": 80, "north": 16.5, "east": 175, "south": 56}
  },
  "doors": {
    "staffEntrance": {"at": -15.75, "width": 6.5},
    "lobbyDispatch": {"at": -24.875, "width": 5.75},
    "dispatchSecurity": {"at": -24.875, "width": 5.75},
    "inspection": {"at": 53.25, "width": 6.5},
    "forgeGate": {"at": 53.25, "width": 6.5},
    "unload": {"at": 13, "width": 3.5},
    "theatreDoor": {"at": 8.5, "width": 6},
    "logisticsDoor": {"at": 22.75, "width": 6},
    "southDoor": {"at": 97.5, "width": 4},
    "quotaDoor": {"at": 30.5, "width": 6.5}
  },
  "objects": {
    "truck": {"x": -4.2, "y": 0, "w": 8.4, "h": 2.65, "height": 2.8},
    "intake": {"x": 1.3, "y": 13, "w": 2.6, "h": 2.4, "height": 1.5},
    "wash": {"x": 4, "y": 44, "w": 3, "h": 1.8, "height": 2.25},
    "drive": {"x": 68, "y": 44, "w": 2.3, "h": 2.3, "height": 1.15},
    "press": {"x": 68, "y": 13, "w": 2.8, "h": 3.5, "height": 4.1},
    "rack": {"x": 72, "y": 10.25, "w": 1.45, "h": 2.45, "height": 1.45},
    "bridge": {"x": 55, "y": 44, "w": 1.85, "h": 2.6, "underside": 2.45, "slab": 0.27, "northRun": 3.1, "southRun": 3.1, "northLanding": 1.9, "southLanding": 2.05},
    "theatreReceive": {"x": 83, "y": 8.5, "w": 1.5, "h": 1.25, "height": 0.85},
    "cradle": {"x": 87, "y": 8.5, "w": 2.2, "h": 1.65, "height": 1.15},
    "waiting": {"x": 84.5, "y": 12.1, "w": 1.8, "h": 1.6, "height": 0},
    "logisticsReceive": {"x": 84, "y": 22.75, "w": 1.65, "h": 1.25, "height": 0.85},
    "muster": {"x": 99, "y": 37, "w": 4, "h": 3.2, "height": 0},
    "fit": {"x": 74.8, "y": 18.6, "w": 1.8, "h": 1.4, "height": 0.8},
    "supervisor": {"x": 61.1, "y": 14.1}
  },
  "controls": {
    "intakeControl": {"x": 1.85, "y": 0, "w": 0.8, "h": 0.42, "depth": 1.35, "facing": 1},
    "washControl": {"x": 1.25, "y": -1.17, "w": 0.85, "h": 0.46, "depth": 1.45, "facing": 0},
    "driveControl": {"x": 0, "y": 1.48, "w": 0.92, "h": 0.56, "depth": 1.5, "facing": 2},
    "pressControl": {"x": -1.95, "y": 0, "w": 0.94, "h": 0.5, "depth": 1.55, "facing": 3}
  },
  "vertical": {"beltTop": 0.95, "loadedCarrier": 1.3, "minimumGap": 0.15}
};

// Exact compact proposal shipped before the side-drive revision.
export const squareStock = {
  "schema": "loopforge.level-design-studio/2",
  "rooms": {
    "forge": {"west": 0, "north": 0, "east": 20, "south": 18},
    "lobby": {"west": -15, "north": -11, "east": 0, "south": 0},
    "dispatch": {"west": 0, "north": -11, "east": 6, "south": 0},
    "security": {"west": 6, "north": -11, "east": 20, "south": 0},
    "theatre": {"west": 20, "north": -7, "east": 35, "south": 8.8},
    "logistics": {"west": 20, "north": 8.8, "east": 35, "south": 18}
  },
  "doors": {
    "staffEntrance": {"at": -10.8, "width": 2.4},
    "lobbyDispatch": {"at": -7.5, "width": 2.6},
    "dispatchSecurity": {"at": -7.5, "width": 2.6},
    "inspection": {"at": 9.6, "width": 2.9},
    "forgeGate": {"at": 9.6, "width": 2.9},
    "unload": {"at": 4.7, "width": 3.5},
    "theatreDoor": {"at": 3.4, "width": 3},
    "logisticsDoor": {"at": 12.4, "width": 3},
    "southDoor": {"at": 29, "width": 3.4},
    "quotaDoor": {"at": 15.6, "width": 3.4}
  },
  "objects": {
    "truck": {"x": -4.2, "y": 0, "w": 8.4, "h": 2.65, "height": 2.8},
    "intake": {"x": 1.3, "y": 4.7, "w": 2.6, "h": 2.4, "height": 1.5},
    "wash": {"x": 4.5, "y": 10.25, "w": 3, "h": 1.8, "height": 2.25},
    "drive": {"x": 14.4, "y": 10.25, "w": 2.3, "h": 2.3, "height": 1.15},
    "press": {"x": 14.4, "y": 5.3, "w": 2.8, "h": 3.5, "height": 4.1},
    "rack": {"x": 16.775, "y": 4.65, "w": 1.45, "h": 2.45, "height": 1.45},
    "bridge": {"x": 7.95, "y": 10.25, "w": 1.85, "h": 2.6, "underside": 2.45, "slab": 0.27, "northRun": 3.1, "southRun": 3.1, "northLanding": 1.9, "southLanding": 2.05},
    "theatreReceive": {"x": 23, "y": 3.4, "w": 1.5, "h": 1.25, "height": 0.85},
    "cradle": {"x": 27.4, "y": 3.4, "w": 2.2, "h": 1.65, "height": 1.15},
    "waiting": {"x": 24.4, "y": 7.15, "w": 1.8, "h": 1.6, "height": 0},
    "logisticsReceive": {"x": 23.4, "y": 12.4, "w": 1.65, "h": 1.25, "height": 0.85},
    "muster": {"x": 29, "y": 15.6, "w": 4, "h": 3.2, "height": 0},
    "fit": {"x": 5.2, "y": 14.6, "w": 1.8, "h": 1.4, "height": 0.8},
    "supervisor": {"x": 6.1, "y": 3.9}
  },
  "controls": {
    "intakeControl": {"x": 1.85, "y": 0, "w": 0.8, "h": 0.42, "depth": 1.35, "facing": 1},
    "washControl": {"x": 1.25, "y": -1.17, "w": 0.85, "h": 0.46, "depth": 1.45, "facing": 0},
    "driveControl": {"x": 0, "y": 1.48, "w": 0.92, "h": 0.56, "depth": 1.5, "facing": 2},
    "pressControl": {"x": -1.95, "y": 0, "w": 0.94, "h": 0.5, "depth": 1.55, "facing": 3}
  },
  "vertical": {"beltTop": 0.95, "loadedCarrier": 1.3, "minimumGap": 0.15},
  "infeed": {"mode": "hand-load", "pickupOffsetX": 0.7, "deckLength": 1.55, "deckWidth": 1.4, "loadFromWest": 0.55, "stanceClearance": 0.7}
};

// The reviewed conveyor floor before the four-stack and north-valve revision.
export function previousConveyorFloor(baseline) {
  const previous = structuredClone(baseline);
  Object.assign(previous.objects, {
    intake:{x:2.15,y:4.75,w:2.7,h:1.05,height:1.5},
    wash:{x:3.15,y:13.25,w:4.4,h:1.65,height:2.25},
    prepA:{x:3.45,y:7.38,w:1.45,h:.82,height:.95},
    prepB:{x:5.50,y:4.24,w:1.6,h:.85,height:.95},
    ready:{x:5.62,y:7.85,w:1.8,h:.82,height:.9},
  });
  previous.controls.washControl = {x:-.55,y:1.09,w:.85,h:.46,depth:1.45,facing:2};
  return previous;
}
