// hardcoded course data
const centralizedCatalog = [
    { id: 1, code: 'BSIT', title: 'BS Information Technology', college: 'Technology', desc: 'Focuses on critical installation, software deployment, custom logic design, cloud scaling infrastructure operations, and systematic network troubleshooting metrics.', skills: ['Critical Thinking', 'Problem Solving', 'Logic'], idealStrand: 'TVL-ICT, STEM', board: 'No Qualification Required' },
    { id: 2, code: 'BSCS', title: 'BS Computer Science', college: 'Technology', desc: 'Deep dive into computational mathematics theory, predictive algorithm design structure, discrete logic structures, and advanced systems engine creation frameworks.', skills: ['Advanced Math', 'Algorithm Structure', 'Data Structures'], idealStrand: 'STEM', board: 'No Qualification Required' },
    { id: 3, code: 'BSCE', title: 'BS Civil Engineering', college: 'Engineering', desc: 'Comprehensive structural analysis engineering, mathematical load metrics, material science optimization, urban grid layout design workflows.', skills: ['Physics Foundations', 'Advanced Math', 'Spatial Optimization'], idealStrand: 'STEM', board: 'Professional Board Required' },
    { id: 4, code: 'BSA', title: 'BS Accountancy', college: 'Accountancy', desc: 'Rigorous structural audit mechanics, public financial reporting parameters, system taxation laws compliance, corporate accounting strategy matrices.', skills: ['Attention to Detail', 'Quantitative Logic', 'System Auditing'], idealStrand: 'ABM', board: 'CPA Licensure Required' },
    { id: 5, code: 'BABR', title: 'BA Broadcasting', college: 'Media', desc: 'Mass media structural design, script execution, creative digital narrative production mechanics, real-time communication delivery processes.', skills: ['Oral Delivery', 'Creative Direction', 'Writing Engine'], idealStrand: 'HUMSS', board: 'No Qualification Required' },
    { id: 6, code: 'BSPSY', title: 'BS Psychology', college: 'Humanities', desc: 'Scientific evaluation profiles, mental metric research processes, experimental validation benchmarks, human development assessment operations.', skills: ['Empathy Profiles', 'Statistical Analysis', 'Human Metrics'], idealStrand: 'HUMSS, STEM', board: 'Psychometrician Board Exam' }
];

// SPA (single page app router)
const navigationMap = ['home', 'explorer', 'guide'];
function navigate(targetView) {
    navigationMap.forEach(v => document.getElementById(v + 'Section').classList.add('d-none'));
    document.getElementById(targetView + 'Section').classList.remove('d-none');

    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    document.getElementById('nav-' + targetView).classList.add('active');

    if (targetView === 'explorer') setupCatalogPage();
    if (targetView === 'guide') switchMappingTab('STEM', document.querySelector('#strandControlTabPanel .sidebar-tab'));
}

// global UI elements
let nativeToastElement, systemToastBootstrap, descriptionModalBootstrap;

// Initialize controllers cleanly after DOM layout loads securely
window.addEventListener('DOMContentLoaded', () => {
    nativeToastElement = document.getElementById('appToast');
    if (window.bootstrap) {
        systemToastBootstrap = new bootstrap.Toast(nativeToastElement);
        descriptionModalBootstrap = new bootstrap.Modal(document.getElementById('specDetailsModal'));
    }
});

// toast notifcation
function fireAlertToast(textPayload, contextStatus = 'dark') {
    if (!systemToastBootstrap) return; // Prevent crashes if bootstrap hasn't hooked
    document.getElementById('appToastBody').innerText = textPayload;
    nativeToastElement.className = `toast align-items-center border-0 shadow-lg text-white bg-${contextStatus === 'success' ? 'success' : contextStatus === 'danger' ? 'danger' : 'dark'}`;
    systemToastBootstrap.show();
}

function triggerSpecificationDetailModal(programId) {
    const matchObject = centralizedCatalog.find(p => p.id === programId);
    document.getElementById('lblModalTitle').innerText = `${matchObject.title} [${matchObject.code}]`;
    document.getElementById('lblModalDesc').innerText = matchObject.desc;
    document.getElementById('lblModalDept').innerText = matchObject.college;
    document.getElementById('lblModalStrand').innerText = matchObject.idealStrand;
    document.getElementById('lblModalBoard').innerText = matchObject.board;

    document.getElementById('lblModalSkills').innerHTML = matchObject.skills.map(skill => `<span class="skill-tag">${skill}</span>`).join('');

    descriptionModalBootstrap.show();
    fireAlertToast(`Displaying layout specification: ${matchObject.code}`, 'dark');
}

// form actions
document.getElementById('strandInput').addEventListener('change', (e) => {
    const targetField = document.getElementById('customStrand');
    if (e.target.value === 'Other') {
        targetField.classList.remove('d-none');
        targetField.required = true;
    } else {
        targetField.classList.add('d-none');
        targetField.required = false;
    }
});

document.getElementById('assessmentForm').addEventListener('submit', function (event) {
    event.preventDefault();

    const selectedTrack = document.getElementById('strandInput').value === 'Other' ? document.getElementById('customStrand').value : document.getElementById('strandInput').value;

    // Fallback 
    const scoreMath = parseInt(document.getElementById('mathScore').value) || 0;
    const scoreScience = parseInt(document.getElementById('scienceScore').value) || 0;
    const scoreEnglish = parseInt(document.getElementById('englishScore').value) || 0;

    // grade range (for validation of input)
    if (scoreMath < 0 || scoreMath > 100 || scoreScience < 0 || scoreScience > 100 || scoreEnglish < 0 || scoreEnglish > 100) {
        fireAlertToast("Please enter logical grade variants between 0 and 100.", "danger");
        return;
    }

    fireAlertToast("Processing core grade parameters...", "success");

    // recommendation logic 
    let matchingPool = [];

    if ((selectedTrack === 'STEM' || scoreMath >= 90) && scoreMath >= 85 && scoreScience >= 85) {
        matchingPool.push({ title: "BS Civil Engineering", framework: "Your analytical and calculation profiles perfectly clear the high performance thresholds required for PUP Engineering courses." });
        matchingPool.push({ title: "BS Computer Science", framework: "Excellent mathematics scores confirm high capability metrics for technical computing structures and structural logic designs." });
    }
    if (scoreMath >= 85 || selectedTrack === 'TVL-ICT') {
        matchingPool.push({ title: "BS Information Technology", framework: "Strong logical processing performance fits computing paradigms cleanly, balancing development tracks." });
    }
    if (selectedTrack === 'ABM' || scoreMath >= 85) {
        matchingPool.push({ title: "BS Accountancy", framework: "High calculation accuracy and structural evaluation skills meet professional standards required for business environments." });
    }
    if (scoreEnglish >= 85) {
        matchingPool.push({ title: "BA Broadcasting", framework: "Excellent linguistic scores signify potential success in communication strategies and media execution modules." });
    }
    if (scoreEnglish >= 80 && scoreScience >= 80) {
        matchingPool.push({ title: "BS Psychology", framework: "Balanced score distributions across communication tracking and analytical fields support paths in the behavioral science space." });
    }
    if (matchingPool.length === 0) {
        matchingPool.push({ title: "BS Entrepreneurship", framework: "A highly resilient path offering balanced strategic execution variables applicable across any track." });
    }

    // output
    const outputElement = document.getElementById('resultsOutputDeck');
    outputElement.innerHTML = matchingPool.slice(0, 3).map((item, index) => `
        <div class="p-3 mb-3 rounded-3 bg-light result-stripe border-0 text-start">
            <span class="text-uppercase tracking-wider font-weight-bold text-maroon small d-block">Rank Alignment 0${index + 1}</span>
            <h5 class="text-dark font-serif my-1">${item.title}</h5>
            <p class="text-muted small mb-0 mt-2">${item.framework}</p>
        </div>
    `).join('');

    document.getElementById('recommenderBox').classList.add('d-none');
    document.getElementById('assessmentResultsBox').classList.remove('d-none');
});


// reset button
function restartAssessment() {
    document.getElementById('assessmentForm').reset();
    document.getElementById('recommenderBox').classList.remove('d-none');
    document.getElementById('assessmentResultsBox').classList.add('d-none');
    document.getElementById('customStrand').classList.add('d-none');
}

// catalog section
function setupCatalogPage() {
    const dropdown = document.getElementById('collegeFilterDrop');
    if (!dropdown) return;
    const departments = ['All', ...new Set(centralizedCatalog.map(p => p.college))];
    dropdown.innerHTML = departments.map(d => `<option value="${d}">${d === 'All' ? 'All Departments' : d}</option>`).join('');
    filterCatalog();
}

function filterCatalog() {
    const searchPattern = document.getElementById('catalogSearch').value.toLowerCase();
    const targetedDepartment = document.getElementById('collegeFilterDrop').value;
    const containerGrid = document.getElementById('catalogDisplayGrid');
    if (!containerGrid) return;
    containerGrid.innerHTML = '';

    const matchedSubsets = centralizedCatalog.filter(prog => {
        const checkDepartment = targetedDepartment === 'All' || prog.college === targetedDepartment;
        const checkSearch = prog.title.toLowerCase().includes(searchPattern) || prog.code.toLowerCase().includes(searchPattern);
        return checkDepartment && checkSearch;
    });

    matchedSubsets.forEach(p => {
        containerGrid.innerHTML += `
            <div class="col-md-6 col-lg-4">
                <div class="interactive-program-card h-100 d-flex flex-column" onclick="triggerSpecificationDetailModal(${p.id})">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <span class="badge text-dark bg-light px-2 py-1" style="font-size:0.7rem; border:1px solid var(--border-fine);">${p.college}</span>
                        <span class="text-muted small font-weight-bold">${p.code}</span>
                    </div>
                    <h5 class="text-maroon font-serif mb-2">${p.title}</h5>
                    <p class="small text-muted mb-3" style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${p.desc}</p>
                    <div class="mt-auto pt-2">${p.skills.slice(0, 2).map(skill => `<span class="skill-tag">${skill}</span>`).join('')}</div>
                </div>
            </div>
        `;
    });
}

// swtiching of tabs (nav)
function switchMappingTab(trackKey, referenceNode) {
    document.querySelectorAll('#strandControlTabPanel .sidebar-tab').forEach(b => b.classList.remove('active'));
    if (referenceNode) referenceNode.classList.add('active');

    const headingNode = document.getElementById('currentMappedRouteHeader');
    if (headingNode) headingNode.innerText = `${trackKey} Track Blueprint`;

    const primaryMatches = centralizedCatalog.filter(p => p.idealStrand.includes(trackKey));
    const lateralMatches = centralizedCatalog.filter(p => !p.idealStrand.includes(trackKey)).slice(0, 2);

    populateBlueprintGroup('directPlacementsDeck', primaryMatches);
    populateBlueprintGroup('alternativePlacementsDeck', lateralMatches);
}

function populateBlueprintGroup(targetContainerId, collection) {
    const insertionTarget = document.getElementById(targetContainerId);
    if (!insertionTarget) return;
    if (collection.length === 0) {
        insertionTarget.innerHTML = `<p class="text-muted small p-3">No standard parameters mapped for this dynamic classification.</p>`;
        return;
    }

    insertionTarget.innerHTML = collection.map(p => `
        <div class="col-md-6">
            <div class="interactive-program-card h-100" onclick="triggerSpecificationDetailModal(${p.id})">
                <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="text-maroon font-weight-bold small">${p.code}</span>
                    <i class="bi bi-arrow-up-right text-muted small"></i>
                </div>
                <p class="small text-dark font-weight-bold mb-2">${p.title}</p>
                <div>${p.skills.map(s => `<span class="skill-tag">${s}</span>`).join('')}</div>
            </div>
        </div>
    `).join('');
}

let targetFieldId = '';

// Open the modal safely
function openGradeModal(fieldId) {
    targetFieldId = fieldId;
    const modalElement = document.getElementById('gradeCalcModal');
    
    // getOrCreateInstance is the standard way to handle Bootstrap modals
    const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
    modal.show();
}

// Close the modal safely
function computeAndFill() {
    const inputs = document.querySelectorAll('.sub-grade');
    let sum = 0;
    let count = 0;

    inputs.forEach(input => {
        const val = parseFloat(input.value);
        if (!isNaN(val)) {
            sum += val;
            count++;
        }
    });

    if (count > 0) {
        const avg = (sum / count).toFixed(2);
        document.getElementById(targetFieldId).value = avg;
    }

    // Hide the modal safely using the same instance mechanism
    const modalElement = document.getElementById('gradeCalcModal');
    const modalInstance = bootstrap.Modal.getInstance(modalElement);
    if (modalInstance) {
        modalInstance.hide();
    }
    
    // Clear inputs for next time
    inputs.forEach(i => i.value = '');
}

function addGradeField() {
    const container = document.getElementById('subjectInputs');
    
    // Create the row container
    const row = document.createElement('div');
    row.className = 'd-flex gap-2 mb-2 grade-row';
    
    // Add the Subject Name and Grade inputs
    row.innerHTML = `
        <input type="text" class="form-control" placeholder="Subject Name">
        <input type="number" class="form-control sub-grade" placeholder="Grade">
    `;
    
    container.appendChild(row);
}

// 1. Listen for the modal to be hidden
const modalElement = document.getElementById('gradeCalcModal');

modalElement.addEventListener('hidden.bs.modal', function () {
    resetModalFields();
});

// 2. The function to reset the content
function resetModalFields() {
    const container = document.getElementById('subjectInputs');
    const rows = container.querySelectorAll('.grade-row');

    // Keep only the first 2 rows (default state) and remove any extra rows added
    for (let i = 2; i < rows.length; i++) {
        rows[i].remove();
    }

    // Clear the values of the remaining input fields
    container.querySelectorAll('input').forEach(input => {
        input.value = '';
    });
}