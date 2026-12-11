
const API_URL = "/api/patients";

// DOM elements
const patientForm = document.getElementById("patientForm");
const patientTableBody = document.getElementById("patientTableBody");
const searchInput = document.getElementById("searchInput");
const message = document.getElementById("message");

const patientIdInput = document.getElementById("patientId");
const formTitle = document.getElementById("formTitle");
const submitButton = document.getElementById("submitButton");
const cancelEditButton = document.getElementById("cancelEdit");

let patients = [];

// All patient fields used by the form
const fields = [
    "name",
    "age",
    "gender",
    "blood_type",
    "medical_condition",
    "date_of_admission",
    "doctor",
    "hospital",
    "insurance_provider",
    "billing_amount",
    "room_number",
    "admission_type",
    "discharge_date",
    "medication",
    "test_results"
];


// Display messages
function showMessage(text, isError = false) {
    message.textContent = text;
    message.style.color = isError ? "#dc2626" : "#15803d";
}


// Check API connection
async function checkAPI() {
    const apiStatus = document.getElementById("apiStatus");

    try {
        const response = await fetch("/api/health");

        if (!response.ok) {
            throw new Error("API is not responding");
        }

        apiStatus.textContent = "API Connected";
        apiStatus.style.background = "#dcfce7";
        apiStatus.style.color = "#166534";

    } catch (error) {
        apiStatus.textContent = "API Disconnected";
        apiStatus.style.background = "#fee2e2";
        apiStatus.style.color = "#991b1b";
    }
}


// READ: Fetch all patients
async function fetchPatients() {
    patientTableBody.innerHTML = `
        <tr><td colspan="17">Loading patient records...</td></tr>
    `;

    try {
        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to fetch patient records");
        }

        patients = await response.json();

        displayPatients(patients);
        updateDashboard(patients);

    } catch (error) {
        patientTableBody.innerHTML = `
            <tr><td colspan="17">Failed to load patient records.</td></tr>
        `;

        showMessage(error.message, true);
    }
}


// Display patients in the table
function displayPatients(data) {

    if (data.length === 0) {
        patientTableBody.innerHTML = `
            <tr><td colspan="17">No patient records found.</td></tr>
        `;
        return;
    }

    patientTableBody.innerHTML = data.map(patient => `
        <tr>
            <td>${patient.id}</td>
            <td>${escapeHTML(patient.name)}</td>
            <td>${patient.age}</td>
            <td>${escapeHTML(patient.gender)}</td>
            <td>${escapeHTML(patient.blood_type)}</td>
            <td>${escapeHTML(patient.medical_condition)}</td>
            <td>${formatDate(patient.date_of_admission)}</td>
            <td>${escapeHTML(patient.doctor)}</td>
            <td>${escapeHTML(patient.hospital)}</td>
            <td>${escapeHTML(patient.insurance_provider)}</td>
            <td>${formatAmount(patient.billing_amount)}</td>
            <td>${patient.room_number ?? ""}</td>
            <td>${escapeHTML(patient.admission_type)}</td>
            <td>${formatDate(patient.discharge_date)}</td>
            <td>${escapeHTML(patient.medication)}</td>
            <td>${escapeHTML(patient.test_results)}</td>

            <td>
                <button
                    class="action-button"
                    data-action="edit"
                    data-id="${patient.id}">
                    Edit
                </button>

                <button
                    class="action-button delete-button"
                    data-action="delete"
                    data-id="${patient.id}">
                    Delete
                </button>
            </td>
        </tr>
    `).join("");
}


// Escape user-provided text before inserting it into HTML
function escapeHTML(value) {
    const div = document.createElement("div");
    div.textContent = value ?? "";
    return div.innerHTML;
}


// Format dates
function formatDate(value) {
    return value || "";
}


// Format billing amount
function formatAmount(value) {
    if (value === null || value === undefined) {
        return "";
    }

    return Number(value).toFixed(2);
}


// Update dashboard statistics
function updateDashboard(data) {

    document.getElementById("totalPatients").textContent =
        data.length;

    document.getElementById("urgentPatients").textContent =
        data.filter(patient =>
            patient.admission_type?.toLowerCase() === "urgent"
        ).length;

    document.getElementById("normalResults").textContent =
        data.filter(patient =>
            patient.test_results?.toLowerCase() === "normal"
        ).length;
}


// Collect form data
function getFormData() {

    const patientData = {};

    fields.forEach(field => {

        const value = document.getElementById(field).value.trim();

        if (field === "age" || field === "room_number") {
            patientData[field] = value === "" ? null : Number(value);
        }

        else if (field === "billing_amount") {
            patientData[field] = value === "" ? null : Number(value);
        }

        else {
            patientData[field] = value === "" ? null : value;
        }
    });

    return patientData;
}


// CREATE and UPDATE patient
patientForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const patientId = patientIdInput.value;
    const patientData = getFormData();

    const isEditing = Boolean(patientId);

    const url = isEditing
        ? `${API_URL}/${patientId}`
        : API_URL;

    const method = isEditing ? "PUT" : "POST";

    try {

        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(patientData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(
                errorData.detail
                    ? JSON.stringify(errorData.detail)
                    : "Unable to save patient"
            );
        }

        showMessage(
            isEditing
                ? "Patient updated successfully!"
                : "Patient added successfully!"
        );

        resetForm();
        await fetchPatients();

    } catch (error) {
        showMessage(error.message, true);
    }
});


// EDIT: Load patient details into the form
function editPatient(id) {

    const patient = patients.find(
        item => item.id === id
    );

    if (!patient) {
        showMessage("Patient not found.", true);
        return;
    }

    patientIdInput.value = patient.id;

    fields.forEach(field => {
        document.getElementById(field).value =
            patient[field] ?? "";
    });

    formTitle.textContent = "Update Patient";
    submitButton.textContent = "Update Patient";
    cancelEditButton.hidden = false;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


// DELETE: Remove patient
async function deletePatient(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this patient record?"
    );

    if (!confirmed) {
        return;
    }

    try {

        const response = await fetch(`${API_URL}/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete patient");
        }

        showMessage("Patient deleted successfully!");

        await fetchPatients();

    } catch (error) {
        showMessage(error.message, true);
    }
}


// Handle table action buttons
patientTableBody.addEventListener("click", function(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const id = Number(button.dataset.id);

    if (button.dataset.action === "edit") {
        editPatient(id);
    }

    if (button.dataset.action === "delete") {
        deletePatient(id);
    }
});


// Reset form
function resetForm() {

    patientForm.reset();

    patientIdInput.value = "";

    formTitle.textContent = "Add New Patient";

    submitButton.textContent = "Add Patient";

    cancelEditButton.hidden = true;
}


// Cancel edit
cancelEditButton.addEventListener("click", resetForm);


// SEARCH: Filter patient records
searchInput.addEventListener("input", function() {

    const searchValue = searchInput.value.toLowerCase().trim();

    const filteredPatients = patients.filter(patient => {

        return [
            patient.name,
            patient.doctor,
            patient.hospital,
            patient.medical_condition,
            patient.blood_type
        ].some(value =>
            String(value ?? "").toLowerCase().includes(searchValue)
        );
    });

    displayPatients(filteredPatients);
});


// Start application
checkAPI();
fetchPatients();
