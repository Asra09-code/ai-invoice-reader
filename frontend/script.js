
// Show selected file name
window.showSelectedFile = function () {
    const fileInput = document.getElementById("fileInput");
    const fileStatus = document.getElementById("fileStatus");

    const file = fileInput.files[0];

    if (file) {
        fileStatus.textContent = "Selected: " + file.name;
        fileStatus.style.color = "green";
        console.log("Selected file:", file.name);
    } else {
        fileStatus.textContent = "No file selected";
        fileStatus.style.color = "red";
    }
};


// Extract invoice data
async function extractInvoice() {
    console.log("Extract Invoice function started");

    const fileInput = document.getElementById("fileInput");
    const message = document.getElementById("message");
    const extractBtn = document.getElementById("extractBtn");
    const resultSection = document.getElementById("resultSection");

    // Read the file when the button is clicked
    const file = fileInput.files[0];

    console.log("Selected file:", file);

    if (!file) {
        message.textContent = "Please select a PDF or image.";
        message.style.color = "red";
        return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
        extractBtn.disabled = true;
        extractBtn.textContent = "Extracting...";
        message.textContent = "AI is processing your document. Please wait...";
        message.style.color = "blue";

        resultSection.style.display = "none";

        const response = await fetch(
            "http://localhost:3000/invoice/extract",
            {
                method: "POST",
                body: formData
            }
        );

        const result = await response.json();

        console.log("Backend response:", result);

        if (!response.ok) {
            throw new Error(result.message || "Extraction failed");
        }

        const data = result.extractedData;

        if (!data || typeof data !== "object") {
            throw new Error("Extracted data is missing or invalid.");
        }

        // Invoice details table
        const detailsTable = document.getElementById("detailsTable");
        detailsTable.innerHTML = "";

        const fields = [
            ["Document Type", data.documentType],
            ["Document Number", data.documentNumber],
            ["Document Date", data.documentDate],
            ["Vendor Name", data.vendorName],
            ["Buyer Name", data.buyerName],
            ["Currency", data.currency],
            ["Delivery Date", data.deliveryDate],
            ["Payment Terms", data.paymentTerms],
            ["Subtotal", data.subtotal],
            ["Tax", data.tax],
            ["Total", data.total]
        ];

        fields.forEach(([heading, value]) => {
            const row = document.createElement("tr");

            const th = document.createElement("th");
            th.textContent = heading;

            const td = document.createElement("td");
            td.textContent = value ?? "-";

            row.appendChild(th);
            row.appendChild(td);
            detailsTable.appendChild(row);
        });

        // Invoice items table
        const itemsTable = document.getElementById("itemsTable");
        itemsTable.innerHTML = "";

        const items = Array.isArray(data.items) ? data.items : [];

        if (items.length === 0) {
            const row = document.createElement("tr");
            const td = document.createElement("td");
            td.colSpan = 6;
            td.textContent = "No items found";
            row.appendChild(td);
            itemsTable.appendChild(row);
        }

        items.forEach(item => {
            const row = document.createElement("tr");

            [
                item.description,
                item.quantity,
                item.unit,
                item.unitPrice,
                item.tax,
                item.amount
            ].forEach(value => {
                const td = document.createElement("td");
                td.textContent = value ?? "-";
                row.appendChild(td);
            });

            itemsTable.appendChild(row);
        });

        resultSection.style.display = "block";

        message.textContent = "Invoice extracted successfully!";
        message.style.color = "green";

    } catch (error) {
        console.error("Frontend error:", error);

        message.textContent = error.message;
        message.style.color = "red";

    } finally {
        extractBtn.disabled = false;
        extractBtn.textContent = "Extract Data";
    }
}


// Connect the Extract button
document.addEventListener("DOMContentLoaded", function () {
    const extractBtn = document.getElementById("extractBtn");

    extractBtn.addEventListener("click", extractInvoice);
});
