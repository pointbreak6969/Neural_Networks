import type { DatasetId, NetworkConfig, PreprocessConfig } from "@/lib/nn/types";
import videos from "./videos.json";

export type VideoId = keyof typeof videos;
export interface CourseVideo {
  title: string;
  seconds: number;
  transcript: string[];
}
export const VIDEOS = videos as Record<VideoId, CourseVideo>;

export interface Quiz {
  question: string;
  options: { text: string; correct?: boolean; why: string }[];
}

export type Activity =
  | "quiz"
  | "neuron"
  | "order"
  | "data"
  | "by-hand"
  | "train"
  | "test"
  | "datasets"
  | "gradient"
  | "compare";

/** One lesson = an optional look at its data, an optional video, then one thing to do. */
export interface Lesson {
  slug: string;
  title: string;
  /** Finishes the sentence "After this lesson you can..." */
  goal: string;
  /** The dataset to introduce first, and why this lesson uses it */
  data?: { id: DatasetId; why: string };
  video?: VideoId;
  activity: Activity;
  activityTitle: string;
  quiz?: Quiz;
  compare?: Comparison;
}

export interface Trial {
  label: string;
  /** One or two sentences on what this option does. Used when there are more than two options. */
  about?: string;
  network: Partial<NetworkConfig>;
  preprocess?: Partial<PreprocessConfig>;
  expect: string;
  explain: string;
}

export interface Comparison {
  datasetId: DatasetId;
  noise: number;
  rounds: number;
  seed: number;
  /** Adds one applicant with an extreme income to the loan data */
  outlier?: boolean;
  /** What stays the same, so the student knows what is being compared */
  same: string;
  trials: Trial[];
  /** The number that proves the point */
  measure: "accuracy" | "loss" | "speed";
  /** An extra picture for the chosen option */
  show?: "curve" | "layers" | "weights" | "receives";
  /** Shown once every option has been trained */
  verdict?: string;
}

export const LESSONS: Lesson[] = [
  {
    slug: "what-is-a-network",
    title: "What a neural network is",
    goal: "say what a neural network does, in one sentence",
    video: "what-is-ann",
    activity: "quiz",
    activityTitle: "Quick check",
    quiz: {
      question: "How did the network find out who passes the exam?",
      options: [
        {
          text: "A programmer typed in the rule",
          why: "That is how ordinary software works. Here, nobody wrote the rule down.",
        },
        {
          text: "It looked at many past students",
          correct: true,
          why: "Yes. It was shown examples with known results, and found the pattern by itself.",
        },
        {
          text: "It asked the teacher each time",
          why: "The teacher was only a comparison: both learn from seeing many students.",
        },
      ],
    },
  },
  {
    slug: "one-neuron",
    title: "Inside one neuron",
    goal: "work out what a neuron says, step by step",
    video: "one-neuron",
    activity: "neuron",
    activityTitle: "Control a neuron",
  },
  {
    slug: "the-network",
    title: "From one neuron to a network",
    goal: "point at any layer and say what goes in and what comes out",
    video: "the-network",
    activity: "quiz",
    activityTitle: "Quick check",
    quiz: {
      question: "What goes into the last neuron, the output?",
      options: [
        {
          text: "Maya's hours, straight from the input layer",
          why: "In this network the hours go to the hidden layer first. The output never sees them directly.",
        },
        {
          text: "The answers of the hidden neurons",
          correct: true,
          why: "Yes. Each layer feeds the next: hours, then hidden answers, then one final number.",
        },
        {
          text: "The correct result, pass or fail",
          why: "The network never sees the result while guessing. It is only used afterwards, to measure the mistake.",
        },
      ],
    },
  },
  {
    slug: "how-it-learns",
    title: "How a network learns",
    goal: "name the four steps of learning, in order",
    video: "how-it-learns",
    activity: "order",
    activityTitle: "Put the steps in order",
  },
  {
    slug: "the-data",
    title: "The data, and what we expect",
    goal: "say what goes in, what should come out, and how we will test it",
    video: "the-data",
    activity: "data",
    activityTitle: "Look around the data",
  },
  {
    slug: "train-by-hand",
    title: "Train it by hand",
    goal: "run one round of training yourself and see what each step changes",
    video: "the-buttons",
    activity: "by-hand",
    activityTitle: "Press each button",
  },
  {
    slug: "train-fully",
    title: "Let it train",
    goal: "watch 200 rounds and judge whether the network really learned",
    activity: "train",
    activityTitle: "Train for 200 rounds",
  },
  {
    slug: "try-a-student",
    title: "Test it on new students",
    goal: "use your trained network on students it has never seen",
    activity: "test",
    activityTitle: "You against the network",
  },
];

/** Part 3. The first DATA_LESSONS lessons are about the numbers going in, the rest about the network. */
export const DATA_LESSONS = 4;
export const EXTRAS: Lesson[] = [
  {
    slug: "six-datasets",
    title: "Meet the six datasets",
    goal: "say what goes in, what comes out, and what is difficult about each practice dataset",
    video: "six-datasets",
    activity: "datasets",
    activityTitle: "Look at each dataset",
  },
  {
    slug: "why-scale",
    title: "Why we scale the numbers",
    goal: "spot when a big number is drowning out a small one, and fix it",
    data: { id: "loan", why: "Its incomes are thousands of times bigger than its years. That is exactly the problem scaling solves." },
    video: "why-scaling",
    activity: "compare",
    activityTitle: "Raw numbers, then scaled",
    compare: {
      datasetId: "loan",
      noise: 0.1,
      rounds: 120,
      seed: 1337,
      same: "Same network, same applicants. Only the size of the numbers going in changes.",
      measure: "accuracy",
      trials: [
        {
          label: "Raw numbers",
          network: { activation: "tanh", hiddenLayers: [4], learningRate: 0.05, optimizer: "sgd", batchSize: 16 },
          preprocess: { scaling: "none" },
          expect:
            "Income is thousands of times bigger than years. Expect the network to get stuck and give nearly the same answer everywhere.",
          explain:
            "The map is one flat colour: the huge incomes pushed every neuron to its limit, so it stopped learning.",
        },
        {
          label: "Scaled numbers",
          network: { activation: "tanh", hiddenLayers: [4], learningRate: 0.05, optimizer: "sgd", batchSize: 16 },
          preprocess: { scaling: "zscore" },
          expect:
            "Income and years now both sit around zero, at a similar size. Expect a clean border between green and red.",
          explain: "Nothing about the network changed. Only the numbers going in did.",
        },
      ],
    },
  },
  {
    slug: "scaling-methods",
    title: "Three ways to scale",
    goal: "choose between min-max, z-score and robust scaling",
    data: {
      id: "loan",
      why: "The same loans, with one change: we add a person who earns $500,000. One extreme value is enough to show how the three methods differ.",
    },
    video: "scaling-methods",
    activity: "compare",
    activityTitle: "Try each way to scale",
    compare: {
      datasetId: "loan",
      noise: 0.1,
      rounds: 60,
      seed: 7,
      outlier: true,
      same: "Same network, same applicants, 60 rounds. One applicant earns $500,000, far off the right side of the map.",
      measure: "accuracy",
      show: "receives",
      verdict:
        "With an extreme value in the data, robust did best here, and z-score was only one hidden applicant behind. Without one, z-score and robust do equally well on this data. Start with z-score, and switch to robust when a few values are far away from the rest.",
      trials: [
        {
          label: "No scaling",
          about: "The numbers go in exactly as they are.",
          network: { activation: "tanh", hiddenLayers: [4], learningRate: 0.05, optimizer: "sgd", batchSize: 16 },
          preprocess: { scaling: "none" },
          expect: "Look at the size of the incomes below. Expect the network to get stuck, as in the last lesson.",
          explain: "Stuck, with nearly the same answer for everybody.",
        },
        {
          label: "Min-max",
          about: "The lowest value becomes 0 and the highest becomes 1: (value − lowest) ÷ (highest − lowest).",
          network: { activation: "tanh", hiddenLayers: [4], learningRate: 0.05, optimizer: "sgd", batchSize: 16 },
          preprocess: { scaling: "minmax" },
          expect:
            "The rich applicant becomes 1, so all other incomes are crushed between 0 and 0.2. Expect the network to struggle to tell them apart.",
          explain:
            "It learned a little. The incomes were so close together that 60 rounds were not enough to use them well.",
        },
        {
          label: "Z-score",
          about: "The average becomes 0, and 1 means one typical step away from it: (value − average) ÷ spread.",
          network: { activation: "tanh", hiddenLayers: [4], learningRate: 0.05, optimizer: "sgd", batchSize: 16 },
          preprocess: { scaling: "zscore" },
          expect:
            "The rich applicant pulls the average up and doubles the spread, so the other incomes shrink a bit. Expect a good result anyway.",
          explain: "Much better. Everyone else was squashed only a little, so the network could still see the differences.",
        },
        {
          label: "Robust",
          about:
            "The middle person becomes 0, and the step size is the width of the middle half: (value − middle) ÷ width of the middle half.",
          network: { activation: "tanh", hiddenLayers: [4], learningRate: 0.05, optimizer: "sgd", batchSize: 16 },
          preprocess: { scaling: "robust" },
          expect: "One extreme person cannot move the middle of the group. Expect the best result of the four.",
          explain: "The best of the four in this run. The rich applicant gets a big number, and nobody else is affected.",
        },
      ],
    },
  },
  {
    slug: "encoding",
    title: "Turning words into numbers",
    goal: "choose between one-hot, ordinal and target encoding",
    data: {
      id: "loan",
      why: "It has a column that is not a number at all: the city. A network cannot multiply “Chicago”, so we have to turn it into numbers.",
    },
    video: "encoding",
    activity: "compare",
    activityTitle: "Try each encoding",
    compare: {
      datasetId: "loan",
      noise: 0.1,
      rounds: 80,
      seed: 1337,
      same: "Same network, same applicants. Only the way the city is written changes. The map shows the answers for an applicant from LA.",
      measure: "accuracy",
      show: "receives",
      verdict:
        "The three differ by a single hidden applicant, so call it a draw. That is a real lesson too: with only three cities and little data, the encoding is not what decides the result. The choice matters more when a column has hundreds of different words, or when it has a real order.",
      trials: [
        {
          label: "One-hot",
          about: "Every city gets its own input. That input is 1 for people from the city, and 0 for everyone else.",
          network: { activation: "tanh", hiddenLayers: [4], learningRate: 0.05, batchSize: 16 },
          preprocess: { encoding: "onehot" },
          expect: "The table below now has five inputs. Expect the network to learn what each city means separately.",
          explain: "It works well. The cost is size: a column with 500 cities would need 500 inputs.",
        },
        {
          label: "Ordinal",
          about: "The cities are numbered: NYC is 0, LA is 1, Chicago is 2.",
          network: { activation: "tanh", hiddenLayers: [4], learningRate: 0.05, batchSize: 16 },
          preprocess: { encoding: "ordinal" },
          expect:
            "Only one input, but it claims Chicago is “more” than New York. Expect the network to cope here, because there are only three cities.",
          explain:
            "It coped. Here the made-up order did no harm, but you should not count on that. Use ordinal when the order is real, like small, medium, large.",
        },
        {
          label: "Target",
          about:
            "The city is swapped for its approval rate among the training rows, nudged a little towards the overall average and shifted so that 0 means half were approved.",
          network: { activation: "tanh", hiddenLayers: [4], learningRate: 0.05, batchSize: 16 },
          preprocess: { encoding: "target" },
          expect: "One input that already hints at the answer. Expect a good result with fewer inputs than one-hot.",
          explain:
            "One number did the job. The rates came from the training rows only. If the hidden rows had been used, the test would no longer be fair.",
        },
      ],
    },
  },
  {
    slug: "gradients",
    title: "What a gradient is",
    goal: "say what a gradient tells a weight, and why a stride can be too long or too short",
    data: {
      id: "exam",
      why: "You know this data and this network already, so you can look at a single weight and follow what happens to it.",
    },
    video: "gradients",
    activity: "gradient",
    activityTitle: "Walk down the valley",
  },
  {
    slug: "why-a-bend",
    title: "Why neurons need a bend",
    goal: "explain why a network without activations can only draw straight lines",
    data: { id: "circle", why: "No straight line can separate a middle from its surroundings, so you see at once whether the network can bend." },
    video: "why-activation",
    activity: "compare",
    activityTitle: "Switch the bend off, then on",
    compare: {
      datasetId: "circle",
      noise: 0.1,
      rounds: 120,
      seed: 1337,
      same: "Same data and the same two hidden layers. Only the bend at the end of each neuron changes.",
      measure: "accuracy",
      trials: [
        {
          label: "Without the bend",
          network: { activation: "linear", hiddenLayers: [4, 4], learningRate: 0.05, batchSize: 32 },
          expect:
            "It can only split the map with one straight line, so it cannot circle the green dots. Expect it to do about as well as flipping a coin.",
          explain: "Two hidden layers did not help. Without a bend they collapse into one straight cut.",
        },
        {
          label: "With the bend",
          network: { activation: "tanh", hiddenLayers: [4, 4], learningRate: 0.05, batchSize: 32 },
          expect:
            "Same layers, same data, but each neuron now ends with a bend (Tanh). Expect a closed shape around the green dots.",
          explain: "The bends let the network curve its border right around the green group.",
        },
      ],
    },
  },
  {
    slug: "activations",
    title: "Six activation functions",
    goal: "describe each activation function and pick a sensible one",
    data: { id: "circle", why: "It needs a round border, so every activation has to show what its bend can do." },
    video: "activations",
    activity: "compare",
    activityTitle: "Race the six activations",
    compare: {
      datasetId: "circle",
      noise: 0.1,
      rounds: 60,
      seed: 11,
      same: "Same data, two hidden layers of six neurons, 60 rounds. Only the activation changes. Move the slider to feel its shape first.",
      measure: "speed",
      show: "curve",
      verdict:
        "Five of the six solved it, and linear could not. The biggest difference was speed: sigmoid was slowest, tanh was quicker, and the ReLU family was quickest. Other random starts change the exact numbers, but over six starts that order stayed the same on average.",
      trials: [
        {
          label: "Linear",
          about: "No bend: what goes in comes straight out.",
          network: { activation: "linear", hiddenLayers: [6, 6], learningRate: 0.05, batchSize: 32 },
          expect: "You know this one from the last lesson. Expect a straight border and a poor score.",
          explain: "One straight cut, whatever the number of layers.",
        },
        {
          label: "Sigmoid",
          about: "Squeezes everything between 0 and 1. The slope is never more than 0.25, and close to 0 at both ends.",
          network: { activation: "sigmoid", hiddenLayers: [6, 6], learningRate: 0.05, batchSize: 32 },
          expect: "It can bend, but its small slopes make weak learning signals. Expect it to need the most rounds.",
          explain: "It got there, after a slow start. Look at the flat beginning of the loss chart.",
        },
        {
          label: "Tanh",
          about: "Squeezes everything between −1 and 1. In the middle its slope is 1, four times steeper than sigmoid.",
          network: { activation: "tanh", hiddenLayers: [6, 6], learningRate: 0.05, batchSize: 32 },
          expect: "Same S shape, but steeper and centred on 0. Expect it to be faster than sigmoid.",
          explain: "Same kind of smooth border as sigmoid, in fewer rounds.",
        },
        {
          label: "ReLU",
          about: "Negatives become 0. Positives stay as they are, with a slope of exactly 1.",
          network: { activation: "relu", init: "he", hiddenLayers: [6, 6], learningRate: 0.05, batchSize: 32 },
          expect: "The signal does not shrink on the positive side. Expect a fast start, and a border with corners.",
          explain: "Very quick. The border is built from straight pieces, one for each place where a neuron switches on.",
        },
        {
          label: "Leaky ReLU",
          about: "Like ReLU, but negatives keep a small slope (0.05 here) instead of becoming 0.",
          network: { activation: "leaky_relu", init: "he", hiddenLayers: [6, 6], learningRate: 0.05, batchSize: 32 },
          expect: "Expect almost the same as ReLU. The small slope is insurance against dead neurons.",
          explain: "Nearly the same as ReLU. The insurance matters more in big networks, where many neurons can die.",
        },
        {
          label: "GELU",
          about: "A smooth version of ReLU: it dips slightly below 0, then rises like a straight line.",
          network: { activation: "gelu", init: "he", hiddenLayers: [6, 6], learningRate: 0.05, batchSize: 32 },
          expect: "Expect the speed of ReLU with a rounder border.",
          explain: "Fast and smooth. It takes a little more computing than ReLU, which big language models gladly pay.",
        },
      ],
    },
  },
  {
    slug: "hidden-layers",
    title: "One hidden layer, or more?",
    goal: "say what each extra hidden layer adds, and when to stop adding them",
    data: { id: "spiral", why: "It is the hardest shape we have. An easy dataset would not need more than one hidden layer." },
    video: "hidden-layers",
    activity: "compare",
    activityTitle: "Add layers one at a time",
    compare: {
      datasetId: "spiral",
      noise: 0.1,
      rounds: 300,
      seed: 21,
      same: "Same data, 8 neurons in every hidden layer, 300 rounds. Only the number of hidden layers changes.",
      measure: "accuracy",
      show: "layers",
      verdict:
        "On the spiral, every layer helped in this run. The biggest gains were the first and the second. With other random starts, the third layer sometimes made the hidden score worse, so always let the hidden data decide.",
      trials: [
        {
          label: "No hidden layer",
          about: "The two inputs go straight into the output neuron.",
          network: { activation: "tanh", hiddenLayers: [], learningRate: 0.03, batchSize: 32 },
          expect: "One neuron draws one straight line. Expect it to be only a little better than guessing.",
          explain: "One straight border through two winding arms. More rounds would not help.",
        },
        {
          label: "1 hidden layer",
          about: "Eight neurons each draw a soft line. The output blends the eight lines.",
          network: { activation: "tanh", hiddenLayers: [8], learningRate: 0.03, batchSize: 32 },
          expect: "Eight blended lines can make a curve. Expect it to follow part of the spiral, but not all of it.",
          explain: "It bends now, but it misses some of the turns.",
        },
        {
          label: "2 hidden layers",
          about: "The second layer sees only the first layer's answers, and combines them into bigger shapes.",
          network: { activation: "tanh", hiddenLayers: [8, 8], learningRate: 0.03, batchSize: 32 },
          expect: "Shapes made out of shapes. Expect the border to start following the arms.",
          explain: "The border winds with the arms, and most hidden dots are right.",
        },
        {
          label: "3 hidden layers",
          about: "One more step of combining. The network now has 177 numbers to learn, from only 90 dots.",
          network: { activation: "tanh", hiddenLayers: [8, 8, 8], learningRate: 0.03, batchSize: 32 },
          expect: "Enough power for the whole spiral, but also enough to memorise. Watch the hidden line on the chart.",
          explain: "It got all the hidden dots right in this run. That is good luck as well as good design.",
        },
      ],
    },
  },
  {
    slug: "starting-weights",
    title: "Where the weights start",
    goal: "explain why weights must start small, random, and never all at zero",
    data: { id: "xor", why: "It is small and quick to learn. If the network fails on it, the starting weights are to blame, not the data." },
    video: "starting-weights",
    activity: "compare",
    activityTitle: "Start in four different ways",
    compare: {
      datasetId: "xor",
      noise: 0.1,
      rounds: 60,
      seed: 7,
      same: "Same data, two hidden layers of six Tanh neurons, 60 rounds. Only the starting weights change.",
      measure: "accuracy",
      show: "weights",
      verdict:
        "Zeros never learn. Large weights are a gamble: with some random starts they do fine, with others they get stuck. Xavier and He were reliable. As a rule, use Xavier with sigmoid or tanh, and He with the ReLU family.",
      trials: [
        {
          label: "All zeros",
          about: "Every weight starts at exactly 0.",
          network: { activation: "tanh", init: "zero", hiddenLayers: [6, 6], learningRate: 0.1, optimizer: "sgd", batchSize: 32 },
          expect: "All neurons are copies of each other, so nobody learns anything different. Expect the loss to stay flat.",
          explain: "Nothing happened. The neurons all start the same, so there is no way for them to become different.",
        },
        {
          label: "Too large",
          about: "Random weights, but big ones: most are between −5 and 5.",
          network: { activation: "tanh", init: "large", hiddenLayers: [6, 6], learningRate: 0.1, optimizer: "sgd", batchSize: 32 },
          expect: "Many neurons start at the flat ends of Tanh, where the slope is almost 0. Expect it to get stuck somewhere.",
          explain: "It learned part of the pattern, then got stuck with one of the four corners on the wrong side.",
        },
        {
          label: "Xavier",
          about: "Small random weights. The size depends on how many numbers go into and out of the layer.",
          network: { activation: "tanh", init: "xavier", hiddenLayers: [6, 6], learningRate: 0.1, optimizer: "sgd", batchSize: 32 },
          expect: "Made for Tanh and sigmoid. Expect steady learning.",
          explain: "All four corners are right. The neurons started different, and in the steep part of the curve.",
        },
        {
          label: "He",
          about: "Like Xavier, a bit larger, because it was designed for ReLU, which drops the negative half.",
          network: { activation: "tanh", init: "he", hiddenLayers: [6, 6], learningRate: 0.1, optimizer: "sgd", batchSize: 32 },
          expect: "Meant for ReLU, but we use Tanh here. Expect it to work as well.",
          explain: "It works on this small network too. The difference between Xavier and He grows with the number of layers.",
        },
      ],
    },
  },
  {
    slug: "steady-layers",
    title: "Keeping deep networks steady",
    goal: "say what batch normalisation does, and when it helps",
    data: { id: "circle", why: "The shape is easy by now, so if the network struggles, it is because of its depth and not because of the data." },
    video: "batch-norm",
    activity: "compare",
    activityTitle: "A deep network, two ways",
    compare: {
      datasetId: "circle",
      noise: 0.1,
      rounds: 60,
      seed: 1337,
      same: "Same data and the same four hidden layers, with only 60 rounds to learn. Only batch norm changes.",
      measure: "loss",
      trials: [
        {
          label: "Without batch norm",
          network: { activation: "sigmoid", hiddenLayers: [6, 6, 6, 6], learningRate: 0.05, batchSize: 32 },
          expect: "Four layers of squeezing make the learning signal weak. Expect a slow start and a wobbly result.",
          explain: "Look at the long flat stretch on the chart: the network spent many rounds learning almost nothing.",
        },
        {
          label: "With batch norm",
          network: { activation: "sigmoid", hiddenLayers: [6, 6, 6, 6], learningRate: 0.05, batchSize: 32, normalization: "batchnorm" },
          expect: "Each layer's numbers are re-centred before they move on. Expect the loss to drop much sooner.",
          explain:
            "In this run it learned sooner and scored better on hidden dots. With other random starts the gap can be smaller.",
        },
      ],
    },
  },
  {
    slug: "batch-or-layer",
    title: "Batch norm or layer norm?",
    goal: "say what batch norm and layer norm each compare, and choose one",
    data: { id: "circle", why: "The same ring and a deep network again, so the only new thing is how the numbers are steadied." },
    video: "batch-or-layer",
    activity: "compare",
    activityTitle: "Big groups, then tiny groups",
    compare: {
      datasetId: "circle",
      noise: 0.1,
      rounds: 60,
      seed: 11,
      same: "Same data, four hidden layers of eight Sigmoid neurons, 60 rounds. A group is how many dots the network looks at before each change.",
      measure: "accuracy",
      verdict:
        "With groups of 32 both methods rescued the deep network. With groups of 2, batch norm failed and layer norm still worked. Use batch norm when you train in large groups, and layer norm when groups are small or the examples have different lengths, like sentences.",
      trials: [
        {
          label: "No normalisation",
          about: "Each layer passes its totals on as they are. Groups of 32.",
          network: { activation: "sigmoid", hiddenLayers: [8, 8, 8, 8], learningRate: 0.003, batchSize: 32 },
          expect: "Four sigmoid layers and small steps. Expect it to have learned very little after 60 rounds.",
          explain: "Hardly any learning. The signal faded on its way back through four layers.",
        },
        {
          label: "Batch norm, groups of 32",
          about: "Each neuron is centred using its totals for all 32 dots in the group.",
          network: { activation: "sigmoid", hiddenLayers: [8, 8, 8, 8], learningRate: 0.003, batchSize: 32, normalization: "batchnorm" },
          expect: "An average over 32 dots is dependable. Expect it to solve the ring.",
          explain: "Solved. The same network that was stuck now learns in the same 60 rounds.",
        },
        {
          label: "Layer norm, groups of 32",
          about: "Each dot is centred using the totals of the eight neurons in the layer.",
          network: { activation: "sigmoid", hiddenLayers: [8, 8, 8, 8], learningRate: 0.003, batchSize: 32, normalization: "layernorm" },
          expect: "It steadies the numbers in the other direction. Expect a similar result.",
          explain: "Also solved. With big groups, either choice is fine here.",
        },
        {
          label: "Batch norm, groups of 2",
          about: "The same method, but each average now comes from only two dots.",
          network: { activation: "sigmoid", hiddenLayers: [8, 8, 8, 8], learningRate: 0.003, batchSize: 2, normalization: "batchnorm" },
          expect: "With two dots, one always lands above the average and one below, whatever they were. Expect trouble.",
          explain: "It failed. The averages jump around with every pair, so the layers never get steady numbers.",
        },
        {
          label: "Layer norm, groups of 2",
          about: "Each dot still uses its own eight neurons, so the size of the group makes no difference to it.",
          network: { activation: "sigmoid", hiddenLayers: [8, 8, 8, 8], learningRate: 0.003, batchSize: 2, normalization: "layernorm" },
          expect: "It never looks at the other dots. Expect it to work as before.",
          explain: "It works with tiny groups as well. This is one reason language models use layer norm.",
        },
      ],
    },
  },
  {
    slug: "memorising",
    title: "Memorising is not learning",
    goal: "recognise overfitting on a loss chart, and calm it with dropout",
    data: { id: "clusters", why: "Some of its labels are wrong. A network that gets every training dot right must have memorised those mistakes." },
    video: "overfitting",
    activity: "compare",
    activityTitle: "Without dropout, then with it",
    compare: {
      datasetId: "clusters",
      noise: 0.3,
      rounds: 200,
      seed: 1337,
      same: "Same data and the same network, which is far too big for this job. Only dropout changes.",
      measure: "loss",
      trials: [
        {
          label: "Without dropout",
          network: { activation: "relu", init: "he", hiddenLayers: [8, 8], learningRate: 0.05, batchSize: 16 },
          expect:
            "The network is far too big for this job, so it will bend around single odd dots. Expect the hidden-data line to fall, then climb.",
          explain: "The training line kept improving while the hidden line got worse. That gap is overfitting.",
        },
        {
          label: "With 30% dropout",
          network: { activation: "relu", init: "he", hiddenLayers: [8, 8], learningRate: 0.05, batchSize: 16, dropoutRate: 0.3 },
          expect:
            "In each round, about 3 in 10 hidden neurons are switched off. Expect the two lines to stay close together.",
          explain: "The training score is a little worse, and the score that matters, on hidden dots, is much better.",
        },
      ],
    },
  },
];

export const ALL_LESSONS = [...LESSONS, ...EXTRAS];
export const formatSeconds = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
