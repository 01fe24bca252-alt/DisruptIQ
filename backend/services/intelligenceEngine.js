
const evaluateDisruption = (inventory, expectedDelayDays) => {

    // Step 1: Validate required information
    if (!inventory || expectedDelayDays === undefined || expectedDelayDays === null) {
        return {
            priority: "Needs Data Review",
            explanation: "Required inventory or delivery delay information is missing.",
            recommendedAction: "Verify the inventory and expected delivery delay details."
        };
    }

    // Step 2: Read inventory and material details
    const availableStock = Number(inventory.availableStock);

    const dailyUsage = Number(
        inventory.averageDailyUsage ?? inventory.dailyUsage
    );

    const delayDays = Number(expectedDelayDays);

    const criticality =
        inventory.material?.criticality ??
        inventory.criticality;

    // Step 3: Validate input values
    if (
        !Number.isFinite(availableStock) ||
        availableStock < 0 ||
        !Number.isFinite(dailyUsage) ||
        dailyUsage < 0 ||
        !Number.isFinite(delayDays) ||
        delayDays < 0 ||
        !["Critical", "High", "Medium", "Low"].includes(criticality)
    ) {
        return {
            priority: "Needs Data Review",
            explanation: "Some required inventory or material information is missing or invalid.",
            recommendedAction: "Verify available stock, daily usage, material criticality and expected delay."
        };
    }

    // Step 4: Calculate available stock coverage
    const stockCoverageDays =
        dailyUsage > 0
            ? availableStock / dailyUsage
            : Infinity;

    const shortageGap = delayDays - stockCoverageDays;

    let priority;
    let explanation;
    let recommendedAction;
    let ruleId;

    // Rule R-01: Critical material shortage
    if (
        criticality === "Critical" &&
        delayDays > stockCoverageDays
    ) {
        priority = "Critical";
        ruleId = "R-01";

        explanation =
            "The material is critical and the expected delivery delay exceeds available stock coverage. Production may be interrupted.";

        recommendedAction =
            "Immediately escalate the issue and arrange an alternative supplier or emergency stock.";
    }

    // Rule R-02: Expected delay exceeds stock coverage
    else if (delayDays > stockCoverageDays) {
        priority = "High";
        ruleId = "R-02";

        explanation =
            "The expected delivery delay exceeds available stock coverage, creating a risk of material shortage.";

        recommendedAction =
            "Contact the supplier and arrange an urgent alternative delivery.";
    }

    // Rule R-03: Remaining stock coverage is one day or less
    else if ((stockCoverageDays - delayDays) <= 1) {
        priority = "Medium";
        ruleId = "R-03";

        explanation =
            "Available stock can cover the expected delivery delay, but the remaining stock coverage is one day or less.";

        recommendedAction =
            "Monitor inventory closely and coordinate with the supplier.";
    }

    // Rule R-04: Sufficient stock coverage
    else {
        priority = "Low";
        ruleId = "R-04";

        explanation =
            "Available stock is sufficient to cover the expected delivery delay with more than one day of remaining coverage.";

        recommendedAction =
            "Monitor inventory and track the supplier delivery.";
    }

    // Step 5: Return assessment results
    return {
        stockCoverageDays: Number.isFinite(stockCoverageDays)
            ? Number(stockCoverageDays.toFixed(2))
            : null,

        expectedDelayDays: delayDays,

        shortageGap: Number.isFinite(shortageGap)
            ? Number(shortageGap.toFixed(2))
            : null,

        priority,
        ruleId,
        explanation,
        recommendedAction
    };
};

module.exports = evaluateDisruption;
