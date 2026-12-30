import type { VideoId } from "@/lib/course/lessons";

export type TourTargetId =
  | "stage-3d"
  | "dataset-btn"
  | "data-boundary"
  | "control-dock"
  | "transport"
  | "right-inspector"
  | "missions-btn";

export interface TutorialButtonItem {
  name: string;
  effect: string;
}

export interface TutorialStep {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  target: TourTargetId;
  targetLabel: string;
  dockSide: "left" | "right" | "center";
  /** Course video that explains this step, if there is one */
  videoId?: VideoId;
  autoDockTab?: "brain" | "data" | "train";
  autoRightTab?: "inspector" | "metrics" | "dataset";
  summary: string;
  formula: string;
  formulaCaption: string;
  buttons: TutorialButtonItem[];
  actionLabel: string;
  actionId:
    | "demo-select-node"
    | "demo-open-dataset"
    | "demo-inspect-sample"
    | "demo-loan-outlier"
    | "demo-forward-relu"
    | "demo-toggle-bn"
    | "demo-backprop-train"
    | "demo-dropout-eval"
    | "demo-open-missions";
}

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 1,
    slug: "step-1",
    title: "Meet the 3D Neural Network",
    subtitle: "Layers, curved weights, and live firing neurons",
    target: "stage-3d",
    targetLabel: "3D Neural Network Stage",
    dockSide: "right",
    videoId: "the-network",
    autoDockTab: "brain",
    summary:
      "An Artificial Neural Network transforms input numbers on the left through glowing hidden neurons to predict a probability on the right. Blue curved fibers represent positive weights (amplify), coral fibers represent negative weights (invert), and brighter gold spheres fire stronger activations.",
    formula: "\\hat{y} = \\sigma\\!\\Big(W^{(2)}\\,\\phi\\big(W^{(1)}x + b^{(1)}\\big) + b^{(2)}\\Big)",
    formulaCaption: "Each layer applies a weighted sum followed by a non-linear bend.",
    buttons: [
      { name: "Drag / Scroll", effect: "Orbit and zoom freely around the 3D network." },
      { name: "Click Orb / Fiber", effect: "Isolates connections and opens live math." },
      { name: "Overview / Tag", effect: "Cycles camera presets or toggles 3D numeric badges." },
    ],
    actionLabel: "Select Neuron h1.1 & Send Forward Pulse",
    actionId: "demo-select-node",
  },
  {
    id: 2,
    slug: "step-dataset",
    title: "Understand Your Input & Output Dataset",
    subtitle: "See every raw row, scaled Layer 0 input, and live prediction",
    target: "dataset-btn",
    targetLabel: "Dataset Button (Full Input & Output Table)",
    dockSide: "left",
    videoId: "the-data",
    autoRightTab: "dataset",
    summary:
      "Never train blind! Click Dataset in the top bar (or Data Table on the right) to see every single sample: gold columns show raw real-world features (like Income, Credit Years, and City), blue columns show the exact scaled & encoded numbers entering Layer 0, and green columns compare the true answer y against the live prediction ŷ.",
    formula: "\\text{Raw } (x_1, x_2, c) \\;\\xrightarrow{\\text{Preprocess}}\\; x^{(0)} \\;\\xrightarrow{\\text{ANN}}\\; (\\hat{y},\\; \\hat{y}-y,\\; \\ell_i)",
    formulaCaption: "Trace any row from raw input to Layer 0 tensor to live prediction error.",
    buttons: [
      { name: "Dataset (D)", effect: "Opens the full side-by-side Input → Scaled → Output table." },
      { name: "Data Table Tab", effect: "Compact live rows right next to the 3D stage." },
      { name: "3D → / Flip y / +Add", effect: "Send any row to 3D, flip its label, or insert new rows." },
    ],
    actionLabel: "Open Full Input & Output Dataset Table",
    actionId: "demo-open-dataset",
  },
  {
    id: 3,
    slug: "step-2",
    title: "Live Data & Decision Boundary",
    subtitle: "Reading training dots, validation rings, and the 0.50 contour",
    target: "data-boundary",
    targetLabel: "2D Decision Boundary Map",
    dockSide: "left",
    videoId: "the-data",
    summary:
      "The 2D map shows what the neural network predicts at every point in space. Solid circles are training points (used to learn weights), hollow rings are held-out validation points (used to test real generalization), and the crisp white line marks probability ŷ = 0.50.",
    formula: "\\text{Predict Class } 1 \\iff \\hat{y}(x_1, x_2) \\ge 0.50",
    formulaCaption: "Green regions predict Class 1; coral regions predict Class 0.",
    buttons: [
      { name: "Inspect", effect: "Click any point to send it through the 3D network." },
      { name: "+Class 1 / +Class 0", effect: "Paint new training samples right onto the canvas." },
      { name: "Erase / Reset", effect: "Remove individual points or restore the clean dataset." },
    ],
    actionLabel: "Highlight Active Sample & Fire Into 3D",
    actionId: "demo-inspect-sample",
  },
  {
    id: 4,
    slug: "step-3",
    title: "Data Preprocessing, Scaling & Outliers",
    subtitle: "Why Z-Score, Robust IQR, and encoding happen before Layer 1",
    target: "control-dock",
    targetLabel: "Data Tab · Scaling & Encoding",
    dockSide: "right",
    videoId: "why-scaling",
    autoDockTab: "data",
    summary:
      "When one feature is huge (Income $25k–$500k) and another is tiny (Credit 1–12 yrs), the loss surface stretches into a narrow canyon (κ > 1000×) and gradients zigzag wildly. All scalers, encoders, and imputers here fit strictly on the training split to guarantee zero data leakage.",
    formula: "x'_{\\text{z}} = \\frac{x - \\mu_{\\text{train}}}{\\sigma_{\\text{train}}}, \\qquad x'_{\\text{robust}} = \\frac{x - \\text{Median}}{Q_3 - Q_1}",
    formulaCaption: "Robust IQR ignores billionaire outliers that break Min-Max scaling.",
    buttons: [
      { name: "Dataset (Loan Data)", effect: "Loads real mixed-scale data with NaNs & City categories." },
      { name: "Feature Scaling", effect: "Compare Raw vs Z-Score vs Min-Max vs Robust IQR." },
      { name: "Encoding & Imputation", effect: "Switch One-Hot / Ordinal / Target & Median / Mean+Flag." },
    ],
    actionLabel: "Load Loan Data + Inject $500k Outlier",
    actionId: "demo-loan-outlier",
  },
  {
    id: 5,
    slug: "step-4",
    title: "Weights, Architecture & Activation Functions",
    subtitle: "Why non-linearity bends space and how Dead ReLU happens",
    target: "control-dock",
    targetLabel: "Network Tab · Layers & Activations",
    dockSide: "right",
    videoId: "why-activation",
    autoDockTab: "brain",
    summary:
      "Every hidden neuron computes a linear dot product z = Σ aₖwₖ + b, then applies an activation function like ReLU, Tanh, or GELU. Without non-linearity (Linear), any stack of layers collapses algebraically into a single flat line. Dark slate orbs are clipped Dead ReLU neurons outputting 0.00.",
    formula: "\\text{ReLU}(z) = \\max(0, z), \\qquad W^{(2)}(W^{(1)}x) = W_{\\text{eff}}x",
    formulaCaption: "Add/remove layers or neurons live while keeping surviving weights.",
    buttons: [
      { name: "Hidden Layers (+ / −)", effect: "Add up to 4 hidden layers or shrink to 0 (linear)." },
      { name: "Activation Grid", effect: "Switch ReLU, Leaky, Tanh, Sigmoid, GELU, or Linear." },
      { name: "Weight Init", effect: "Test He/Xavier vs Zero Init (Symmetry Trap!) vs Large σ." },
    ],
    actionLabel: "Run Forward Pass on XOR (Watch ReLU Fire)",
    actionId: "demo-forward-relu",
  },
  {
    id: 6,
    slug: "step-5",
    title: "Batch Normalization & LayerNorm",
    subtitle: "Understanding the glowing cyan halos and γ, β scaling",
    target: "stage-3d",
    targetLabel: "3D BatchNorm Astrolabe Halos",
    dockSide: "right",
    videoId: "batch-norm",
    autoDockTab: "brain",
    summary:
      "Glowing cyan orbital rings represent Batch Normalization. During training, BatchNorm recenters each hidden neuron across the mini-batch to μ = 0, σ² = 1, then rescales with learnable γ and β (so linear bias b cancels!). Violet LayerNorm normalizes across neurons within each single sample instead.",
    formula: "\\hat{z}_{i,j} = \\frac{z_{i,j} - \\mu_{B,j}}{\\sqrt{\\sigma_{B,j}^2 + \\epsilon}}, \\qquad \\tilde{z}_{i,j} = \\gamma_j\\hat{z}_{i,j} + \\beta_j",
    formulaCaption: "At inference (Eval Mode), BatchNorm freezes running EMA statistics.",
    buttons: [
      { name: "Off", effect: "Removes halos — raw pre-activations flow unnormalized." },
      { name: "BatchNorm", effect: "Adds cyan per-neuron halos whose radius reflects |γ|." },
      { name: "LayerNorm", effect: "Adds violet per-sample vertical layer normalization frames." },
    ],
    actionLabel: "Toggle BatchNorm Cyan Halos Live",
    actionId: "demo-toggle-bn",
  },
  {
    id: 7,
    slug: "step-6",
    title: "Loss, Backpropagation & Gradient Descent",
    subtitle: "Watching crimson gradient waves teach every weight",
    target: "transport",
    targetLabel: "Train & Step Playback Bar",
    dockSide: "right",
    videoId: "how-it-learns",
    autoRightTab: "metrics",
    summary:
      "Binary Cross-Entropy scores prediction surprise at the output orb. Backpropagation then fires crimson error pulses backward through the chain rule to compute ∂L/∂W for every synapse, and the optimizer (Adam, SGD, Momentum) steps weights downhill. Check Gradients to catch vanishing gradients.",
    formula: "\\frac{\\partial L}{\\partial z^{(L)}} = \\frac{\\hat{y}-y}{m}, \\qquad \\theta_{t+1} = \\theta_t - \\eta\\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t}+\\epsilon}",
    formulaCaption: "BCE + Sigmoid cancel cleanly so output gradients stay strong.",
    buttons: [
      { name: "Train (Space)", effect: "Starts or pauses continuous real-time epochs." },
      { name: "Step (S)", effect: "Steps through Forward → Norm → Loss → Backprop → Update." },
      { name: "+1 Epoch / Reset (R)", effect: "Runs one single epoch or re-initializes weights." },
    ],
    actionLabel: "Fire Backprop Wave & Train 6 Epochs Live",
    actionId: "demo-backprop-train",
  },
  {
    id: 8,
    slug: "step-7",
    title: "Inverted Dropout, Regularization & Eval Mode",
    subtitle: "Red ghost neurons, L1 pruning, and Train vs. Test behavior",
    target: "control-dock",
    targetLabel: "Training Tab · Dropout & L1/L2",
    dockSide: "right",
    videoId: "overfitting",
    autoDockTab: "train",
    summary:
      "Raise Inverted Dropout in the Training tab to silence random hidden neurons into red wireframe ghosts during training—forcing redundant features and stopping overfitting. Survivors scale up by 1/(1−p) so toggling Eval Mode restores every neuron cleanly with zero rescaling!",
    formula: "a_{\\text{drop}} = \\frac{r \\odot a}{1 - p}, \\qquad L_{\\text{reg}} = L + \\lambda_1\\sum|w| + \\frac{\\lambda_2}{2}\\sum w^2",
    formulaCaption: "L1 Lasso shrinks weak synapses to exact 0; L2 smooths large weights.",
    buttons: [
      { name: "Inverted Dropout (p)", effect: "Silences p% of hidden orbs into red ghosts in Train Mode." },
      { name: "L2 Decay / L1 Prune", effect: "Smooths decision boundaries or prunes synapses to zero." },
      { name: "Train ↔ Eval (E)", effect: "Switches Dropout OFF and freezes BatchNorm running stats." },
    ],
    actionLabel: "Demo 40% Dropout Ghosts (Then Click Eval!)",
    actionId: "demo-dropout-eval",
  },
  {
    id: 9,
    slug: "step-8",
    title: "Live Equation Inspector & 8-Mission Campaign",
    subtitle: "Drag weights by hand and debug real deep learning failures",
    target: "missions-btn",
    targetLabel: "Missions Campaign Button",
    dockSide: "left",
    autoRightTab: "inspector",
    summary:
      "Click any 3D sphere or curved fiber at any time to open the Equation Inspector, read its exact live numbers, and drag weights w, biases b, γ, or β manually. When you're ready to test your intuition, open Missions to conquer 8 guided debugging challenges — from Linear Collapse to the Spiral Galaxy Boss!",
    formula: "z_j = \\sum_{k} a_k w_{k,j} + b_j \\;\\xrightarrow{\\;\\text{edit live}\\;}\\; \\hat{y}",
    formulaCaption: "Every slider updates the 3D activations and 2D boundary instantaneously.",
    buttons: [
      { name: "Math Tab", effect: "Live KaTeX math + manual w, b, γ, β, and Prune (0) sliders." },
      { name: "Why? Caption Bar", effect: "Explains every parameter change automatically at the bottom." },
      { name: "Missions (Trophy)", effect: "8 progressive challenges with XP, hints, and live verification." },
    ],
    actionLabel: "Launch the 8-Mission Campaign",
    actionId: "demo-open-missions",
  },
];
