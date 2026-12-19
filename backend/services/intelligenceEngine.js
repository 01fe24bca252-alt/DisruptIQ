
const evaluateDisruption = (inventory, expectedDelayDays) => {

    // Calculate available stock coverage
    const stockCoverageDays =
        inventory.dailyUsage > 0
            ? inventory.availableStock / inventory.dailyUsage
            : Infinity;

    const shortageGap = expectedDelayDays - stockCoverageDays;

    let priority;
    let explanation;
    let recommendedAction;

    // Rule 1: Delivery delay does not exceed stock coverage
    if (shortageGap <= 0) {
        priority = "Low";

        explanation =
            "Available stock is sufficient to cover the expected delivery delay.";

        recommendedAction =
            "Monitor inventory and track the supplier delivery.";
    }

    // Rule 2: Critical material shortage
    else if (inventory.criticality === "Critical") {
        priority = "Critical";

        explanation =
            "The material is critical and the expected delivery delay exceeds available stock coverage. Production may be interrupted.";

        recommendedAction =
            "Immediately escalate the issue and arrange an alternative supplier or emergency stock.";
    }

    // Rule 3: High criticality material shortage
    else if (inventory.criticality === "High") {
        priority = "High";

        explanation =
            "The expected delivery delay exceeds stock coverage for a high-criticality material.";

        recommendedAction =
            "Contact the supplier and arrange an urgent alternative delivery.";
    }

    // Rule 4: Medium criticality material shortage
    else if (inventory.criticality === "Medium") {
        priority = "Medium";

        explanation =
            "The expected delivery delay exceeds available stock coverage for a medium-criticality material.";

        recommendedAction =
            "Monitor the material shortage and coordinate with the supplier.";
    }

    // Rule 5: Low criticality material shortage
    else {
        priority = "Low";

        explanation =
            "The expected delivery delay exceeds stock coverage, but the material has low criticality.";

        recommendedAction =
            "Review stock levels and schedule replenishment.";
    }

    return {
        stockCoverageDays: Number.isFinite(stockCoverageDays)
            ? Number(stockCoverageDays.toFixed(2))
            : null,

        expectedDelayDays,

        shortageGap: Number.isFinite(shortageGap)
            ? Number(shortageGap.toFixed(2))
            : null,

        priority,
        explanation,
        recommendedAction
    };
};

module.exports = evaluateDisruption;
