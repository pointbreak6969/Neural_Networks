import {
  ActivationType,
  ConceptEvent,
  EncodingType,
  ImputationType,
  InitType,
  LossType,
  NormalizationType,
  OptimizerType,
  ScalingType,
  StepPhase,
} from "./types";

let eventCounter = 1;
const nextId = (prefix: string) => `${prefix}-${eventCounter++}`;

export function explainActivation(act: ActivationType): ConceptEvent {
  switch (act) {
    case "relu":
      return {
        id: nextId("act"),
        title: "Activation → ReLU (Rectified Linear Unit)",
        badge: "Non-Linearity",
        tone: "cyan",
        summary:
          "Passes positive signals straight through with derivative 1, and clips negative signals to 0.",
        formula: "\\text{ReLU}(z) = \\max(0, z), \\quad \\phi'(z) = \\mathbb{1}(z > 0)",
        detail:
          "Watch steel-blue dormant spheres in 3D: those are clipped (zeroed) ReLU neurons! Because slope is 1 for z > 0, gradients flow deeply without saturation—unlike Sigmoid.",
      };
    case "leaky_relu":
      return {
        id: nextId("act"),
        title: "Activation → Leaky ReLU",
        badge: "Fixes Dying ReLU",
        tone: "cyan",
        summary:
          "Keeps a small 0.05 slope for negative pre-activations so neurons never permanently die.",
        formula: "\\phi(z) = \\max(0.05z, z)",
        detail:
          "Notice that previously 'dead' ReLU spheres now stay weakly alive and still receive non-zero backward gradients.",
      };
    case "tanh":
      return {
        id: nextId("act"),
        title: "Activation → Hyperbolic Tangent (Tanh)",
        badge: "Zero-Centered",
        tone: "violet",
        summary:
          "Smoothly squashes signals into (-1, +1) centered around zero, ideal for curving smooth boundaries.",
        formula: "\\tanh(z) = \\frac{e^z - e^{-z}}{e^z + e^{-z}}, \\quad \\phi'(z) = 1 - \\tanh^2(z)",
        detail:
          "Watch out for large |z| (> 3): Tanh flattens out and its derivative approaches 0—BatchNorm helps keep z in the steep central zone!",
      };
    case "sigmoid":
      return {
        id: nextId("act"),
        title: "Activation → Sigmoid (Logistic)",
        badge: "Vanishing Risk",
        tone: "amber",
        summary:
          "Squashes every neuron to (0, 1), but its maximum derivative is only 0.25 at z = 0.",
        formula: "\\sigma(z) = \\frac{1}{1+e^{-z}}, \\quad \\sigma'(z) = \\sigma(z)(1-\\sigma(z)) \\le 0.25",
        detail:
          "In deep networks (3+ layers), multiplying 0.25 repeatedly causes backward gradient pulses to fade before reaching Layer 1!",
      };
    case "gelu":
      return {
        id: nextId("act"),
        title: "Activation → GELU (Transformer Standard)",
        badge: "Smooth Gated",
        tone: "emerald",
        summary:
          "Weights each input by the probability a Gaussian variable is below it—smooth, non-monotonic, and used in GPT & BERT.",
        formula: "\\text{GELU}(z) = z \\cdot \\Phi(z)",
        detail:
          "Combines ReLU's non-saturating positive slope with smooth curvature near zero, preventing abrupt dead zones.",
      };
    case "linear":
      return {
        id: nextId("act"),
        title: "Activation → Linear (Identity) — Collapse Warning!",
        badge: "Linear Collapse",
        tone: "rose",
        summary:
          "Removing non-linearity causes ALL hidden layers to collapse mathematically into a single flat hyperplane!",
        formula: "W^{(2)}(W^{(1)}x + b^{(1)}) + b^{(2)} = W_{\\text{eff}}x + b_{\\text{eff}}",
        detail:
          "Watch the 2D decision boundary: no matter how many hidden layers you add, the boundary stays a rigid straight line and cannot solve XOR or Circle!",
      };
  }
}

export function explainNormalization(norm: NormalizationType): ConceptEvent {
  if (norm === "batchnorm") {
    return {
      id: nextId("norm"),
      title: "Batch Normalization ENABLED",
      badge: "BN Halos Live",
      tone: "cyan",
      summary:
        "Glowing cyan rings now normalize each hidden neuron across the mini-batch to μ=0, σ²=1, then rescale via learnable γ and β.",
      formula: "\\tilde{z}_{i,j} = \\gamma_j\\frac{z_{i,j} - \\mu_{B,j}}{\\sqrt{\\sigma_{B,j}^2 + \\epsilon}} + \\beta_j",
      detail:
        "Notice two deep effects: (1) Linear bias b cancels out completely (β replaces it), and (2) running EMA stats accumulate for deterministic single-sample inference!",
    };
  }
  if (norm === "layernorm") {
    return {
      id: nextId("norm"),
      title: "Layer Normalization ENABLED",
      badge: "Per-Sample Norm",
      tone: "violet",
      summary:
        "Violet rings normalize across all neurons within EACH sample independently—zero dependence on batch size!",
      formula: "\\tilde{z}_{i,j} = \\gamma_j\\frac{z_{i,j} - \\mu_i}{\\sqrt{\\sigma_i^2 + \\epsilon}} + \\beta_j",
      detail:
        "Unlike BatchNorm, LayerNorm behaves identically in Train and Eval modes and powers Transformers & RNNs where batch statistics fail.",
    };
  }
  return {
    id: nextId("norm"),
    title: "Internal Normalization REMOVED",
    badge: "Raw Pre-Activations",
    tone: "amber",
    summary:
      "Hidden pre-activations now flow raw into the activation function without recentering or variance control.",
    formula: "a^{(l)} = \\phi\\!\left(A^{(l-1)}W^{(l)} + b^{(l)}\\right)",
    detail:
      "Watch the layer activation stats drift—with large weights or high learning rates, activations can saturate or explode much more easily.",
  };
}

export function explainInit(init: InitType): ConceptEvent {
  switch (init) {
    case "he":
      return {
        id: nextId("init"),
        title: "Initialization → He / Kaiming Normal",
        badge: "Best for ReLU",
        tone: "emerald",
        summary:
          "Draws weights with variance 2/n_in to compensate for ReLU zeroing out half of all activations.",
        formula: "W_{k,j} \\sim \\mathcal{N}\\!\\left(0,\\; \\frac{2}{n_{\\text{in}}}\\right)",
        detail:
          "Keeps signal variance ≈ 1 from Layer 1 through deep layers so gradients neither vanish nor explode.",
      };
    case "xavier":
      return {
        id: nextId("init"),
        title: "Initialization → Xavier / Glorot",
        badge: "Best for Tanh/Sigmoid",
        tone: "cyan",
        summary:
          "Balances forward (1/n_in) and backward (1/n_out) variance preservation across symmetric activations.",
        formula: "W_{k,j} \\sim \\mathcal{N}\\!\\left(0,\\; \\frac{2}{n_{\\text{in}} + n_{\\text{out}}}\\right)",
        detail:
          "Keeps Tanh/Sigmoid inputs near the linear center where derivatives are healthy.",
      };
    case "zero":
      return {
        id: nextId("init"),
        title: "Initialization → ALL ZEROS (Symmetry Trap!)",
        badge: "Symmetry Broken = False",
        tone: "rose",
        summary:
          "Every weight is 0! All hidden neurons compute identical values and receive identical gradients forever.",
        formula: "W^{(l)} = 0 \\implies \\frac{\\partial L}{\\partial W_{:,1}} = \\frac{\\partial L}{\\partial W_{:,2}} = \\dots",
        detail:
          "Press Play to see the Symmetry Trap in real time: every neuron in a hidden layer stays an identical clone—an entire layer acts like 1 neuron!",
      };
    case "large":
      return {
        id: nextId("init"),
        title: "Initialization → Large Random (σ = 2.6)",
        badge: "Explosion / Saturation",
        tone: "amber",
        summary:
          "Huge initial weights push pre-activations far into extreme magnitudes, causing saturation or unstable jumps.",
        formula: "\\text{Var}(z) = n_{\\text{in}} \\cdot \\text{Var}(w) \\cdot \\text{Var}(x) \\gg 1",
        detail:
          "Try toggling BatchNorm ON right now to watch how normalization rescues poorly initialized weights!",
      };
  }
}

export function explainScaling(scaling: ScalingType, conditionApprox: number): ConceptEvent {
  if (scaling === "none") {
    return {
      id: nextId("scale"),
      title: "Feature Scaling REMOVED (Raw Unscaled Inputs)",
      badge: `κ ≈ ${conditionApprox > 999 ? ">1000×" : `${conditionApprox.toFixed(1)}×`}`,
      tone: "rose",
      summary:
        "Features enter in raw units! Large-scale features dominate dot products and stretch loss contours into narrow canyons.",
      formula: "x' = x \\quad (\\text{unscaled})",
      detail:
        "On Loan Approval (Income $25k–$500k vs Credit 1–12 yrs), raw gradients differ by 10,000×—watch SGD oscillate or saturate neurons!",
    };
  }
  if (scaling === "zscore") {
    return {
      id: nextId("scale"),
      title: "Feature Scaling → Z-Score Standardization",
      badge: "μ=0, σ=1 (Train Only)",
      tone: "cyan",
      summary:
        "Centers every feature at mean 0 and unit variance using ONLY training statistics (zero data leakage!).",
      formula: "x' = \\frac{x - \\mu_{\\text{train}}}{\\sigma_{\\text{train}}}",
      detail:
        "Turns elongated elliptical loss valleys into near-circular bowls so gradient descent steps straight toward the minimum.",
    };
  }
  if (scaling === "minmax") {
    return {
      id: nextId("scale"),
      title: "Feature Scaling → Min-Max Normalization [0, 1]",
      badge: "Bounded Range",
      tone: "amber",
      summary:
        "Compresses training features linearly into [0, 1], but watch what happens if an extreme outlier is added!",
      formula: "x' = \\frac{x - x_{\\min}}{x_{\\max} - x_{\\min}}",
      detail:
        "Click 'Inject Outlier' and watch Min-Max squash all normal data points into a tiny sliver near 0—then compare with Robust Scaling!",
    };
  }
  return {
    id: nextId("scale"),
    title: "Feature Scaling → Robust Scaling (Median & IQR)",
    badge: "Outlier-Immune",
    tone: "emerald",
    summary:
      "Centers by Median and scales by Interquartile Range (Q₃ − Q₁), completely ignoring extreme billionaire outliers!",
    formula: "x' = \\frac{x - \\text{Median}(x)}{Q_3 - Q_1}",
    detail:
      "Even with a $500,000 outlier in the training set, normal applicants stay cleanly distributed around [-1, +1].",
  };
}

export function explainEncoding(encoding: EncodingType): ConceptEvent {
  if (encoding === "onehot") {
    return {
      id: nextId("enc"),
      title: "Categorical Encoding → One-Hot Vectors",
      badge: "Orthogonal Inputs",
      tone: "cyan",
      summary:
        "Expands City into 3 separate binary input neurons [NYC, LA, CHI] so no false numeric ordering is imposed.",
      formula: "\\text{NYC}=[1,0,0],\\; \\text{LA}=[0,1,0],\\; \\text{CHI}=[0,0,1]",
      detail:
        "Look at Layer 0 in the 3D scene—3 dedicated City input neurons appeared! Every pair of cities is equidistant (√2).",
    };
  }
  if (encoding === "ordinal") {
    return {
      id: nextId("enc"),
      title: "Categorical Encoding → Ordinal Integer (0, 1, 2)",
      badge: "Compact (False Rank!)",
      tone: "amber",
      summary:
        "Collapses City into a single neuron (NYC=0, LA=1, CHI=2)—fewer inputs, but implies Chicago > LA > NYC!",
      formula: "c \\in \\{\\text{NYC}, \\text{LA}, \\text{CHI}\\} \\mapsto \\{0, 1, 2\\}",
      detail:
        "Fine for ordered features like Education, but suboptimal for unordered nominal categories unless deeper layers untangle it.",
    };
  }
  return {
    id: nextId("enc"),
    title: "Categorical Encoding → Smoothed Target Encoding",
    badge: "Bayesian Prior",
    tone: "emerald",
    summary:
      "Replaces each City with its training-set approval rate smoothly shrunk toward the global mean (k=8).",
    formula: "\\text{TE}(c) = \\frac{n_c \\bar{y}_c + k \\bar{y}_{\\text{global}}}{n_c + k}",
    detail:
      "Compresses high-cardinality categories into 1 informative numeric neuron without blowing up input dimensionality!",
  };
}

export function explainImputation(imp: ImputationType): ConceptEvent {
  if (imp === "mean_flag") {
    return {
      id: nextId("imp"),
      title: "Imputation → Mean + Binary Missingness Indicator",
      badge: "+1 Signal Neuron",
      tone: "emerald",
      summary:
        "Fills missing Credit Years with training mean AND adds a 'Missing?' input neuron so the network learns if missingness itself predicts risk!",
      formula: "x_{\\text{imp}} = \\bar{x}_{\\text{train}}, \\quad m = \\mathbb{1}(x\\text{ is NaN})",
      detail:
        "Look at Layer 0 in 3D: a new 'Missing?' input orb appeared! On Loan data, applicants with missing credit history have higher default risk.",
    };
  }
  if (imp === "median") {
    return {
      id: nextId("imp"),
      title: "Imputation → Training Median",
      badge: "Leak-Free Fill",
      tone: "cyan",
      summary:
        "Replaces NaN values in both train and validation splits using ONLY the observed training median.",
      formula: "x_{\\text{missing}} \\leftarrow \\text{Median}(x_{\\text{train, obs}})",
      detail:
        "Median is robust against skewed features and prevents NaNs from corrupting matrix multiplication.",
    };
  }
  return {
    id: nextId("imp"),
    title: "Imputation → Zero Fill",
    badge: "Naive Fill",
    tone: "amber",
    summary:
      "Fills missing values with literal 0, which distorts the feature distribution when 0 is outside the real range.",
    formula: "x_{\\text{missing}} \\leftarrow 0",
    detail:
      "Notice how 0 Credit Years pretends missing applicants have zero history—often biased compared to Median or Missingness Indicator.",
  };
}

export function explainOptimizer(opt: OptimizerType): ConceptEvent {
  switch (opt) {
    case "sgd":
      return {
        id: nextId("opt"),
        title: "Optimizer → Vanilla SGD",
        badge: "Steepest Descent",
        tone: "amber",
        summary:
          "Steps purely opposite the current mini-batch gradient with identical learning rate for every weight.",
        formula: "\\theta_{t+1} = \\theta_t - \\eta\\, g_t",
        detail:
          "Simple and transparent, but oscillates across narrow canyons and moves slowly through flat saddle plateaus.",
      };
    case "momentum":
      return {
        id: nextId("opt"),
        title: "Optimizer → SGD + Momentum (β = 0.9)",
        badge: "Heavy Ball Physics",
        tone: "cyan",
        summary:
          "Accumulates velocity along consistent downhill directions while damping zigzagging oscillations.",
        formula: "v_t = 0.9v_{t-1} + g_t, \\quad \\theta_{t+1} = \\theta_t - \\eta v_t",
        detail:
          "Watch loss descend smoothly without bouncing across steep walls—accelerating up to 10× along consistent slopes!",
      };
    case "rmsprop":
      return {
        id: nextId("opt"),
        title: "Optimizer → RMSProp",
        badge: "Adaptive Scale",
        tone: "violet",
        summary:
          "Divides each weight's learning rate by the running RMS of its recent gradients.",
        formula: "v_t = 0.99 v_{t-1} + 0.01 g_t^2, \\quad \\theta \\leftarrow \\theta - \\frac{\\eta}{\\sqrt{v_t}+\\epsilon}g_t",
        detail:
          "Automatically slows down huge gradients and boosts tiny gradients so every parameter progresses evenly.",
      };
    case "adam":
      return {
        id: nextId("opt"),
        title: "Optimizer → Adam (Adaptive Moment Estimation)",
        badge: "Momentum + RMSProp",
        tone: "emerald",
        summary:
          "Combines 1st moment (velocity) and 2nd moment (adaptive scale) with exact early-step bias correction.",
        formula: "\\theta_{t+1} = \\theta_t - \\eta\\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t}+\\epsilon}",
        detail:
          "The go-to default in deep learning: adapts per-weight step sizes and warms up cleanly via (1 − βᵗ) bias correction.",
      };
    case "adamw":
      return {
        id: nextId("opt"),
        title: "Optimizer → AdamW (Decoupled Weight Decay)",
        badge: "Modern SOTA Default",
        tone: "emerald",
        summary:
          "Decouples L2 weight decay from Adam's adaptive denominator so regularization shrinks all weights uniformly.",
        formula: "\\theta_{t+1} = \\theta_t - \\eta\\frac{\\hat{m}_t}{\\sqrt{\\hat{v}_t}+\\epsilon} - \\eta\\lambda\\theta_t",
        detail:
          "Used to train modern Transformers and deep architectures—prevents large gradients from weakening weight decay.",
      };
  }
}

export function explainLoss(loss: LossType): ConceptEvent {
  if (loss === "bce") {
    return {
      id: nextId("loss"),
      title: "Loss → Binary Cross-Entropy (BCE)",
      badge: "Bernoulli MLE",
      tone: "cyan",
      summary:
        "Penalizes confident wrong predictions logarithmically and cancels Sigmoid's derivative cleanly during backprop!",
      formula: "L = -\\frac{1}{m}\\sum [y\\ln\\hat{y} + (1-y)\\ln(1-\\hat{y})], \\quad \\frac{\\partial L}{\\partial z} = \\frac{\\hat{y}-y}{m}",
      detail:
        "No saturation stall at the output layer—even if the model is 99% confidently wrong, gradient stays strong!",
    };
  }
  return {
    id: nextId("loss"),
    title: "Loss → Mean Squared Error (MSE)",
    badge: "Gaussian MLE",
    tone: "amber",
    summary:
      "Squares the prediction error—great for regression, but slows down binary Sigmoid classification when saturated!",
    formula: "L = \\frac{1}{m}\\sum (\\hat{y}-y)^2, \\quad \\frac{\\partial L}{\\partial z} = \\frac{2}{m}(\\hat{y}-y)\\hat{y}(1-\\hat{y})",
    detail:
      "Notice the extra ŷ(1 − ŷ) factor: when a Sigmoid output is confidently wrong (ŷ ≈ 0 when y = 1), gradient almost vanishes!",
  };
}

export function explainDropout(rate: number, evalMode: boolean): ConceptEvent {
  if (rate <= 0) {
    return {
      id: nextId("drop"),
      title: "Dropout DISABLED (p = 0)",
      badge: "All Neurons Online",
      tone: "cyan",
      summary:
        "100% of hidden neurons participate in every forward and backward pass.",
      formula: "a_{\\text{drop}} = a",
      detail:
        "Great for underfitting/learning fast, but oversized networks on noisy data may memorize training quirks.",
    };
  }
  if (evalMode) {
    return {
      id: nextId("drop"),
      title: `Inference Mode Active — Dropout OFF (p = ${(rate * 100).toFixed(0)}% ignored)`,
      badge: "Eval / Test Mode",
      tone: "emerald",
      summary:
        "In Inference Mode, every ghost neuron snaps back online! Thanks to Inverted Dropout during training, no rescaling is needed.",
      formula: "\\mathbb{E}[a_{\\text{train}}] = (1-p)\\frac{a}{1-p} = a = a_{\\text{eval}}",
      detail:
        "BatchNorm also switches to its frozen Running Mean & Variance so single-sample predictions are 100% deterministic.",
    };
  }
  const scale = (1 / (1 - rate)).toFixed(2);
  return {
    id: nextId("drop"),
    title: `Inverted Dropout Active (p = ${(rate * 100).toFixed(0)}%)`,
    badge: `Survivors Scaled ×${scale}`,
    tone: "rose",
    summary:
      `Each hidden neuron is randomly dropped into a red wireframe ghost with probability ${(rate * 100).toFixed(0)}%, and surviving neurons are boosted by ×${scale}!`,
    formula: `a_{\\text{drop}} = \\frac{r \\odot a}{1 - ${rate.toFixed(2)}} = ${scale}\\,(r \\odot a)`,
    detail:
      "Forces redundant representations so no single neuron memorizes noise. Toggle 'Eval Mode' to watch all ghost neurons snap back to life!",
  };
}

export function explainStepPhase(phase: StepPhase): ConceptEvent {
  switch (phase) {
    case "forward":
      return {
        id: nextId("step"),
        title: "Step 1 / 5 — Forward Linear Projection",
        badge: "Cyan Signal Wave →",
        tone: "cyan",
        summary:
          "Inputs shoot forward along weighted synapses! Positive weights (cyan) amplify signals; negative weights (coral) invert them.",
        formula: "Z^{(l)} = A^{(l-1)} W^{(l)} + b^{(l)}",
        detail:
          "Click any glowing neuron orb in 3D to inspect its exact weighted sum with live numbers.",
      };
    case "normalize":
      return {
        id: nextId("step"),
        title: "Step 2 / 5 — Normalization, Activation & Dropout",
        badge: "Non-Linear Folding",
        tone: "violet",
        summary:
          "BatchNorm/LayerNorm halos recenter pre-activations, activation functions bend space, and Inverted Dropout silences random training neurons.",
        formula: "A^{(l)} = \\text{Dropout}\\!\\Big(\\phi\\big(\\gamma\\hat{Z}^{(l)} + \\beta\\big)\\Big)",
        detail:
          "Watch gold/emerald live orbs glow, steel-blue ReLU neurons clip to 0, and red wireframe ghosts drop out.",
      };
    case "loss":
      return {
        id: nextId("step"),
        title: "Step 3 / 5 — Loss Computation at Output",
        badge: "Error Evaluation",
        tone: "amber",
        summary:
          "The output orb compares predicted probability ŷ against true label y to compute scalar loss L.",
        formula: "\\ell_i = -\\big[y_i\\ln\\hat{y}_i + (1-y_i)\\ln(1-\\hat{y}_i)\\big]",
        detail:
          "The larger the surprise between ŷ and y, the stronger the red error pulse waiting to travel backward!",
      };
    case "backward":
      return {
        id: nextId("step"),
        title: "Step 4 / 5 — Backpropagation (Reverse Chain Rule)",
        badge: "← Crimson Gradient Wave",
        tone: "rose",
        summary:
          "Crimson error pulses race BACKWARD from Output to Layer 1, computing ∂L/∂W, ∂L/∂b, ∂L/∂γ, and ∂L/∂β for every parameter!",
        formula: "\\frac{\\partial L}{\\partial W^{(l)}} = \\left(A^{(l-1)}\\right)^\\top \\frac{\\partial L}{\\partial Z^{(l)}}",
        detail:
          "Watch whether crimson pulses survive all the way to Layer 1—if they fade out early, you are seeing Vanishing Gradients live!",
      };
    case "update":
      return {
        id: nextId("step"),
        title: "Step 5 / 5 — Optimizer Parameter Update",
        badge: "Weights Morphing!",
        tone: "emerald",
        summary:
          "Every weight, bias, γ, and β nudges opposite its gradient—watch synaptic thickness & colors shift and the 2D boundary bend!",
        formula: "\\theta_{\\text{new}} = \\theta_{\\text{old}} - \\eta\\,\\text{step}(\\nabla_\\theta L)",
        detail:
          "One full learning cycle is complete! Press Step again or hit Play to watch hundreds of cycles unfold smoothly.",
      };
    default:
      return {
        id: nextId("step"),
        title: "Welcome to Neural Lab 3D",
        badge: "Interactive Simulator",
        tone: "cyan",
        summary:
          "Drag to orbit the 3D neural network, or click any neuron or synapse to inspect and edit its exact live math.",
        formula: "\\hat{y} = \\sigma\\!\\Big(W^{(L)}\\phi(\\dots \\text{BN}(X W^{(1)}) \\dots) + b^{(L)}\\Big)",
        detail:
          "Every change—adding/removing layers, toggling BatchNorm, injecting an outlier, raising Dropout, or dragging a weight—updates the entire 3D network and math in real time.",
      };
  }
}
