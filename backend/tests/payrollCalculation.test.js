const test = require("node:test");
const assert = require("node:assert/strict");
const { calculatePayroll } = require("../utils/payrollCalculation");

test("the 16 exempt hours preserve full salary at 224 worked hours", () => {
    const result = calculatePayroll({
        monthlySalary: 30000,
        workedHours: 224
    });

    assert.equal(result.deductionHours, 0);
    assert.equal(result.deduction, 0);
    assert.equal(result.overtimeHours, 0);
});

test("only shortfall beyond the exemption is deducted at salary divided by 240", () => {
    const result = calculatePayroll({
        monthlySalary: 30000,
        workedHours: 216
    });

    assert.equal(result.deductionHours, 8);
    assert.equal(result.deduction, 1000);
});

test("hours above 240 are tracked as overtime without automatic extra pay", () => {
    const result = calculatePayroll({
        monthlySalary: 30000,
        workedHours: 248
    });

    assert.equal(result.overtimeHours, 8);
    assert.equal(result.deduction, 0);
});

test("negative payroll inputs are rejected", () => {
    assert.throws(
        () => calculatePayroll({ monthlySalary: -1, workedHours: 0 }),
        /Monthly salary/
    );
    assert.throws(
        () => calculatePayroll({ monthlySalary: 1000, workedHours: -1 }),
        /Worked hours/
    );
});
