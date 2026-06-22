// Global variable to hold our database data
let centralizedCatalog = [];

// ── Fetch Programs from Database ──────────────────────────────────────────────
async function fetchProgramsFromDatabase() {
    try {
        const response = await fetch('backend.php?action=get_programs');
        const result = await response.json();

        if (result.status === 'success') {
            centralizedCatalog = result.data.map(dbRow => ({
                id:          parseInt(dbRow.id),
                code:        dbRow.course_code,
                title:       dbRow.title,
                college:     dbRow.department,
                desc:        dbRow.description,
                skills:      dbRow.required_skills ? dbRow.required_skills.split(',').map(s => s.trim()) : [],
                idealStrand: dbRow.ideal_strand || '',
                board:       dbRow.board_exam || 'None'
            }));
            console.log("Programs loaded from database:", centralizedCatalog.length);
        }
    } catch (error) {
        console.error("Error fetching programs:", error);
        fireAlertToast("Failed to connect to the database.", "danger");
    }
}

fetchProgramsFromDatabase();

// ── SPA Router ────────────────────────────────────────────────────────────────
const navigationMap = ['home', 'explorer', 'guide'];

function navigate(targetView) {
    navigationMap.forEach(v => document.getElementById(v + 'Section').classList.add('d-none'));
    document.getElementById(targetView + 'Section').classList.remove('d-none');

    document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
    document.getElementById('nav-' + targetView).classList.add('active');

    if (targetView === 'explorer') setupCatalogPage();
    if (targetView === 'guide') switchMappingTab('STEM', document.querySelector('#strandControlTabPanel .sidebar-tab'));
}

// ── Bootstrap UI Init ─────────────────────────────────────────────────────────
let nativeToastElement, systemToastBootstrap, descriptionModalBootstrap;

window.addEventListener('DOMContentLoaded', () => {
    nativeToastElement = document.getElementById('appToast');
    if (window.bootstrap) {
        systemToastBootstrap = new bootstrap.Toast(nativeToastElement);
        descriptionModalBootstrap = new bootstrap.Modal(document.getElementById('specDetailsModal'));
    }
});

// ── Toast ─────────────────────────────────────────────────────────────────────
function fireAlertToast(textPayload, contextStatus = 'dark') {
    if (!systemToastBootstrap) return;
    document.getElementById('appToastBody').innerText = textPayload;
    nativeToastElement.className = `toast align-items-center border-0 shadow-lg text-white bg-${
        contextStatus === 'success' ? 'success' : contextStatus === 'danger' ? 'danger' : 'dark'
    }`;
    systemToastBootstrap.show();
}

// ── Program Detail Modal ──────────────────────────────────────────────────────
function triggerSpecificationDetailModal(programId) {
    const matchObject = centralizedCatalog.find(p => p.id === programId);
    if (!matchObject) return;

    document.getElementById('lblModalTitle').innerText  = `${matchObject.title} [${matchObject.code}]`;
    document.getElementById('lblModalDesc').innerText   = matchObject.desc;
    document.getElementById('lblModalDept').innerText   = matchObject.college;
    document.getElementById('lblModalStrand').innerText = matchObject.idealStrand;
    document.getElementById('lblModalBoard').innerText  = matchObject.board;
    document.getElementById('lblModalSkills').innerHTML = matchObject.skills.map(skill =>
        `<span class="skill-tag">${skill}</span>`
    ).join('');

    descriptionModalBootstrap.show();
    fireAlertToast(`Displaying specification: ${matchObject.code}`, 'dark');
}

// ── Strand Select Toggle ──────────────────────────────────────────────────────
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

// ── Assessment Form — Send to PHP, Render Results ─────────────────────────────
document.getElementById('assessmentForm').addEventListener('submit', async function (event) {
    event.preventDefault();

    const selectedTrack = document.getElementById('strandInput').value === 'Other'
        ? document.getElementById('customStrand').value
        : document.getElementById('strandInput').value;

    const payload = {
        strand:  selectedTrack,
        math:    document.getElementById('mathScore').value,
        science: document.getElementById('scienceScore').value,
        english: document.getElementById('englishScore').value
    };

    fireAlertToast("Processing core grade parameters...", "success");

    try {
        const response = await fetch('backend.php?action=recommend', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify(payload)
        });

        const result = await response.json();

        if (result.status !== 'success') {
            fireAlertToast(result.message || "Recommendation failed.", "danger");
            return;
        }

        // ── Render results returned by PHP ────────────────────────────────────
        const outputElement = document.getElementById('resultsOutputDeck');
        outputElement.innerHTML = result.data.map((item, index) => `
            <div class="p-3 mb-3 rounded-3 bg-light result-stripe border-0 text-start"
                 style="cursor:pointer;"
                 onclick="triggerSpecificationDetailModal(${item.id})">
                <span class="text-uppercase tracking-wider font-weight-bold text-maroon small d-block">
                    Rank Alignment 0${index + 1}
                </span>
                <h5 class="text-dark font-serif my-1">${item.title}</h5>
                <p class="text-muted small mb-0 mt-2">${item.reason}</p>
            </div>
        `).join('');

        document.getElementById('recommenderBox').classList.add('d-none');
        document.getElementById('assessmentResultsBox').classList.remove('d-none');

    } catch (error) {
        console.error("Assessment error:", error);
        fireAlertToast("Could not connect to the server.", "danger");
    }
});

// ── Reset Assessment ──────────────────────────────────────────────────────────
function restartAssessment() {
    document.getElementById('assessmentForm').reset();
    document.getElementById('recommenderBox').classList.remove('d-none');
    document.getElementById('assessmentResultsBox').classList.add('d-none');
    document.getElementById('customStrand').classList.add('d-none');
}

// ── Program Catalog Page ──────────────────────────────────────────────────────
function setupCatalogPage() {
    const dropdown = document.getElementById('collegeFilterDrop');
    if (!dropdown) return;
    const departments = ['All', ...new Set(centralizedCatalog.map(p => p.college))];
    dropdown.innerHTML = departments.map(d =>
        `<option value="${d}">${d === 'All' ? 'All Departments' : d}</option>`
    ).join('');
    filterCatalog();
}

function filterCatalog() {
    const searchPattern       = document.getElementById('catalogSearch').value.toLowerCase();
    const targetedDepartment  = document.getElementById('collegeFilterDrop').value;
    const containerGrid       = document.getElementById('catalogDisplayGrid');
    if (!containerGrid) return;
    containerGrid.innerHTML = '';

    const matchedSubsets = centralizedCatalog.filter(prog => {
        const checkDepartment = targetedDepartment === 'All' || prog.college === targetedDepartment;
        const checkSearch     = prog.title.toLowerCase().includes(searchPattern) || prog.code.toLowerCase().includes(searchPattern);
        return checkDepartment && checkSearch;
    });

    if (matchedSubsets.length === 0) {
        containerGrid.innerHTML = `
            <div class="col-12 text-center py-5 text-muted">
                <i class="bi bi-search display-4 d-block mb-3"></i>
                No programs match your search.
            </div>`;
        return;
    }

    matchedSubsets.forEach(p => {
        containerGrid.innerHTML += `
            <div class="col-md-6 col-lg-4">
                <div class="interactive-program-card h-100 d-flex flex-column"
                     onclick="triggerSpecificationDetailModal(${p.id})">
                    <div class="d-flex justify-content-between align-items-center mb-2">
                        <span class="badge text-dark bg-light px-2 py-1"
                              style="font-size:0.7rem; border:1px solid var(--border-fine);">${p.college}</span>
                        <span class="text-muted small font-weight-bold">${p.code}</span>
                    </div>
                    <h5 class="text-maroon font-serif mb-2">${p.title}</h5>
                    <p class="small text-muted mb-3"
                       style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
                        ${p.desc}
                    </p>
                    <div class="mt-auto pt-2">
                        ${p.skills.slice(0, 2).map(skill => `<span class="skill-tag">${skill}</span>`).join('')}
                    </div>
                </div>
            </div>`;
    });
}

// ── Strand Mapping Guide ──────────────────────────────────────────────────────
function switchMappingTab(trackKey, referenceNode) {
    document.querySelectorAll('#strandControlTabPanel .sidebar-tab').forEach(b => b.classList.remove('active'));
    if (referenceNode) referenceNode.classList.add('active');

    const headingNode = document.getElementById('currentMappedRouteHeader');
    if (headingNode) headingNode.innerText = `${trackKey} Track Blueprint`;

    const primaryMatches = centralizedCatalog.filter(p =>  p.idealStrand.toUpperCase().includes(trackKey.toUpperCase()));
    const lateralMatches = centralizedCatalog.filter(p => !p.idealStrand.toUpperCase().includes(trackKey.toUpperCase())).slice(0, 2);

    populateBlueprintGroup('directPlacementsDeck',     primaryMatches);
    populateBlueprintGroup('alternativePlacementsDeck', lateralMatches);
}

function populateBlueprintGroup(targetContainerId, collection) {
    const insertionTarget = document.getElementById(targetContainerId);
    if (!insertionTarget) return;

    if (collection.length === 0) {
        insertionTarget.innerHTML = `<p class="text-muted small p-3">No standard parameters mapped for this classification.</p>`;
        return;
    }

    insertionTarget.innerHTML = collection.map(p => `
        <div class="col-md-6">
            <div class="interactive-program-card h-100"
                 onclick="triggerSpecificationDetailModal(${p.id})">
                <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="text-maroon font-weight-bold small">${p.code}</span>
                    <i class="bi bi-arrow-up-right text-muted small"></i>
                </div>
                <p class="small text-dark font-weight-bold mb-2">${p.title}</p>
                <div>${p.skills.map(s => `<span class="skill-tag">${s}</span>`).join('')}</div>
            </div>
        </div>`
    ).join('');
}

// ── Grade Calculator Modal (only computation allowed in frontend) ──────────────
let targetFieldId = '';

function openGradeModal(fieldId) {
    targetFieldId = fieldId;
    bootstrap.Modal.getOrCreateInstance(document.getElementById('gradeCalcModal')).show();
}

function computeAndFill() {
    const inputs = document.querySelectorAll('.sub-grade');
    let sum = 0, count = 0;

    inputs.forEach(input => {
        const val = parseFloat(input.value);
        if (!isNaN(val)) { sum += val; count++; }
    });

    if (count > 0) {
        document.getElementById(targetFieldId).value = (sum / count).toFixed(2);
    }

    const modalInstance = bootstrap.Modal.getInstance(document.getElementById('gradeCalcModal'));
    if (modalInstance) modalInstance.hide();
}

function addGradeField() {
    const container = document.createElement('div');
    container.className = 'd-flex gap-2 mb-2 grade-row';
    container.innerHTML = `
        <input type="text"   class="form-control" placeholder="Subject Name">
        <input type="number" class="form-control sub-grade" placeholder="Grade">`;
    document.getElementById('subjectInputs').appendChild(container);
}

// Reset grade modal fields on close
document.getElementById('gradeCalcModal').addEventListener('hidden.bs.modal', function () {
    const container = document.getElementById('subjectInputs');
    const rows = container.querySelectorAll('.grade-row');
    for (let i = 2; i < rows.length; i++) rows[i].remove();
    container.querySelectorAll('input').forEach(input => input.value = '');
});