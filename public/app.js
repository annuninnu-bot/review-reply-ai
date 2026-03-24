const positiveStrategyInput = document.getElementById("positiveStrategy");
const mixedStrategyInput = document.getElementById("mixedStrategy");
const negativeStrategyInput = document.getElementById("negativeStrategy");

let usageCount = 0;
const MAX_FREE = 5;

const generateBtn = document.getElementById("generateBtn");
const copyBtn = document.getElementById("copyBtn");
const reviewInput = document.getElementById("review");

const resultBox = document.getElementById("result");
const loadingBox = document.getElementById("loading");
const errorBox = document.getElementById("error");

const riskLevelSpan = document.getElementById("riskLevel");
const replyOutput = document.getElementById("replyOutput");

generateBtn.addEventListener("click", async () => {
  if (usageCount >= MAX_FREE) {
    alert("Free limit reached. Upgrade coming soon.");
    return;
  }

  const review = reviewInput.value.trim();
  const positiveStrategy = positiveStrategyInput.value.trim();
  const mixedStrategy = mixedStrategyInput.value.trim();
  const negativeStrategy = negativeStrategyInput.value.trim();

  errorBox.classList.add("hidden");
  resultBox.classList.add("hidden");

  if (!review) {
    errorBox.textContent = "Please paste a review first.";
    errorBox.classList.remove("hidden");
    return;
  }

  loadingBox.classList.remove("hidden");

  try {
    const response = await fetch("/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        review,
        positiveStrategy,
        mixedStrategy,
        negativeStrategy,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Failed to generate reply.");
    }

    riskLevelSpan.textContent = data.riskLevel || "Medium";

    // Reset risk badge styling
    riskLevelSpan.className = "px-4 py-2 rounded-2xl text-sm font-bold inline-flex items-center justify-center min-w-[110px]";
    riskLevelSpan.style.color = "#ffffff";

    if (data.riskLevel === "Low") {
      riskLevelSpan.style.backgroundColor = "#16a34a";
    } else if (data.riskLevel === "Medium") {
      riskLevelSpan.style.backgroundColor = "#eab308";
    } else if (data.riskLevel === "High") {
      riskLevelSpan.style.backgroundColor = "#dc2626";
    } else {
      riskLevelSpan.style.backgroundColor = "#374151";
    }

    replyOutput.value = data.reply || "";

    usageCount++;
    resultBox.classList.remove("hidden");
  } catch (error) {
    errorBox.textContent =
      error.message || "Something went wrong while generating the reply.";
    errorBox.classList.remove("hidden");
  } finally {
    loadingBox.classList.add("hidden");
  }
});

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(replyOutput.value);
    copyBtn.textContent = "Copied!";
    setTimeout(() => {
      copyBtn.textContent = "Copy Reply";
    }, 1500);
  } catch (error) {
    alert("Could not copy the reply.");
  }
});

function setExample(field, type) {
  const examples = {
    positiveStrategy: {
      casual: "Hey, thanks a lot! Really glad you liked it.",
      professional: "Thank you for your kind feedback. We truly appreciate your support.",
      weird: "Whoa, this made our day! You’re officially a legend now 😄🔥"
    },
    mixedStrategy: {
      casual: "Thanks for the feedback! Glad you liked some parts — we’ll fix the rest.",
      professional: "Thank you for your feedback. We’re glad you enjoyed parts of your experience and will work on improving the rest.",
      weird: "Ahhh close but not perfect 😅 Appreciate the honesty — we’ll level up next time 🚀"
    },
    negativeStrategy: {
      casual: "Sorry about that, really not what we wanted. We’ll make it right next time.",
      professional: "We’re sorry to hear about your experience. This is not our standard and we’ll work to improve.",
      weird: "Oof… yeah that’s on us 😬 Totally not the vibe we’re going for — we’ll fix it!"
    }
  };

  const fieldEl = document.getElementById(field);
  if (fieldEl && examples[field] && examples[field][type]) {
    fieldEl.value = examples[field][type];
  }
}