document.addEventListener("DOMContentLoaded", () => {
  // --- Global State ---
  let apiKeyValue = "";
  let modelNameValue = "";
  let selectedFiles = [];
  let analysisResults = [];

  // ADDED: Abort Controllers to cancel ongoing requests
  let jdAbortController;
  let iqAbortController;
  let cvAbortController;

  // --- Page Containers ---
  const homePage = document.getElementById("home-page");
  const menuPage = document.getElementById("menu-page");
  const jdPage = document.getElementById("jd-page");
  const cvSortingPage = document.getElementById("cv-sorting-page");
  const resultsPage = document.getElementById("results-page");
  const reportPage = document.getElementById("report-page");
  const interviewPage = document.getElementById("interview-page");
  const pages = [
    homePage,
    menuPage,
    jdPage,
    cvSortingPage,
    resultsPage,
    reportPage,
    interviewPage,
  ];

  // --- Page 1: Home Elements ---
  const goBtn = document.getElementById("go-btn");

  // --- Page 2: Menu Elements ---
  const showJdWorkflowBtn = document.getElementById("show-jd-workflow-btn");
  const showCvWorkflowBtn = document.getElementById("show-cv-workflow-btn");
  const showIqWorkflowBtn = document.getElementById("show-iq-workflow-btn");

  // --- JD Page Elements ---
  const jdForm = document.getElementById("jd-form");
  const jdContentWrapper = document.getElementById("jd-content-wrapper");
  const jdContent = document.getElementById("jd-content");
  const resetJdBtn = document.getElementById("reset-jd-btn");

  // --- CV Sorting Elements ---
  const cvAnalysisForm = document.getElementById("cv-analysis-form");
  const analyzeCvsBtn = document.getElementById("analyze-cvs-btn");
  const addCvBtn = document.getElementById("add-cv-btn");
  const cvFileInput = document.getElementById("cv-file-input");
  const fileListContainer = document.getElementById("file-list-container");
  const cvLoader = document.getElementById("cv-loader");
  const cvErrorDiv = document.getElementById("cv-error");
  const viewAnalysisBtn = document.getElementById("view-analysis-btn");
  const resetCvBtn = document.getElementById("reset-cv-btn");

  // --- IQ Page Elements ---
  const iqForm = document.getElementById("iq-form");
  const interviewContentWrapper = document.getElementById(
    "interview-content-wrapper"
  );
  const interviewContent = document.getElementById("interview-content");
  const interviewTitle = document.getElementById("interview-title");
  const resetIqBtn = document.getElementById("reset-iq-btn");

  // --- Navigation Buttons ---
  const backToHomeBtn = document.getElementById("back-to-home-btn");
  const backToMenuBtns = document.querySelectorAll(".back-to-menu-btn");
  const backToResultsBtn = document.getElementById("back-to-results-btn");

  // --- Content Containers ---
  const rankedCardsGrid = document.getElementById("ranked-cards-grid");
  const loaderHTML = `<div class="content-loader" style="text-align: center;"><div class="spinner"></div><p>Generating...</p></div>`;

  // --- Page Navigation ---
  function showPage(pageToShow) {
    pages.forEach((page) => page.classList.remove("active"));
    pageToShow.classList.add("active");
    window.scrollTo(0, 0);
  }

  function resetState() {
    apiKeyValue = "";
    modelNameValue = "";
    selectedFiles = [];
    analysisResults = [];
    document.getElementById("api-key").value = "";
    document.getElementById("model-name").value = "";
    fileListContainer.innerHTML = "";
    resetJdForm();
    resetIqForm();
    resetCvForm();
    viewAnalysisBtn.classList.add("hidden");
  }

  // --- MODIFIED Reset Functions with Abort Logic ---
  function resetJdForm() {
    if (jdAbortController) {
      jdAbortController.abort();
    }
    console.log("Job Description session terminated by reset.");
    document.getElementById("job-position-jd").value = "";
    document.getElementById("additional-requirements-jd").value = "";
    jdContent.innerHTML = "";
    jdContentWrapper.classList.add("hidden");
  }

  function resetIqForm() {
    if (iqAbortController) {
      iqAbortController.abort();
    }
    console.log("Interview Questions session terminated by reset.");
    document.getElementById("job-position-iq").value = "";
    document.getElementById("additional-requirements-iq").value = "";
    interviewContent.innerHTML = "";
    interviewContentWrapper.classList.add("hidden");
  }

  function resetCvForm() {
    if (cvAbortController) {
      cvAbortController.abort();
    }
    console.log("CV Sorting session terminated by reset.");
    document.getElementById("job-position-cv").value = "";
    document.getElementById("additional-requirements-cv").value = "";
    selectedFiles = [];
    renderFileList();
    cvErrorDiv.classList.add("hidden");
    cvLoader.classList.add("hidden");
    analyzeCvsBtn.disabled = false;
  }

  // --- Event Listeners ---
  goBtn.addEventListener("click", () => {
    apiKeyValue = document.getElementById("api-key").value;
    modelNameValue = document.getElementById("model-name").value;
    if (!apiKeyValue || !modelNameValue) {
      alert("Please fill in both API Key and Model Name.");
      return;
    }
    document.getElementById("menu-title").innerText = `Workflow Menu`;
    showPage(menuPage);
  });

  showCvWorkflowBtn.addEventListener("click", () => {
    if (analysisResults.length > 0) {
      viewAnalysisBtn.classList.remove("hidden");
    } else {
      viewAnalysisBtn.classList.add("hidden");
    }
    showPage(cvSortingPage);
  });
  showJdWorkflowBtn.addEventListener("click", () => showPage(jdPage));
  showIqWorkflowBtn.addEventListener("click", () => showPage(interviewPage));

  viewAnalysisBtn.addEventListener("click", () => {
    showPage(resultsPage);
  });

  backToHomeBtn.addEventListener("click", () => {
    resetState();
    showPage(homePage);
  });
  backToMenuBtns.forEach((btn) =>
    btn.addEventListener("click", () => showPage(menuPage))
  );
  backToResultsBtn.addEventListener("click", () => showPage(resultsPage));

  resetJdBtn.addEventListener("click", resetJdForm);
  resetIqBtn.addEventListener("click", resetIqForm);
  resetCvBtn.addEventListener("click", resetCvForm);

  // --- MODIFIED Workflow Form Handlers with AbortController ---
  jdForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const jobPosition = document.getElementById("job-position-jd").value;
    const additionalRequirements = document.getElementById(
      "additional-requirements-jd"
    ).value;

    if (!jobPosition.trim()) {
      alert("Please enter a Job Position.");
      return;
    }

    jdContentWrapper.classList.remove("hidden");
    jdContent.innerHTML = loaderHTML;

    jdAbortController = new AbortController();

    try {
      const jdResponse = await generateJobDescription(
        jobPosition,
        additionalRequirements,
        jdAbortController.signal
      );
      const parsedHTML = parseMarkdownToHTML(jdResponse.job_description);
      jdContent.innerHTML = parsedHTML;
    } catch (err) {
      if (err.name === "AbortError") {
        console.log("Job Description request was aborted.");
      } else {
        jdContent.innerHTML = `<p class="error-text">Error: ${err.message}</p>`;
      }
    }
  });

  iqForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const jobPosition = document.getElementById("job-position-iq").value;
    const additionalRequirements = document.getElementById(
      "additional-requirements-iq"
    ).value;

    if (!jobPosition.trim()) {
      alert("Please enter a Job Position.");
      return;
    }

    interviewContentWrapper.classList.remove("hidden");
    interviewContent.innerHTML = loaderHTML;

    iqAbortController = new AbortController();

    try {
      const iqResponse = await generateInterviewQuestions(
        jobPosition,
        additionalRequirements,
        iqAbortController.signal
      );
      displayInterviewQuestions(jobPosition, iqResponse.questions);
    } catch (err) {
      if (err.name === "AbortError") {
        console.log("Interview Questions request was aborted.");
      } else {
        interviewContent.innerHTML = `<p class="error-text">Error: ${err.message}</p>`;
      }
    }
  });

  cvAnalysisForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const jobPosition = document.getElementById("job-position-cv").value;
    const additionalRequirements = document.getElementById(
      "additional-requirements-cv"
    ).value;

    if (!jobPosition.trim()) {
      showCvError("Please enter a Job Position.");
      return;
    }
    if (selectedFiles.length === 0) {
      showCvError("Please add at least one CV file.");
      return;
    }

    cvErrorDiv.classList.add("hidden");
    cvLoader.classList.remove("hidden");
    analyzeCvsBtn.disabled = true;

    cvAbortController = new AbortController();

    try {
      const analysisPromises = selectedFiles.map((file) =>
        analyzeSingleCv(
          file,
          jobPosition,
          additionalRequirements,
          cvAbortController.signal
        )
      );
      const results = await Promise.all(analysisPromises);
      analysisResults = results.filter((res) => res.status === "success");

      if (analysisResults.length > 0) {
        analysisResults.sort(
          (a, b) => b.data.analysis.score - a.data.analysis.score
        );
        displayRankedResults();
        viewAnalysisBtn.classList.remove("hidden");
        showPage(resultsPage);
      } else {
        viewAnalysisBtn.classList.add("hidden");
        throw new Error("Could not analyze any of the provided CVs.");
      }
    } catch (err) {
      if (err.name === "AbortError") {
        console.log("CV Analysis was aborted.");
      } else {
        showCvError(err.message || "An unknown error occurred.");
      }
    } finally {
      cvLoader.classList.add("hidden");
      analyzeCvsBtn.disabled = false;
    }
  });

  // --- MODIFIED API Calls to accept a signal ---
  async function generateJobDescription(
    jobPosition,
    additionalRequirements,
    signal
  ) {
    const formData = new FormData();
    formData.append("job_position", jobPosition);
    formData.append("additional_requirements", additionalRequirements);
    formData.append("api_key", apiKeyValue);
    formData.append("model_name", modelNameValue);
    const response = await fetch("/generate-jd/", {
      method: "POST",
      body: formData,
      signal,
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.detail || "Failed to generate job description.");
    return data;
  }

  async function generateInterviewQuestions(
    jobPosition,
    additionalRequirements,
    signal
  ) {
    const formData = new FormData();
    formData.append("job_position", jobPosition);
    formData.append("additional_requirements", additionalRequirements);
    formData.append("api_key", apiKeyValue);
    formData.append("model_name", modelNameValue);
    const response = await fetch("/generate-interview-questions/", {
      method: "POST",
      body: formData,
      signal,
    });
    const data = await response.json();
    if (!response.ok)
      throw new Error(data.detail || "Failed to generate interview questions.");
    return data;
  }

  async function analyzeSingleCv(
    file,
    jobPosition,
    additionalRequirements,
    signal
  ) {
    const formData = new FormData();
    formData.append("cv_file", file);
    formData.append("job_position", jobPosition);
    formData.append("additional_requirements", additionalRequirements);
    formData.append("api_key", apiKeyValue);
    formData.append("model_name", modelNameValue);
    try {
      const response = await fetch("/analyze-cv/", {
        method: "POST",
        body: formData,
        signal,
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.detail || `Error analyzing ${file.name}`);
      return { status: "success", data };
    } catch (err) {
      if (err.name === "AbortError") {
        throw err;
      }
      console.error(`Failed to analyze ${file.name}:`, err);
      return { status: "error", filename: file.name, message: err.message };
    }
  }

  // --- File Handling (No changes here) ---
  addCvBtn.addEventListener("click", () => cvFileInput.click());
  cvFileInput.addEventListener("change", (e) => {
    const newFiles = Array.from(e.target.files);
    newFiles.forEach((file) => {
      if (!selectedFiles.some((f) => f.name === file.name)) {
        selectedFiles.push(file);
      }
    });
    renderFileList();
    cvFileInput.value = "";
  });

  function renderFileList() {
    fileListContainer.innerHTML = "";
    selectedFiles.forEach((file, index) => {
      const fileItem = document.createElement("div");
      fileItem.className = "file-item";
      fileItem.innerHTML = `<span>${file.name}</span><span class="remove-file-btn" data-index="${index}">&times;</span>`;
      fileListContainer.appendChild(fileItem);
    });
    document.querySelectorAll(".remove-file-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const indexToRemove = parseInt(e.target.dataset.index, 10);
        selectedFiles.splice(indexToRemove, 1);
        renderFileList();
      });
    });
  }

  // --- Display Logic ---
  // START: MODIFIED PARSER
  function parseMarkdownToHTML(markdown) {
    const lines = markdown
      .split("\n")
      .filter((line) => line.trim() !== "" && line.trim() !== "--");
    let html = "";
    let inList = false;
    for (const line of lines) {
      const trimmedLine = line.trim();

      // Check for headings (e.g., ## My Title, # My Title, **My Title**)
      if (trimmedLine.startsWith("## ") || trimmedLine.startsWith("# ")) {
        if (inList) {
          html += "</ul>";
          inList = false;
        }
        const headingText = trimmedLine.replace(/^#+\s*/, ""); // Removes one or more '#' and space
        html += `<h4>${headingText}</h4>`;
      } else if (trimmedLine.startsWith("**") && trimmedLine.endsWith("**")) {
        if (inList) {
          html += "</ul>";
          inList = false;
        }
        const headingText = trimmedLine.slice(2, -2); // Removes surrounding '**'
        html += `<h4>${headingText}</h4>`;
      }
      // Check for bullet points (e.g., - My item)
      else if (trimmedLine.startsWith("-")) {
        if (!inList) {
          html += "<ul>";
          inList = true;
        }
        const listItemText = trimmedLine.substring(1).trim(); // Removes '-' and trims space
        html += `<li>${listItemText}</li>`;
      }
      // Everything else is a paragraph
      else {
        if (inList) {
          html += "</ul>";
          inList = false;
        }
        html += `<p>${trimmedLine}</p>`;
      }
    }
    if (inList) html += "</ul>";
    return html;
  }
  // END: MODIFIED PARSER

  function displayRankedResults() {
    rankedCardsGrid.innerHTML = "";
    analysisResults.forEach((result, index) => {
      const analysis = result.data.analysis;
      const score = parseFloat(analysis.score);
      let scoreClass = "low";
      if (score >= 7.5) scoreClass = "high";
      else if (score >= 4) scoreClass = "medium";
      const card = document.createElement("div");
      card.className = "result-card";
      card.innerHTML = `<div class="card-info"><h4>${
        result.data.filename
      }</h4><span>Click to see full report</span></div><div class="score-badge ${scoreClass}">${score.toFixed(
        1
      )}</div>`;
      card.addEventListener("click", () => displayDetailedReport(index));
      rankedCardsGrid.appendChild(card);
    });
  }

  function displayInterviewQuestions(jobPosition, questions) {
    interviewTitle.innerText = `Generated Questions for ${jobPosition}`;
    interviewContent.innerHTML = "";
    if (!questions || questions.length === 0) {
      interviewContent.innerHTML =
        "<p>No interview questions were generated.</p>";
      return;
    }
    questions.forEach((item) => {
      const qaBlock = document.createElement("div");
      qaBlock.className = "qa-block";
      qaBlock.innerHTML = `<h4 class="interview-question">${item.question}</h4><p class="interview-answer"><strong>Ideal Answer Summary:</strong> ${item.ideal_answer_summary}</p>`;
      interviewContent.appendChild(qaBlock);
    });
  }

  function displayDetailedReport(index) {
    const resultData = analysisResults[index].data;
    const analysis = resultData.analysis;
    const score = parseFloat(analysis.score);
    document.getElementById(
      "report-title"
    ).innerText = `Analysis Report for ${resultData.filename}`;
    document.getElementById("report-profile-summary").textContent =
      analysis.profile_summary;
    document.getElementById("report-experience-relevance").textContent =
      analysis.experience_relevance;
    document.getElementById("report-weaknesses").textContent =
      analysis.weaknesses;
    const skillsList = document.getElementById("report-matching-skills");
    skillsList.innerHTML = "";
    if (analysis.matching_skills && analysis.matching_skills.length > 0) {
      analysis.matching_skills.forEach((skill) => {
        const li = document.createElement("li");
        li.textContent = skill;
        skillsList.appendChild(li);
      });
    } else {
      skillsList.innerHTML = "<li>No relevant skills found.</li>";
    }
    updateReportScoreCircle(score);
    showPage(reportPage);
  }

  function updateReportScoreCircle(score) {
    const scoreValueEl = document.getElementById("report-score-value");
    const scoreCircleEl = document.getElementById("report-score-circle");
    scoreValueEl.textContent = score.toFixed(1);
    const percentage = score * 10;
    let color;
    if (percentage < 40) color = "var(--score-low)";
    else if (percentage < 75) color = "var(--score-medium)";
    else color = "var(--score-high)";
    scoreCircleEl.style.background = `conic-gradient(${color} ${percentage}%, #e0e0e0 ${percentage}% 100%)`;
  }

  function showCvError(message) {
    cvErrorDiv.textContent = `Error: ${message}`;
    cvErrorDiv.classList.remove("hidden");
  }
});
