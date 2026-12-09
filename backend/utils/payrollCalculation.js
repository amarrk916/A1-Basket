const EXPECTED_HOURS = 240;
const EXEMPT_HOURS = 16;

function roundToTwo(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}

function calculatePayroll({ monthlySalary, workedHours }) {
    const salary = Number(monthlySalary);
    const hours = Number(workedHours);

    if (!Number.isFinite(salary) || salary < 0) {
        throw new TypeError("Monthly salary must be a non-negative number.");
    }

    if (!Number.isFinite(hours) || hours < 0) {
        throw new TypeError("Worked hours must be a non-negative number.");
    }

    const normalizedHours = roundToTwo(hours);
    const deductionHours = Math.max(
        0,
        EXPECTED_HOURS - EXEMPT_HOURS - normalizedHours
    );
    const hourlyRate = salary / EXPECTED_HOURS;

    return {
        expectedHours: EXPECTED_HOURS,
        exemptHours: EXEMPT_HOURS,
        workedHours: normalizedHours,
        deductionHours: roundToTwo(deductionHours),
        overtimeHours: roundToTwo(
            Math.max(0, normalizedHours - EXPECTED_HOURS)
        ),
        hourlyRate: roundToTwo(hourlyRate),
        deduction: roundToTwo(deductionHours * hourlyRate)
    };
}

module.exports = {
    EXPECTED_HOURS,
    EXEMPT_HOURS,
    calculatePayroll
};
