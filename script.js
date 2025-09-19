document.addEventListener('DOMContentLoaded', () => {
    // --- Mock Data ---
    const patients = [
        { id: 'P001', name: 'นายมานะ สุขสบาย', bed: 'เตียง 1', status: 'normal', heartRate: 72, respirationRate: 16, isBedOccupied: true, lastMovement: 'พลิกตัวเล็กน้อย', sleepPattern: 'หลับลึก', activityLevel: 1, hrHistory: [], rrHistory: [], movementHistory: [], settings: {hrThresholdMax: 100, hrThresholdMin: 60, respThresholdMax: 22, respThresholdMin: 12, bedExitDelay: 10} },
        { id: 'P002', name: 'นางสาวเมตตา ดีงาม', bed: 'เตียง 2', status: 'warning', heartRate: 95, respirationRate: 20, isBedOccupied: true, lastMovement: 'กระสับกระส่าย', sleepPattern: 'หลับไม่สนิท', activityLevel: 3, hrHistory: [], rrHistory: [], movementHistory: [], settings: {hrThresholdMax: 100, hrThresholdMin: 60, respThresholdMax: 22, respThresholdMin: 12, bedExitDelay: 10} },
        { id: 'P003', name: 'นายสมศักดิ์ ขยันยิ่ง', bed: 'เตียง 3', status: 'normal', heartRate: 68, respirationRate: 14, isBedOccupied: true, lastMovement: 'ไม่มีการเคลื่อนไหว', sleepPattern: 'หลับปกติ', activityLevel: 0, hrHistory: [], rrHistory: [], movementHistory: [], settings: {hrThresholdMax: 100, hrThresholdMin: 60, respThresholdMax: 22, respThresholdMin: 12, bedExitDelay: 10} },
        { id: 'P004', name: 'นางวันดี มีชัย', bed: 'เตียง 4', status: 'critical', heartRate: 110, respirationRate: 25, isBedOccupied: false, lastMovement: 'ลุกจากเตียง', sleepPattern: 'ตื่นตัว', activityLevel: 4, hrHistory: [], rrHistory: [], movementHistory: [], settings: {hrThresholdMax: 100, hrThresholdMin: 60, respThresholdMax: 22, respThresholdMin: 12, bedExitDelay: 10} },
    ];

    let currentPatientId = null;
    let heartRateChart, respirationRateChart, movementChart; // Chart.js instances

    // Configuration for charts
    const CHART_HISTORY_LENGTH = 30; // Number of data points to keep (e.g., 30 points for 30 minutes if update every minute)
    const SIMULATION_INTERVAL_MS = 3000; // Update every 3 seconds

    // --- DOM Elements ---
    const patientNavList = document.getElementById('patient-nav-list');
    const currentPatientName = document.getElementById('current-patient-name');
    const currentPatientBed = document.getElementById('current-patient-bed');
    const currentPatientStatus = document.getElementById('current-patient-status');
    
    // Summary elements
    const summaryHeartRateEl = document.getElementById('summary-heart-rate');
    const summaryRespirationRateEl = document.getElementById('summary-respiration-rate');
    const summaryBedStatusEl = document.getElementById('summary-bed-status');
    const summaryLastMovementEl = document.getElementById('summary-last-movement');
    const summarySleepPatternEl = document.getElementById('summary-sleep-pattern');
    const summaryActivityLevelEl = document.getElementById('summary-activity-level');

    const availableBedsEl = document.getElementById('available-beds');
    const criticalPatientsEl = document.getElementById('critical-patients');
    const warningPatientsEl = document.getElementById('warning-patients');
    const alertLogEl = document.getElementById('alert-log');
    const acknowledgeBedAlertBtn = document.getElementById('acknowledge-bed-alert');
    
    // Settings inputs
    const hrThresholdMaxInput = document.getElementById('hr-threshold-max');
    const hrThresholdMinInput = document.getElementById('hr-threshold-min');
    const respThresholdMaxInput = document.getElementById('resp-threshold-max');
    const respThresholdMinInput = document.getElementById('resp-threshold-min');
    const bedExitDelayInput = document.getElementById('bed-exit-delay');
    const saveSettingsBtn = document.getElementById('save-settings-btn');

    // UI State elements
    const noPatientSelectedView = document.getElementById('no-patient-selected');
    const patientDetailsView = document.getElementById('patient-details-view');

    const alertPopup = document.getElementById('alert-popup');
    const popupTitle = document.getElementById('popup-title');
    const popupMessage = document.getElementById('popup-message');
    const closePopupBtn = alertPopup.querySelector('.close-btn');
    const acknowledgePopupBtn = alertPopup.querySelector('.acknowledge-btn');

    // --- Helper Functions ---
    function updateWardOverview() {
        const occupiedBeds = patients.filter(p => p.isBedOccupied).length;
        availableBedsEl.textContent = 10 - occupiedBeds;
        criticalPatientsEl.textContent = patients.filter(p => p.status === 'critical').length;
        warningPatientsEl.textContent = patients.filter(p => p.status === 'warning').length;
    }

    function renderPatientList() {
        patientNavList.innerHTML = '';
        patients.forEach(patient => {
            const li = document.createElement('li');
            li.textContent = `${patient.name} (${patient.bed})`;
            li.dataset.patientId = patient.id;
            if (patient.id === currentPatientId) {
                li.classList.add('active');
            }
            // Add status class to list item for visual cues
            li.classList.remove('status-critical', 'status-warning'); // Clear previous
            if (patient.status === 'critical') {
                li.classList.add('status-critical');
            } else if (patient.status === 'warning') {
                li.classList.add('status-warning');
            }
            patientNavList.appendChild(li);
        });
    }

    function updatePatientDetail(patient) {
        if (!patient) {
            // Clear details if no patient is selected or found
            noPatientSelectedView.classList.add('active');
            patientDetailsView.classList.remove('active');
            return;
        }

        noPatientSelectedView.classList.remove('active');
        patientDetailsView.classList.add('active');

        currentPatientName.textContent = patient.name;
        currentPatientBed.textContent = patient.bed;

        currentPatientStatus.className = '';
        currentPatientStatus.classList.add('status-' + patient.status);
        currentPatientStatus.textContent = patient.status === 'normal' ? 'ปกติ' :
                                         patient.status === 'warning' ? 'เฝ้าระวัง' : 'วิกฤติ';

        // Update Summary Card
        summaryHeartRateEl.textContent = patient.heartRate;
        summaryRespirationRateEl.textContent = patient.respirationRate;
        summaryBedStatusEl.textContent = patient.isBedOccupied ? 'บนเตียง' : 'ลุกจากเตียง!';
        summaryBedStatusEl.style.color = patient.isBedOccupied ? 'var(--success-color)' : 'var(--danger-color)';
        summaryLastMovementEl.textContent = patient.lastMovement;
        summarySleepPatternEl.textContent = patient.sleepPattern;
        summaryActivityLevelEl.textContent = patient.activityLevel;

        // Show acknowledge button only if patient is off bed AND critical
        if (!patient.isBedOccupied && patient.status === 'critical') {
            acknowledgeBedAlertBtn.style.display = 'block';
        } else {
            acknowledgeBedAlertBtn.style.display = 'none';
        }

        // Update charts
        updateChart(heartRateChart, patient.hrHistory, 'อัตราการเต้นของหัวใจ (bpm)', 'var(--primary-color)');
        updateChart(respirationRateChart, patient.rrHistory, 'อัตราการหายใจ (ครั้ง/นาที)', 'var(--success-color)');
        updateChart(movementChart, patient.movementHistory, 'กิจกรรมการเคลื่อนไหว (ระดับ)', 'var(--warning-color)', 'bar');

        // Update settings inputs
        hrThresholdMaxInput.value = patient.settings.hrThresholdMax;
        hrThresholdMinInput.value = patient.settings.hrThresholdMin;
        respThresholdMaxInput.value = patient.settings.respThresholdMax;
        respThresholdMinInput.value = patient.settings.respThresholdMin;
        bedExitDelayInput.value = patient.settings.bedExitDelay;
    }

    function selectPatient(patientId) {
        currentPatientId = patientId;
        const patient = patients.find(p => p.id === patientId);
        updatePatientDetail(patient);
        renderPatientList(); // Re-render to highlight active patient
    }

    function addAlertToLog(message, level = 'high') {
        const li = document.createElement('li');
        const now = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        li.textContent = `[${now}] ${message}`;
        li.classList.add(level);
        alertLogEl.prepend(li);
        // Keep only last 20 alerts
        while (alertLogEl.children.length > 20) {
            alertLogEl.lastChild.remove();
        }
    }

    function showAlertPopup(title, message, level = 'high') {
        popupTitle.textContent = title;
        popupMessage.textContent = message;
        alertPopup.className = `alert-popup show ${level}`; // Use template literal for classes
    }

    function closeAlertPopup() {
        alertPopup.classList.remove('show', 'high', 'medium', 'low');
    }

    // --- Chart.js Initialization ---
    function initCharts() {
        const createChart = (ctxId, label, color, type = 'line', maxVal = null) => {
            const ctx = document.getElementById(ctxId).getContext('2d');
            return new Chart(ctx, {
                type: type,
                data: {
                    labels: Array(CHART_HISTORY_LENGTH).fill(''), // Initialize with empty labels
                    datasets: [{
                        label: label,
                        data: Array(CHART_HISTORY_LENGTH).fill(0), // Initialize with zero data
                        borderColor: color,
                        backgroundColor: type === 'line' ? `${color}40` : color, // 40 for 25% opacity
                        tension: 0.2, // Smoother lines
                        fill: type === 'line',
                        borderWidth: 2,
                        pointRadius: 3
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: {
                        duration: 0 // Disable animation for real-time updates
                    },
                    scales: {
                        x: {
                            type: 'category',
                            title: {
                                display: true,
                                text: 'เวลา'
                            },
                            ticks: {
                                maxRotation: 45,
                                minRotation: 45
                            }
                        },
                        y: {
                            beginAtZero: type !== 'line',
                            max: maxVal,
                            title: {
                                display: true,
                                text: label.includes('bpm') ? 'bpm' : (label.includes('หายใจ') ? 'ครั้ง/นาที' : 'ระดับ')
                            }
                        }
                    },
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            callbacks: {
                                title: function(context) {
                                    return context[0].label; // Show time label as title
                                },
                                label: function(context) {
                                    return `${context.dataset.label}: ${context.raw}`; // Show data value
                                }
                            }
                        }
                    }
                }
            });
        };

        heartRateChart = createChart('heartRateChart', 'อัตราการเต้นของหัวใจ (bpm)', getComputedStyle(document.documentElement).getPropertyValue('--primary-color'), 'line');
        respirationRateChart = createChart('respirationRateChart', 'อัตราการหายใจ (ครั้ง/นาที)', getComputedStyle(document.documentElement).getPropertyValue('--success-color'), 'line');
        movementChart = createChart('movementChart', 'กิจกรรมการเคลื่อนไหว (ระดับ)', getComputedStyle(document.documentElement).getPropertyValue('--warning-color'), 'bar', 5);
    }

    function updateChart(chart, newData, label, color, type = 'line') {
        const limitedData = newData.slice(-CHART_HISTORY_LENGTH);
        
        // Generate more meaningful time labels
        chart.data.labels = limitedData.map((_, i) => {
            const date = new Date(Date.now() - (limitedData.length - 1 - i) * SIMULATION_INTERVAL_MS);
            return date.toLocaleTimeString('th-TH', { minute: '2-digit', second: '2-digit' });
        });
        
        // Fill remaining with empty if data is less than history length
        while (chart.data.labels.length < CHART_HISTORY_LENGTH) {
            chart.data.labels.unshift('');
            chart.data.datasets[0].data.unshift(0); // Fill with 0 or null
        }

        chart.data.datasets[0].data = limitedData;
        chart.update();
    }

    // --- Event Listeners ---
    patientNavList.addEventListener('click', (event) => {
        const li = event.target.closest('li');
        if (li && li.dataset.patientId) {
            selectPatient(li.dataset.patientId);
        }
    });

    acknowledgeBedAlertBtn.addEventListener('click', () => {
        const patient = patients.find(p => p.id === currentPatientId);
        if (patient) {
            patient.status = 'normal';
            patient.isBedOccupied = true;
            patient.lastMovement = 'กลับขึ้นเตียง';
            patient.activityLevel = 0;
            updatePatientDetail(patient);
            renderPatientList();
            addAlertToLog(`ผู้ป่วย ${patient.name} (เตียง ${patient.bed}) ได้รับการดูแลจากการลุกจากเตียง`, 'medium');
        }
    });

    saveSettingsBtn.addEventListener('click', () => {
        const patient = patients.find(p => p.id === currentPatientId);
        if (patient) {
            // Validate inputs before saving
            const hrMax = parseInt(hrThresholdMaxInput.value);
            const hrMin = parseInt(hrThresholdMinInput.value);
            const respMax = parseInt(respThresholdMaxInput.value);
            const respMin = parseInt(respThresholdMinInput.value);
            const bedDelay = parseInt(bedExitDelayInput.value);

            if (isNaN(hrMax) || isNaN(hrMin) || isNaN(respMax) || isNaN(respMin) || isNaN(bedDelay)) {
                alert('กรุณากรอกข้อมูลการตั้งค่าให้ครบถ้วนและถูกต้อง (ตัวเลขเท่านั้น).');
                return;
            }
            if (hrMin >= hrMax || respMin >= respMax || bedDelay < 0) {
                alert('โปรดตรวจสอบค่า: HR ต่ำสุดต้องน้อยกว่า HR สูงสุด, RR ต่ำสุดต้องน้อยกว่า RR สูงสุด, และหน่วงเวลาต้องไม่ติดลบ.');
                return;
            }

            patient.settings = {
                hrThresholdMax: hrMax,
                hrThresholdMin: hrMin,
                respThresholdMax: respMax,
                respThresholdMin: respMin,
                bedExitDelay: bedDelay,
            };
            alert('บันทึกการตั้งค่าสำเร็จ!');
        } else {
            alert('กรุณาเลือกผู้ป่วยก่อนบันทึกการตั้งค่า.');
        }
    });

    closePopupBtn.addEventListener('click', closeAlertPopup);
    acknowledgePopupBtn.addEventListener('click', closeAlertPopup);


    // --- Mock Data Simulation (for demonstration) ---
    function simulateSensorData() {
        patients.forEach(patient => {
            // Simulate Heart Rate
            let newHR = patient.heartRate + Math.floor(Math.random() * 5) - 2; // +/- 2 bpm
            newHR = Math.max(45, Math.min(135, newHR)); // Keep within realistic bounds
            patient.heartRate = newHR;
            patient.hrHistory.push(newHR);
            if (patient.hrHistory.length > CHART_HISTORY_LENGTH) patient.hrHistory.shift();

            // Simulate Respiration Rate
            let newRR = patient.respirationRate + Math.floor(Math.random() * 3) - 1; // +/- 1 breath
            newRR = Math.max(8, Math.min(32, newRR));
            patient.respirationRate = newRR;
            patient.rrHistory.push(newRR);
            if (patient.rrHistory.length > CHART_HISTORY_LENGTH) patient.rrHistory.shift();

            // Simulate Movement Activity (0-5 scale)
            const movementChange = Math.random() < 0.1 ? (Math.random() < 0.5 ? 1 : -1) : 0; // Small chance to change activity
            let newActivityLevel = patient.activityLevel + movementChange;
            newActivityLevel = Math.max(0, Math.min(5, newActivityLevel));
            patient.activityLevel = newActivityLevel;
            patient.movementHistory.push(newActivityLevel);
            if (patient.movementHistory.length > CHART_HISTORY_LENGTH) patient.movementHistory.shift();

            if (newActivityLevel >= 4) {
                patient.lastMovement = 'เคลื่อนไหวมาก / กระสับกระส่าย';
            } else if (newActivityLevel >= 2) {
                patient.lastMovement = 'เคลื่อนไหวปานกลาง';
            } else if (newActivityLevel === 1) {
                patient.lastMovement = 'พลิกตัวเล็กน้อย';
            } else {
                patient.lastMovement = 'ไม่มีการเคลื่อนไหว';
            }
            
            // Simulate Sleep Pattern based on activity and vital signs
            if (newActivityLevel === 0 && newHR < 80 && newRR < 18) {
                patient.sleepPattern = 'หลับลึก';
            } else if (newActivityLevel >= 3 || newHR > 90 || newRR > 20) {
                patient.sleepPattern = 'หลับไม่สนิท / ตื่นตัว';
            } else {
                patient.sleepPattern = 'หลับปกติ';
            }

            // --- Determine New Status based on priority ---
            let newPatientStatus = 'normal';
            const { hrThresholdMax, hrThresholdMin, respThresholdMax, respThresholdMin } = patient.settings;

            // 1. Bed Exit (Highest Priority)
            if (!patient.isBedOccupied) {
                newPatientStatus = 'critical';
            }
            // 2. Extreme Vitals (High Priority)
            else if (newHR > hrThresholdMax + 15 || newHR < hrThresholdMin - 15 || newRR > respThresholdMax + 8 || newRR < respThresholdMin - 8) {
                newPatientStatus = 'critical';
            }
            // 3. Warning Vitals (Medium Priority)
            else if (newHR > hrThresholdMax || newHR < hrThresholdMin || newRR > respThresholdMax || newRR < respThresholdMin) {
                newPatientStatus = 'warning';
            }
            // If status changed and it's a higher alert, log and show popup
            if (newPatientStatus !== patient.status) {
                let alertMessage = '';
                let alertTitle = '';
                let alertLevel = newPatientStatus;

                if (newPatientStatus === 'critical') {
                    alertMessage = `ผู้ป่วย ${patient.name} (เตียง ${patient.bed}) อยู่ในภาวะวิกฤติ!`;
                    alertTitle = 'แจ้งเตือนวิกฤติ!';
                } else if (newPatientStatus === 'warning') {
                    alertMessage = `ผู้ป่วย ${patient.name} (เตียง ${patient.bed}) สัญญาณชีพผิดปกติ!`;
                    alertTitle = 'แจ้งเตือนเฝ้าระวัง';
                }

                if (alertMessage) {
                    addAlertToLog(alertMessage, alertLevel);
                    showAlertPopup(alertTitle, alertMessage, alertLevel);
                }
            }
            patient.status = newPatientStatus; // Update patient status


            // Simulate Bed Occupancy (P004 always off bed as critical demo)
            if (patient.id === 'P004') {
                patient.isBedOccupied = false;
                patient.lastMovement = 'ลุกจากเตียง';
                patient.activityLevel = 5;
            } else {
                if (patient.isBedOccupied && Math.random() < 0.005) { // 0.5% chance to leave bed if on bed
                    patient.isBedOccupied = false;
                    patient.lastMovement = 'ลุกจากเตียง';
                    patient.activityLevel = 5; // High activity on bed exit
                    // Status will be set to critical by the priority logic above
                } else if (!patient.isBedOccupied && Math.random() < 0.15) { // 15% chance to return to bed if off
                    patient.isBedOccupied = true;
                    patient.lastMovement = 'กลับขึ้นเตียง';
                    patient.activityLevel = 0;
                    // Status will be set to normal/warning by the priority logic above
                }
            }
        });

        // Update UI for the currently selected patient
        if (currentPatientId) {
            const patient = patients.find(p => p.id === currentPatientId);
            updatePatientDetail(patient);
        } else {
            // Ensure UI is in "no patient selected" state if no patient is active
            updatePatientDetail(null);
        }
        renderPatientList();
        updateWardOverview();
    }

    // --- Initial Setup ---
    initCharts();
    // Initially set the UI to "no patient selected"
    updatePatientDetail(null);
    updateWardOverview();
    renderPatientList();
    
    // Select the first patient by default after a short delay
    if (patients.length > 0) {
        setTimeout(() => selectPatient(patients[0].id), 100); 
    }

    // Simulate data updates every X seconds
    setInterval(simulateSensorData, SIMULATION_INTERVAL_MS);
});