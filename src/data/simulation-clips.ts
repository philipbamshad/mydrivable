import stopSign from "@/assets/stop-sign-approach.webm.asset.json";
import rightOfWay from "@/assets/stop-sign-right-of-way.webm.asset.json";
import laneChange from "@/assets/lane-change.webm.asset.json";
import leftTurnArrow from "@/assets/left-turn-green-arrow.webm.asset.json";
import rightTurnGreen from "@/assets/right-turn-on-green.webm.asset.json";
import rightTurnRed from "@/assets/right-turn-on-red.webm.asset.json";
import pedestrianCrosswalk from "@/assets/pedestrian-crosswalk-wide.webm.asset.json";
import flashingRedLight from "@/assets/flashing-red-light-wide.webm.asset.json";
import leftTurnSolidGreen from "@/assets/left-turn-solid-green-wide.webm.asset.json";
import noTurnOnRed from "@/assets/no-turn-on-red-wide.webm.asset.json";
import flashingYellowArrow from "@/assets/sim-flashing-yellow-arrow.webm.asset.json";
import schoolBus from "@/assets/sim-school-bus.webm.asset.json";
import crossingGuard from "@/assets/sim-school-zone-crossing-guard.webm.asset.json";
import darkSignal from "@/assets/sim-dark-traffic-signal.webm.asset.json";
import yellowFarBack from "@/assets/sim-yellow-light-far-back.webm.asset.json";
import bikeLane from "@/assets/sim-bicyclist-bike-lane.webm.asset.json";
import pedestrianEntering from "@/assets/sim-pedestrian-crosswalk.webm.asset.json";
import blockedIntersection from "@/assets/sim-blocked-intersection.webm.asset.json";
import roundabout from "@/assets/sim-roundabout.webm.asset.json";
import ambulanceBehind from "@/assets/sim-ambulance-behind.webm.asset.json";
import type { SimulationClip } from "./simulation-session";

const actions = [
  { id: "go", label: "Go", icon: "go" as const },
  { id: "yield", label: "Yield", icon: "yield" as const },
  { id: "stop", label: "Stop", icon: "stop" as const },
];

export type { SimulationClip } from "./simulation-session";

// Edit pauseAt (seconds) per scenario. Shorter existing videos hold their final frame.
export const SIMULATION_CLIPS: SimulationClip[] = [
  {
    id: "right-turn-on-green", videoUrl: rightTurnGreen.url, pauseAt: 3.5,
    title: "Right turn on green", intent: "Turning right", intentIcon: "right",
    subtitle: "Turning right on green · crosswalk ahead",
    actions,
    correctAction: "go",
    steps: ["go"],
    explanation: "The light is green and the crosswalk is clear, so you can turn right. Keep checking for pedestrians and cyclists as you turn.",
  },
  {
    id: "left-turn-green-arrow", videoUrl: leftTurnArrow.url, pauseAt: 1.5,
    title: "Left turn on green arrow", intent: "Turning left", intentIcon: "left",
    subtitle: "Turning left · green arrow",
    actions,
    correctAction: "go",
    steps: ["go"],
    explanation: "A green arrow means a protected turn. Oncoming traffic has a red light, so you can turn left.",
  },
  {
    id: "right-turn-on-red", videoUrl: rightTurnRed.url, pauseAt: 2.0,
    title: "Right turn on red", intent: "Turning right", intentIcon: "right",
    subtitle: "Turning right · red light",
    actions,
    correctAction: "stop",
    steps: ["stop", "yield"],
    explanation: "You must stop completely at the limit line first. Then yield to cross traffic and pedestrians, and turn right only when it's clear, unless a sign prohibits it.",
  },
  {
    id: "stop-sign-approach", videoUrl: stopSign.url, pauseAt: 4.5,
    title: "Stop sign", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · stop sign",
    actions,
    correctAction: "stop",
    steps: ["stop", "yield"],
    explanation: "Come to a complete stop at the limit line. A car is already at the intersection, so let it go first, then proceed when it's clear.",
  },
  {
    id: "stop-sign-right-of-way", videoUrl: rightOfWay.url, pauseAt: 4.5,
    title: "All-way stop", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · all-way stop · the red car stopped first",
    actions,
    correctAction: "stop",
    steps: ["stop", "yield"],
    explanation: "Stop completely first. The red car stopped before you, so it has the right of way. Let it go, then proceed.",
  },
  {
    id: "lane-change", videoUrl: laneChange.url, pauseAt: 1.5,
    title: "Changing lanes", intent: "Changing lanes left", intentIcon: "left",
    subtitle: "Changing lanes · highway",
    actions,
    correctAction: "yield",
    steps: ["yield", "go"],
    explanation: "First signal, check your mirrors, and look over your shoulder at your blind spot. Once there's a safe gap, change lanes smoothly.",
  },
  {
    id: "pedestrian-crosswalk", videoUrl: pedestrianCrosswalk.url, pauseAt: 1.0,
    title: "Pedestrian in the crosswalk", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · pedestrian in your lane",
    actions,
    correctAction: "stop",
    steps: ["stop"],
    explanation: "A pedestrian is in the crosswalk. Stop and wait until they’ve finished crossing and it’s safe before you go.",
  },
  {
    id: "left-turn-solid-green", videoUrl: leftTurnSolidGreen.url, pauseAt: 0.75,
    title: "Left turn on solid green", intent: "Turning left", intentIcon: "left",
    subtitle: "Turning left · solid green · oncoming traffic",
    actions,
    correctAction: "yield",
    steps: ["yield"],
    explanation: "The light is solid green with no arrow, so this is not a protected turn. Yield to oncoming traffic and turn only when there’s a safe gap.",
  },
  {
    id: "flashing-red-light", videoUrl: flashingRedLight.url, pauseAt: 1.3,
    title: "Flashing red light", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · flashing red light",
    actions,
    correctAction: "stop",
    steps: ["stop", "go"],
    explanation: "A flashing red light works like a stop sign. Come to a complete stop, then go when it’s safe. The intersection is clear, so you can proceed.",
  },
  {
    id: "no-turn-on-red", videoUrl: noTurnOnRed.url, pauseAt: 3.0,
    title: "No turn on red", intent: "Turning right", intentIcon: "right",
    subtitle: "Turning right · red light · No Turn on Red sign",
    actions,
    correctAction: "stop",
    steps: ["stop"],
    explanation: "Right turns on red are normally allowed after a full stop, but this sign prohibits it. Stop at the limit line and wait for a green light before turning.",
  },
  // Clips below end at the decision moment: pauseAt equals the clip length, so the final frame is held.
  {
    id: "sim-flashing-yellow-arrow", videoUrl: flashingYellowArrow.url, pauseAt: 1.6,
    title: "Left turn on flashing yellow arrow", intent: "Turning left", intentIcon: "left",
    subtitle: "Turning left · flashing yellow arrow",
    actions,
    correctAction: "yield",
    steps: ["yield"],
    explanation: "A flashing yellow arrow isn't protected. Yield to oncoming traffic and pedestrians, then turn when there's a safe gap.",
  },
  {
    id: "sim-school-bus", videoUrl: schoolBus.url, pauseAt: 4.0,
    title: "Stopped school bus", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · school bus with flashing red lights",
    actions,
    correctAction: "stop",
    steps: ["stop"],
    explanation: "Stop for a school bus with flashing red lights and stop arm out, and stay stopped until the lights stop flashing.",
  },
  {
    id: "sim-school-zone-crossing-guard", videoUrl: crossingGuard.url, pauseAt: 3.6,
    title: "School crossing guard", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · crossing guard with stop sign",
    actions,
    correctAction: "stop",
    steps: ["stop"],
    explanation: "Obey the crossing guard. Stop before the crosswalk and wait until the guard and all children are out of the road.",
  },
  {
    id: "sim-roundabout", videoUrl: roundabout.url, pauseAt: 2.2,
    title: "Entering a roundabout", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · entering roundabout",
    actions,
    correctAction: "yield",
    steps: ["yield"],
    explanation: "Traffic already in the roundabout has the right-of-way. Yield at the line and enter when there's a safe gap.",
  },
  {
    id: "sim-ambulance-behind", videoUrl: ambulanceBehind.url, pauseAt: 3.0,
    title: "Ambulance approaching", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · ambulance with lights behind you",
    actions,
    correctAction: "yield",
    steps: ["yield"],
    explanation: "Yield to emergency vehicles. Pull to the right edge of the road and stop until the ambulance has passed.",
  },
  {
    id: "sim-dark-traffic-signal", videoUrl: darkSignal.url, pauseAt: 1.5,
    title: "Traffic lights out", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · traffic lights not working",
    actions,
    correctAction: "stop",
    steps: ["stop"],
    explanation: "When signals are dark, treat the intersection as an all-way stop. Stop completely, then go when it's your turn.",
  },
  {
    id: "sim-yellow-light-far-back", videoUrl: yellowFarBack.url, pauseAt: 1.7,
    title: "Yellow light ahead", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · light turns yellow, far from intersection",
    actions,
    correctAction: "stop",
    steps: ["stop"],
    explanation: "A yellow light means red is coming. You're far back, so slow down and stop smoothly at the limit line.",
  },
  {
    id: "sim-bicyclist-bike-lane", videoUrl: bikeLane.url, pauseAt: 2.0,
    title: "Right turn across a bike lane", intent: "Turning right", intentIcon: "right",
    subtitle: "Turning right · cyclist in bike lane",
    actions,
    correctAction: "yield",
    steps: ["yield"],
    explanation: "Never turn across a cyclist. Let them pass, check your blind spot, then merge into the bike lane and turn.",
  },
  {
    id: "sim-pedestrian-crosswalk", videoUrl: pedestrianEntering.url, pauseAt: 4.0,
    title: "Pedestrian in crosswalk", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · pedestrian entering crosswalk",
    actions,
    correctAction: "stop",
    steps: ["stop"],
    explanation: "Pedestrians in a crosswalk have the right-of-way, even with no signal. Stop and let them cross completely.",
  },
  {
    id: "sim-blocked-intersection", videoUrl: blockedIntersection.url, pauseAt: 2.5,
    title: "Green light, no room", intent: "Going straight", intentIcon: "go",
    subtitle: "Going straight · green light, traffic backed up",
    actions,
    correctAction: "stop",
    steps: ["stop"],
    explanation: "Don't enter an intersection unless you can fully clear it, even on green. Wait behind the line until there's room.",
  },
];
