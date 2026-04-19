const SCORE_MAX = 900;
const sentimentScore = 642;

const segments = [
  { key: "poor", label: "Poor", min: 0, max: 550 },
  { key: "average", label: "Average", min: 550, max: 650 },
  { key: "good", label: "Good", min: 650, max: 750 },
  { key: "excellent", label: "Excellent", min: 750, max: 900 },
];

const svgMetrics = {
  cx: 210,
  cy: 210,
  radius: 150,
  viewWidth: 420,
  viewHeight: 250,
};

const cardEl = document.getElementById("sentimentCard");
const needleGroupEl = document.getElementById("needleGroup");
const scoreValueEl = document.getElementById("scoreValue");
const scoreMeaningEl = document.getElementById("scoreMeaning");
const segmentTagsEl = document.getElementById("segmentTags");

function scoreToAngle(score) {
  const bounded = Math.max(0, Math.min(SCORE_MAX, score));
  return -90 + (bounded / SCORE_MAX) * 180;
}

function angleToPoint(angleDeg, radius = svgMetrics.radius) {
  const radians = (angleDeg * Math.PI) / 180;
  return {
    x: svgMetrics.cx + radius * Math.sin(radians),
    y: svgMetrics.cy - radius * Math.cos(radians),
  };
}

function createArcPath(startAngle, endAngle, radius = svgMetrics.radius) {
  const start = angleToPoint(startAngle, radius);
  const end = angleToPoint(endAngle, radius);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function interpretationForScore(score) {
  if (score < 550) return "Weak Public Response";
  if (score < 650) return "Mixed Public Reaction";
  if (score < 750) return "Strong Positive Momentum";
  return "Excellent Sentiment Strength";
}

function activeSegmentForScore(score) {
  for (const segment of segments) {
    if (score >= segment.min && score <= segment.max) {
      return segment.key;
    }
  }
  return "poor";
}

function buildGaugeSegments() {
  segments.forEach((segment) => {
    const startAngle = scoreToAngle(segment.min);
    const endAngle = scoreToAngle(segment.max);
    const segmentPathEl = document.getElementById(`seg-${segment.key}`);
    if (segmentPathEl) {
      segmentPathEl.setAttribute("d", createArcPath(startAngle, endAngle));
    }
  });
}

function buildSegmentTags() {
  const tagRadiusByKey = {
    poor: 186,
    average: 178,
    good: 174,
    excellent: 184,
  };

  segments.forEach((segment) => {
    const midScore = (segment.min + segment.max) / 2;
    const angle = scoreToAngle(midScore);
    const point = angleToPoint(angle, tagRadiusByKey[segment.key]);

    const tag = document.createElement("div");
    tag.className = "segment-tag";
    tag.dataset.key = segment.key;
    tag.style.left = `${(point.x / svgMetrics.viewWidth) * 100}%`;
    tag.style.top = `${(point.y / svgMetrics.viewHeight) * 100}%`;
    tag.innerHTML = `<strong>${segment.label}</strong><span>${segment.min}-${segment.max}</span>`;
    segmentTagsEl.append(tag);
  });
}

function clearActiveState() {
  document.querySelectorAll(".segment").forEach((node) => node.classList.remove("active"));
  document.querySelectorAll(".segment-tag").forEach((node) => node.classList.remove("active"));
}

function setActiveSegment(segmentKey) {
  clearActiveState();

  const segmentNode = document.querySelector(`.segment[data-key="${segmentKey}"]`);
  const tagNode = document.querySelector(`.segment-tag[data-key="${segmentKey}"]`);

  if (segmentNode) {
    segmentNode.classList.add("active");
  }
  if (tagNode) {
    tagNode.classList.add("active");
  }
}

// Ease-out back gives a slight overshoot for a natural bounce finish.
function easeOutBack(t, overshoot = 1.18) {
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + overshoot * Math.pow(t - 1, 2);
}

function animateGauge(score) {
  const startAngle = -90;
  const targetAngle = scoreToAngle(score);
  const durationMs = 1500;
  let startTime = null;

  scoreMeaningEl.textContent = "Analyzing live public sentiment...";

  function step(timestamp) {
    if (startTime === null) {
      startTime = timestamp;
    }

    const linearProgress = Math.min((timestamp - startTime) / durationMs, 1);
    const easedProgress = easeOutBack(linearProgress);

    const currentAngle = startAngle + (targetAngle - startAngle) * easedProgress;
    const countProgress = Math.max(0, Math.min(easedProgress, 1));
    const currentScore = Math.round(score * countProgress);

    needleGroupEl.style.transform = `rotate(${currentAngle}deg)`;
    scoreValueEl.textContent = `${currentScore}`;

    if (linearProgress < 1) {
      requestAnimationFrame(step);
      return;
    }

    needleGroupEl.style.transform = `rotate(${targetAngle}deg)`;
    scoreValueEl.textContent = `${score}`;
    scoreMeaningEl.textContent = interpretationForScore(score);
    setActiveSegment(activeSegmentForScore(score));
  }

  requestAnimationFrame(step);
}

function initGaugeCard() {
  buildGaugeSegments();
  buildSegmentTags();
  needleGroupEl.style.transform = "rotate(-90deg)";
  scoreValueEl.textContent = "0";
  scoreMeaningEl.textContent = "Scroll to reveal sentiment animation";

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        animateGauge(sentimentScore);
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.42,
      rootMargin: "0px 0px -8% 0px",
    }
  );

  observer.observe(cardEl);
}

initGaugeCard();
