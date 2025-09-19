// --- DATA ---
// ข้อมูลจำลองของผู้ป่วย สามารถเพิ่ม/ลดได้
const patients = [
    { id: 1, bed: 'A-101', name: 'นายสมชาย ใจดี', status: 'normal' },
    { id: 2, bed: 'A-102', name: 'นางสมศรี มีสุข', status: 'normal' },
    { id: 3, bed: 'A-103', name: 'นายมานะ อดทน', status: 'warning' },
    { id: 4, bed: 'B-201', name: 'น.ส.ใจดี ยิ้มแย้ม', status: 'normal' },
    { id: 5, bed: 'B-202', name: 'นายวินัย ดีพร้อม', status: 'critical' },
    { id: 6, bed: 'B-203', name: 'นางวันเพ็ญ เดือนสว่าง', status: 'normal' },
    { id: 7, bed: 'C-301', name: 'นายเอกชัย สามารถ', status: 'normal' },
    { id: 8, bed: 'C-302', name: 'น.ส.มานี รักไทย', status: 'warning' },
];

// --- MAPPING ---
// สำหรับแปลงค่า status เป็น text ที่จะแสดงผล
const statusMap = {
    normal: 'ปกติ',
    warning: 'เฝ้าระวัง',
    critical: 'รุนแรง'
};

// --- FUNCTIONS ---
/**
 * สร้างการ์ดผู้ป่วย 1 ใบจากข้อมูล object
 * @param {object} patient - ข้อมูลผู้ป่วย
 * @returns {string} - HTML string ของการ์ด
 */
function createPatientCardHTML(patient) {
    const statusText = statusMap[patient.status];
    const timestamp = new Date().toLocaleTimeString('th-TH');

    return `
        <div class="patient-card" id="patient-${patient.id}">
            <div>
                <div class="card-header">
                    <h2 class="bed-number">เตียง ${patient.bed}</h2>
                </div>
                <p class="patient-name">${patient.name}</p>
                <div class="status status-${patient.status}">${statusText}</div>
            </div>
            <div class="card-footer">
                อัปเดตล่าสุด: <span class="timestamp">${timestamp}</span>
            </div>
        </div>
    `;
}

/**
 * แสดงผลการ์ดผู้ป่วยทั้งหมดบน Dashboard
 */
function renderDashboard() {
    const dashboardElement = document.getElementById('dashboard');
    let allCardsHTML = '';
    for (const patient of patients) {
        allCardsHTML += createPatientCardHTML(patient);
    }
    dashboardElement.innerHTML = allCardsHTML;
}

/**
 * อัปเดตสถานะของการ์ดผู้ป่วย 1 ใบ
 * @param {number} patientId - ID ของผู้ป่วยที่ต้องการอัปเดต
 * @param {string} newStatus - สถานะใหม่ ('normal', 'warning', 'critical')
 */
function updatePatientStatus(patientId, newStatus) {
    const card = document.getElementById(`patient-${patientId}`);
    if (!card) return;

    // อัปเดตข้อมูลใน array หลัก
    const patient = patients.find(p => p.id === patientId);
    patient.status = newStatus;

    // อัปเดต UI
    const statusElement = card.querySelector('.status');
    statusElement.className = `status status-${newStatus}`; // เปลี่ยน class ทั้งหมด
    statusElement.textContent = statusMap[newStatus];

    const timestampElement = card.querySelector('.timestamp');
    timestampElement.textContent = new Date().toLocaleTimeString('th-TH');
}

/**
 * จำลองการรับข้อมูลจากเซ็นเซอร์และอัปเดตสถานะแบบสุ่ม
 */
function simulateDataStream() {
    setInterval(() => {
        // สุ่มเลือกผู้ป่วย 1 คน
        const randomPatientIndex = Math.floor(Math.random() * patients.length);
        const patientToUpdate = patients[randomPatientIndex];

        // สุ่มสถานะใหม่ (ให้น้ำหนัก 'normal' มากที่สุด)
        const statuses = ['normal', 'normal', 'normal', 'normal', 'warning', 'warning', 'critical'];
        const newRandomStatus = statuses[Math.floor(Math.random() * statuses.length)];

        // อัปเดตสถานะ
        updatePatientStatus(patientToUpdate.id, newRandomStatus);

    }, 2500); // อัปเดตทุก 2.5 วินาที
}

// --- INITIALIZATION ---
// รอให้หน้าเว็บโหลดเสร็จก่อนเริ่มทำงาน
document.addEventListener('DOMContentLoaded', () => {
    renderDashboard();   // แสดงผลครั้งแรก
    simulateDataStream(); // เริ่มจำลองการอัปเดตข้อมูล
});