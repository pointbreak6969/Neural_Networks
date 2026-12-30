import type { DatasetId } from "@/lib/nn/types";

/** Plain-language facts about each practice dataset, shown before anything is explained with it. */
export interface DatasetInfo {
  id: DatasetId;
  name: string;
  noise: number;
  /** What it is, in two or three short sentences */
  story: string;
  goesIn: string;
  comesOut: string;
  /** What makes it easy or hard */
  challenge: string;
  yes: string;
  no: string;
  columns: string[];
  /** One straight line on this data: does it work, and what the student should take from it */
  line: { works: boolean; why: string };
}

const SHAPE_COLUMNS = ["Right", "Up", "Colour"];
const SHAPE_IN = "Two numbers: how far right and how far up a dot is.";
const SHAPE_OUT = "Green or red.";

export const DATASETS: Record<DatasetId, DatasetInfo> = {
  exam: {
    id: "exam",
    name: "Students",
    noise: 0.1,
    story: "A made-up class of 120 students and their exam results. You already trained a network on it.",
    goesIn: "Two numbers: hours studied and hours slept.",
    comesOut: "The chance of passing the exam.",
    challenge: "Passing needs enough study and enough sleep, so the border between green and red has a corner in it.",
    yes: "passed",
    no: "failed",
    columns: ["Studied", "Slept", "Result"],
    line: { works: false, why: "Close, but the real border has a corner, and a line cannot turn a corner." },
  },
  xor: {
    id: "xor",
    name: "XOR",
    noise: 0.1,
    story:
      "Dots in four corners. Opposite corners share a colour: green when right and up agree, red when they do not. XOR is short for “exclusive or”.",
    goesIn: SHAPE_IN,
    comesOut: SHAPE_OUT,
    challenge: "Neither number tells you the colour on its own. You need both together.",
    yes: "green",
    no: "red",
    columns: SHAPE_COLUMNS,
    line: { works: false, why: "Wherever you put one line, at least one corner ends up on the wrong side." },
  },
  circle: {
    id: "circle",
    name: "Ring",
    noise: 0.1,
    story: "A green group in the middle, with red dots all around it.",
    goesIn: SHAPE_IN,
    comesOut: SHAPE_OUT,
    challenge: "The border has to bend all the way round and close.",
    yes: "green",
    no: "red",
    columns: SHAPE_COLUMNS,
    line: { works: false, why: "A line has red dots on both sides of it. This is no better than flipping a coin." },
  },
  spiral: {
    id: "spiral",
    name: "Spiral",
    noise: 0.1,
    story: "Two arms, one green and one red, that wind around each other.",
    goesIn: SHAPE_IN,
    comesOut: "Which arm the dot belongs to, green or red.",
    challenge: "Neighbouring dots often have different colours, so the border has to wind too. It is the hardest shape of the six.",
    yes: "green",
    no: "red",
    columns: SHAPE_COLUMNS,
    line: { works: false, why: "The line cuts through both arms several times. It does little better than guessing." },
  },
  loan: {
    id: "loan",
    name: "Loans",
    noise: 0.1,
    story:
      "96 made-up people who asked a bank for a loan. For 7 of them the years of credit history are missing, so we fill in the middle value of the others.",
    goesIn: "Three facts: yearly income, years of credit history, and city.",
    comesOut: "The chance that the loan is approved.",
    challenge: "Income is in the tens of thousands, years go up to 12, and the city is a word. None of that is ready for a network yet.",
    yes: "approved",
    no: "declined",
    columns: ["Income", "Credit history", "City", "Result"],
    line: {
      works: true,
      why: "The shape is easy. What makes this data hard is getting it ready: big and small numbers, blanks and words.",
    },
  },
  clusters: {
    id: "clusters",
    name: "Noisy clusters",
    noise: 0.3,
    story: "Two groups that overlap. Some dots also carry the wrong label, like mistakes in real records.",
    goesIn: SHAPE_IN,
    comesOut: SHAPE_OUT,
    challenge: "A perfect score is not possible. A network that tries anyway starts to memorise the mistakes.",
    yes: "green",
    no: "red",
    columns: SHAPE_COLUMNS,
    line: {
      works: true,
      why: "It is not perfect, but nothing can be. On hidden dots, a bigger network usually does worse than this simple line.",
    },
  },
};

export const DATASET_ORDER: DatasetId[] = ["exam", "xor", "circle", "spiral", "loan", "clusters"];
