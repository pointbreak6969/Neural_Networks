// Narration for every course video.
// A line is spoken in one breath; a line is an array of subtitle phrases.
// {spoken words|what the subtitle shows}   *highlighted term*
// at: [x, y, width, align, edge]: where the phrase sits, next to what it explains.
//     align l|c|r = what x means; edge b = y is the bottom of the text, t = the top.
const p = (t, at) => ({ t, at });

export const VIDEOS = {
  "what-is-ann": {
    title: "What is a neural network?",
    lines: {
      a: [
        p("Maya has an exam tomorrow.", [960, 400, 760, "l", "t"]),
        p("{Six|6} hours of study, {seven|7} hours of sleep."),
        p("Will Maya pass?"),
      ],
      b: [
        p("A good teacher can guess,", [1250, 250, 940, "c", "b"]),
        p("because that teacher has seen hundreds of students before."),
      ],
      c: [
        p("An *artificial neural network* does the same thing."),
        p("It looks at many past examples,"),
        p("and finds the pattern by itself."),
      ],
      d: [
        p("Numbers go in on the left.", [860, 330, 420, "c", "b"]),
        p("Small units called *neurons* mix them together.", [1240, 215, 620, "c", "b"]),
        p("And one answer comes out on the right.", [1590, 400, 420, "c", "b"]),
      ],
      e: [
        p("Here, the answer is {ninety one percent|91%}.", [1590, 400, 420, "c", "b"]),
        p("The network thinks Maya will probably pass.", [470, 215, 620, "c", "b"]),
      ],
      f: [
        p("Nobody typed in the rule.", [1240, 215, 760, "c", "b"]),
        p("The network learned it from examples."),
        p("That is the whole idea."),
        p("Next, let's look inside one neuron.", [960, 785, 380, "c", "b"]),
      ],
    },
  },
  "one-neuron": {
    title: "Inside one neuron",
    lines: {
      a: [
        p("This is one neuron.", [1080, 230, 900, "c", "b"]),
        p("It has a very small job."),
        p("Numbers go in,", [330, 270, 460, "c", "b"]),
        p("and one number comes out.", [1640, 470, 420, "c", "b"]),
      ],
      b: [
        p("Every input has a *weight*.", [200, 270, 640, "l", "b"]),
        p("The weight says how much that input matters."),
        p("Study gets {zero point six|0.6}."),
        p("Sleep gets {zero point three|0.3}."),
      ],
      c: [
        p("First, the neuron *multiplies*.", [1080, 230, 900, "c", "b"]),
        p("{Six times zero point six is three point six|6 × 0.6 = 3.6}"),
        p("{Seven times zero point three is two point one|7 × 0.3 = 2.1}"),
      ],
      d: [
        p("Then it *adds* them up,"),
        p("with one extra number called the *bias*."),
        p("The bias is a starting push, up or down."),
        p("Here it is {minus four|−4}."),
        p("So the total is {one point seven|1.7}."),
      ],
      e: [
        p("Last step: the *activation*."),
        p("It squeezes any total into a number between {zero|0} and {one|1}."),
        p("{One point seven|1.7} becomes {zero point eight five|0.85}."),
        p("So this neuron says {eighty five percent|85%}.", [1640, 470, 420, "c", "b"]),
      ],
      f: [
        p("Multiply, add, squeeze.", [1080, 230, 1000, "c", "b"]),
        p("That is all a neuron does."),
        p("Change the weights, and you change the answer."),
      ],
    },
  },
  "the-network": {
    title: "From one neuron to a network",
    lines: {
      a: [
        p("One neuron can only draw *one straight line* between pass and fail.", [960, 215, 1100, "c", "b"]),
        p("But real patterns have corners and curves."),
        p("So we connect several neurons."),
      ],
      b: [
        p("This is the *input layer*.", [420, 330, 560, "c", "b"]),
        p("It does no thinking."),
        p("It just holds Maya's numbers:"),
        p("{six|6} hours of study, {seven|7} hours of sleep."),
      ],
      c: [
        p("Next comes the *hidden layer*.", [960, 280, 700, "c", "b"]),
        p("Every input goes to every neuron."),
        p("Each line is a weight,"),
        p("and each neuron has its own set."),
      ],
      d: [
        p("So each one can look for something different."),
        p("One might react to enough study.", [1080, 340, 520, "l", "t"]),
        p("Another, to enough sleep.", [1080, 590, 520, "l", "t"]),
        p("Another, to being worn out.", [1080, 840, 520, "l", "t"]),
      ],
      e: [
        p("Their answers feed the last neuron,", [1500, 480, 520, "c", "b"]),
        p("the *output layer*."),
        p("It multiplies, adds and squeezes too,"),
        p("and says {ninety one percent|91%}."),
      ],
      f: [
        p("Numbers in, answer out,", [960, 280, 900, "c", "b"]),
        p("always left to right."),
        p("This trip is called the *forward pass*."),
      ],
    },
  },
  "how-it-learns": {
    title: "How a network learns",
    lines: {
      a: [
        p("A new network knows nothing.", [610, 210, 900, "c", "b"]),
        p("Its weights are random,"),
        p("so its first guess is random too."),
      ],
      b: [
        p("We show it Maya, who really passed."),
        p("The network says {twenty two percent|22%}.", [1600, 700, 420, "r", "t"]),
        p("The right answer was {one hundred|100%}.", [1600, 200, 420, "r", "t"]),
      ],
      c: [
        p("The gap between guess and truth", [1600, 400, 420, "r", "t"]),
        p("is called the *loss*."),
        p("Big gap, big loss."),
      ],
      d: [
        p("Now the clever part: *backpropagation*.", [610, 210, 900, "c", "b"]),
        p("We go backwards through the network"),
        p("and ask every weight:"),
        p("how much of this mistake was yours?"),
      ],
      e: [
        p("Then each weight moves a tiny step", [960, 330, 800, "c", "b"]),
        p("in the direction that shrinks the loss."),
        p("That is called *gradient descent*."),
        p("Like walking downhill, one small step at a time."),
      ],
      f: [
        p("Guess, measure, trace back, adjust.", [610, 210, 900, "c", "b"]),
        p("Repeat that hundreds of times,"),
        p("and bad guesses turn into good ones."),
      ],
    },
  },
  "the-data": {
    title: "The data, and what we expect",
    lines: {
      a: [
        p("Time to build one yourself.", [540, 250, 760, "c", "b"]),
        p("This is our data: {one hundred and twenty|120} students."),
        p("We made them up, to keep things simple."),
      ],
      b: [
        p("Every row is one student."),
        p("Two *inputs*: hours studied, and hours slept."),
        p("One *answer*: did they pass?"),
      ],
      c: [
        p("Now put every student on a map.", [1400, 190, 860, "c", "b"]),
        p("More study is further right."),
        p("More sleep is higher up."),
        p("Green passed, red failed."),
      ],
      d: [
        p("See the pattern?", [920, 560, 640, "r", "b"]),
        p("Passing needs both."),
        p("Lots of study with very little sleep", [920, 860, 640, "r", "b"]),
        p("still fails."),
      ],
      e: [
        p("We hide {thirty|30} students from the network.", [920, 560, 640, "r", "b"]),
        p("That is the *test*."),
        p("Can it judge students it has never seen?"),
      ],
      f: [
        p("And here is the result we want."),
        p("The network should colour this map by itself:"),
        p("green where students pass,"),
        p("red where they fail."),
      ],
    },
  },
  "the-buttons": {
    title: "What each button does",
    lines: {
      a: [
        p("Now you train it by hand,", [1230, 210, 900, "c", "b"]),
        p("one button at a time."),
        p("Here is what each button does."),
      ],
      b: [
        p("One. *Make a guess.*"),
        p("Maya's numbers travel left to right,"),
        p("and a prediction comes out."),
      ],
      c: [
        p("Two. *Measure the mistake.*"),
        p("We compare the guess with the real result."),
        p("The gap is the loss."),
      ],
      d: [
        p("Three. *Trace the blame.*"),
        p("The error travels backwards,"),
        p("and every weight learns which way to move."),
        p("Nothing changes yet."),
      ],
      e: [
        p("Four. *Adjust the weights.*"),
        p("Now every weight takes one small step,"),
        p("and the next guess is a little better."),
      ],
      f: [
        p("Those four buttons are one *training round*."),
        p("The train button repeats them for you,"),
        p("again and again,"),
        p("while the loss goes down."),
      ],
    },
  },
  "why-activation": {
    title: "Why neurons need a bend",
    lines: {
      a: [
        p("Remember the squeeze at the end of every neuron?", [960, 210, 1200, "c", "b"]),
        p("Take it out, and something strange happens."),
      ],
      b: [
        p("However many layers you stack,"),
        p("the network can only draw a *straight line*."),
      ],
      c: [
        p("Because multiply and add,", [960, 300, 1200, "c", "b"]),
        p("then multiply and add again,"),
        p("is still just multiply and add."),
      ],
      d: [
        p("The *activation* adds a bend.", [960, 210, 1200, "c", "b"]),
        p("With bends, the network can wrap around a group."),
      ],
      e: [
        p("*Sigmoid* squeezes between {zero|0} and {one|1}.", [880, 330, 660, "r", "b"]),
        p("*{Tan H|Tanh}* squeezes between {minus one|−1} and {one|1}."),
        p("*{Ray loo|ReLU}* turns every negative number into zero."),
      ],
      f: [
        p("Next, you will switch the bend off,", [960, 210, 1200, "c", "b"]),
        p("watch the network fail,"),
        p("and switch it back on."),
      ],
    },
  },
  "why-scaling": {
    title: "Why we scale the numbers",
    lines: {
      a: [
        p("A bank looks at two numbers.", [760, 260, 900, "l", "b"]),
        p("Income: {sixty thousand|60,000}."),
        p("Years of credit history: {four|4}.", [500, 800, 900, "l", "b"]),
      ],
      b: [
        p("To a network, the big number simply shouts louder.", [760, 260, 960, "l", "b"]),
        p("The small one is drowned out,", [500, 800, 900, "l", "b"]),
        p("and learning stalls."),
      ],
      c: [
        p("So we *scale* the numbers first.", [960, 250, 1200, "c", "b"]),
        p("Take away the average,"),
        p("divide by the spread,"),
        p("and both sit around zero, at a similar size."),
      ],
      d: [
        p("One rule.", [960, 250, 1200, "c", "b"]),
        p("Work out the average and the spread from the training rows only."),
        p("The hidden test must stay hidden."),
      ],
      e: [
        p("Next, you train once with raw numbers,"),
        p("and once with scaled numbers."),
        p("Same network, same data."),
      ],
    },
  },
  "overfitting": {
    title: "Memorising is not learning",
    lines: {
      a: [
        p("Picture a student who memorises last year's answers.", [960, 230, 1200, "c", "b"]),
        p("Perfect on the old questions.", [560, 330, 640, "c", "b"]),
        p("Lost on the new ones.", [1360, 330, 640, "c", "b"]),
      ],
      b: [
        p("Networks do this too.", [960, 230, 1200, "c", "b"]),
        p("It is called *overfitting*."),
      ],
      c: [
        p("The loss on training data keeps falling.", [1080, 720, 640, "c", "b"]),
        p("But the loss on hidden data climbs back up.", [760, 330, 700, "c", "b"]),
      ],
      d: [
        p("One cure is *dropout*.", [960, 210, 1200, "c", "b"]),
        p("In every round, some random neurons are switched off."),
      ],
      e: [
        p("So no neuron can lean on its neighbour."),
        p("The network has to learn patterns that last."),
      ],
      f: [
        p("When training ends, every neuron comes back on."),
        p("Next, you will try it yourself."),
      ],
    },
  },
  "batch-norm": {
    title: "Keeping deep networks steady",
    lines: {
      a: [
        p("In a deep network, every layer feeds the next one.", [960, 230, 1300, "c", "b"]),
      ],
      b: [
        p("If one layer's numbers drift away,"),
        p("the next layer has to chase them."),
        p("Learning slows down."),
      ],
      c: [
        p("*Batch normalisation* steadies them."),
        p("It takes a small group of examples,"),
        p("centres each neuron's totals on zero,"),
        p("and gives them a standard spread."),
      ],
      d: [
        p("Then two learned numbers, *gamma* and *beta*,"),
        p("can stretch or shift them, if that helps."),
      ],
      e: [
        p("After training, it uses saved averages,"),
        p("so one example always gets the same answer."),
      ],
      f: [
        p("Next, train a deep network without it,"),
        p("and then with it."),
      ],
    },
  },
  "six-datasets": {
    title: "Six datasets to practise on",
    lines: {
      a: [
        p("A *dataset* is a collection of examples.", [960, 200, 1300, "c", "b"]),
        p("Each example has numbers that go in, and an answer we already know."),
      ],
      b: [
        p("You have met the *students*.", [960, 300, 800, "l", "t"]),
        p("Study and sleep go in. Pass or fail comes out."),
      ],
      c: [
        p("*{X or|XOR}* has four corners. Opposite corners share a colour."),
        p("One straight line can never split them."),
      ],
      d: [
        p("The *ring* has one group in the middle,"),
        p("and the other group all around it."),
      ],
      e: [
        p("The *spiral* is two arms, wound around each other."),
        p("It is the hardest shape of the six."),
      ],
      f: [
        p("The *loan* data looks more like real life."),
        p("Big incomes, small numbers of years, the name of a city,"),
        p("and even a few blanks."),
      ],
      g: [
        p("The *noisy clusters* overlap, and some labels are simply wrong."),
        p("A perfect score is not possible here."),
      ],
      h: [
        p("Why so many?", [960, 200, 1300, "c", "b"]),
        p("Because each one makes a different problem easy to see."),
        p("Next, meet them one by one."),
      ],
    },
  },
  "scaling-methods": {
    title: "Three ways to scale",
    lines: {
      a: [
        p("First, the data. {Ninety six|96} people who asked a bank for a loan.", [960, 230, 1500, "c", "b"]),
        p("Income, years of credit history and city go in."),
        p("Approved or declined comes out."),
      ],
      b: [
        p("Look at the income column alone. Every dot is one person.", [960, 230, 1500, "c", "b"]),
        p("There are three common ways to scale it."),
      ],
      c: [
        p("*{Min max|Min-max}* squeezes everything between {zero|0} and {one|1}.", [1140, 300, 1500, "c", "b"]),
        p("The lowest income becomes {zero|0}, the highest becomes {one|1}."),
      ],
      d: [
        p("*{Z score|Z-score}* puts the average at {zero|0},", [1140, 520, 1500, "c", "b"]),
        p("then counts how many typical steps away each person is."),
      ],
      e: [
        p("*Robust* scaling puts the middle person at {zero|0},", [1140, 740, 1500, "c", "b"]),
        p("and measures with the middle half of the group."),
      ],
      f: [
        p("Now one very rich person walks in.", [960, 230, 1500, "c", "b"]),
        p("With {min max|min-max}, everyone else is crushed into a corner.", [1140, 300, 1500, "c", "b"]),
        p("{Z score|Z-score} squashes them too, but less.", [1140, 520, 1500, "c", "b"]),
        p("Robust hardly notices.", [1140, 740, 1500, "c", "b"]),
      ],
      g: [
        p("So {Z score|Z-score} is a good first choice.", [960, 230, 1500, "c", "b"]),
        p("If your data has extreme values, try robust."),
        p("Next, train the same network with each one."),
      ],
    },
  },
  "encoding": {
    title: "Turning words into numbers",
    lines: {
      a: [
        p("These are the same loan applicants.", [960, 230, 1500, "c", "b"]),
        p("This time, look at the city."),
      ],
      b: [
        p("A network can only multiply and add."),
        p("And you cannot multiply the word Chicago."),
      ],
      c: [
        p("*Ordinal* encoding just numbers the list.", [960, 260, 1500, "c", "b"]),
        p("It is short, but it tells a small lie:"),
        p("that the cities have an order, and Chicago is the biggest."),
      ],
      d: [
        p("*{One hot|One-hot}* encoding gives every city its own switch."),
        p("One is on, the others are off."),
        p("There is no false order, but every city costs one more input."),
      ],
      e: [
        p("*Target* encoding swaps the city for its approval rate."),
        p("One number, and it means something."),
        p("But work it out from the training rows only, or the answers leak in."),
      ],
      f: [
        p("Only a few categories? Use {one hot|one-hot}.", [960, 230, 1500, "c", "b"]),
        p("A real order, like small, medium, large? Use ordinal."),
        p("Hundreds of categories? Consider target."),
      ],
      g: [
        p("Next, you will feed the network all three."),
      ],
    },
  },
  "gradients": {
    title: "What a gradient is",
    lines: {
      a: [
        p("We are back with our class of {one hundred and twenty|120} students.", [900, 330, 860, "l", "t"]),
        p("Study and sleep go in. Pass or fail comes out."),
      ],
      b: [
        p("Take one single weight in that network.", [960, 210, 1400, "c", "b"]),
        p("Turn it up or down, and the loss changes."),
        p("Draw every position, and you get a valley. Low is good."),
      ],
      c: [
        p("The *gradient* is the slope at the spot where you stand."),
        p("It tells you two things. Which way is uphill, and how steep it is."),
      ],
      d: [
        p("So we step the other way, downhill."),
        p("A steep slope gives a big step. A gentle slope gives a small one."),
        p("At the bottom the slope is {zero|0}, and we stop."),
      ],
      e: [
        p("The *learning rate* sets the length of your stride."),
        p("Too small, and you crawl."),
        p("Too big, and you jump right over the valley."),
      ],
      f: [
        p("Every weight has its own slope.", [960, 260, 1400, "c", "b"]),
        p("*{Back propagation|Backpropagation}* finds them all, from the last layer back to the first."),
      ],
      g: [
        p("In a deep network, the slopes can shrink on the way back."),
        p("This is called a *vanishing gradient*."),
        p("The first layers then hardly learn at all."),
      ],
      h: [
        p("Next, walk down a real valley yourself.", [960, 210, 1400, "c", "b"]),
      ],
    },
  },
  "activations": {
    title: "Six activation functions",
    lines: {
      a: [
        p("Our dataset is the ring. {One hundred and twenty|120} dots.", [900, 330, 860, "l", "t"]),
        p("Two numbers go in: how far right, and how far up."),
        p("Green or red comes out."),
      ],
      b: [
        p("A neuron needs a bend to draw a round border.", [900, 330, 860, "l", "t"]),
        p("Here are the bends you can choose from."),
      ],
      c: [
        p("*Sigmoid* gives a number from {zero|0} to {one|1}.", [760, 340, 580, "r", "t"]),
        p("Both ends are flat. Flat means no slope, so learning can fade."),
      ],
      d: [
        p("*{Tan H|Tanh}* goes from {minus one|−1} to {one|1}."),
        p("It is centred on {zero|0}, and often learns faster than sigmoid."),
      ],
      e: [
        p("*{Ray loo|ReLU}* turns negatives into {zero|0}, and keeps positives as they are."),
        p("It is simple and quick."),
        p("But a neuron stuck on the flat side stops learning. We say it is dead."),
      ],
      f: [
        p("*Leaky {ray loo|ReLU}* keeps a small slope on that side,"),
        p("so a stuck neuron can recover."),
      ],
      g: [
        p("*{Gell oo|GELU}* is a smooth version of {ray loo|ReLU}."),
        p("Many language models use it."),
      ],
      h: [
        p("And *linear* is no bend at all."),
        p("Hidden layers should not use it."),
      ],
      i: [
        p("Not sure? {Ray loo|ReLU} is a good first choice for hidden layers.", [960, 210, 1500, "c", "b"]),
        p("Next, race all six on the ring."),
      ],
    },
  },
  "hidden-layers": {
    title: "One hidden layer, or more?",
    lines: {
      a: [
        p("Our dataset is the spiral. {One hundred and twenty|120} dots in two arms.", [960, 330, 800, "l", "t"]),
        p("How far right and how far up go in."),
        p("Which arm it belongs to comes out."),
      ],
      b: [
        p("With *no hidden layer*, the network can only draw a straight line.", [1340, 300, 880, "c", "b"]),
        p("On a spiral, that is little better than guessing."),
      ],
      c: [
        p("Add *one hidden layer*. Each neuron draws its own soft line,"),
        p("and the output blends them into a curve."),
      ],
      d: [
        p("Add a *second hidden layer*. It never sees the dots."),
        p("It only sees the first layer's answers, and builds bigger shapes from them."),
      ],
      e: [
        p("A *third* can build on those shapes again."),
      ],
      f: [
        p("But more layers are not always better."),
        p("Every layer adds more numbers to learn,"),
        p("so it takes longer, and it can start to memorise."),
      ],
      g: [
        p("Start small. Add a layer only while the score on hidden data improves."),
        p("Next, train all four on the spiral."),
      ],
    },
  },
  "starting-weights": {
    title: "Where the weights start",
    lines: {
      a: [
        p("Our dataset is {X or|XOR}. {One hundred and twenty|120} dots in four corners.", [900, 330, 860, "l", "t"]),
        p("Opposite corners share a colour."),
        p("The network has to say green or red."),
      ],
      b: [
        p("Before the first round, every weight needs a starting value.", [960, 220, 1500, "c", "b"]),
        p("Choosing them is called *weight initialisation*."),
      ],
      c: [
        p("Start them *all at {zero|0}*, and every neuron is an exact copy."),
        p("They get the same blame and make the same change,"),
        p("so the network never learns."),
      ],
      d: [
        p("Start them *too large*, and every neuron is pushed to its limit."),
        p("The slope there is almost flat, so learning can get stuck."),
      ],
      e: [
        p("The answer is small random numbers that fit the size of the layer."),
        p("More inputs, smaller weights."),
      ],
      f: [
        p("*{Zavier|Xavier}* does this for sigmoid and {tan H|tanh}."),
        p("*{Hay|He}* starts a little larger, because {ray loo|ReLU} throws half of its signal away."),
      ],
      g: [
        p("Next, start the same network in four ways."),
      ],
    },
  },
  "batch-or-layer": {
    title: "Batch norm or layer norm?",
    lines: {
      a: [
        p("Our dataset is the ring again. Green in the middle, red around it.", [900, 330, 860, "l", "t"]),
        p("This time the network has four hidden layers."),
      ],
      b: [
        p("Here are the totals inside one layer.", [960, 210, 1500, "c", "b"]),
        p("Each row is one dot. Each column is one neuron."),
      ],
      c: [
        p("*Batch norm* works down a column."),
        p("One neuron, compared across the whole group of dots."),
      ],
      d: [
        p("*Layer norm* works along a row."),
        p("One dot, compared across all of its neurons."),
      ],
      e: [
        p("So batch norm needs a good sized group."),
        p("With only two dots, the average is a wild guess."),
        p("Layer norm does not mind. It never looks at the other dots."),
      ],
      f: [
        p("Do not mix this up with scaling."),
        p("Scaling fixes the data once, before it goes in."),
        p("Normalisation works inside the network, in every round."),
      ],
      g: [
        p("Next, test both, with big groups and with tiny ones."),
      ],
    },
  },
};

// "{spoken|shown}" and "*term*" -> tokens [{show, say:[words], hl}]
export function tokens(text) {
  const out = [];
  let hl = false;
  const re = /\{([^|}]*)\|([^}]*)\}([.,:?!]*)(\*?)([.,:?!]*)|(\*)|([^\s*{]+)/g;
  for (const m of text.matchAll(re)) {
    if (m[6]) { hl = !hl; continue; }
    if (m[1] !== undefined) {
      out.push({ show: m[2] + m[3] + m[5], say: (m[1] + m[3] + m[5]).split(/\s+/), hl });
      if (m[4]) hl = !hl;
    } else if (m[7]) {
      if (/^[.,:?!]+$/.test(m[7]) && out.length) {
        const l = out[out.length - 1];
        l.show += m[7]; l.say[l.say.length - 1] += m[7];
      } else out.push({ show: m[7], say: [m[7]], hl });
    }
  }
  return out;
}

if (process.argv[2] === "dump") {
  const o = {};
  for (const [id, v] of Object.entries(VIDEOS)) {
    o[id] = Object.entries(v.lines).map(([k, ph]) => ({
      key: k,
      words: ph.flatMap((q) => tokens(q.t).flatMap((t) => t.say)),
    }));
  }
  console.log(JSON.stringify(o));
}
