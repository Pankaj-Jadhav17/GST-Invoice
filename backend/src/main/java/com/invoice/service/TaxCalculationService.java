package com.invoice.service;

import com.invoice.dto.InvoiceItemRequest;
import com.invoice.entity.InvoiceItem;
import com.invoice.enums.GstRate;
import com.invoice.exception.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

@Service
public class TaxCalculationService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);
    private static final BigDecimal TWO_HUNDRED = BigDecimal.valueOf(200);

    private final String shopState;

    public TaxCalculationService(@Value("${app.shop.state:Maharashtra}") String shopState) {
        this.shopState = shopState == null || shopState.isBlank() ? "Maharashtra" : shopState.trim();
    }

    public String getShopState() {
        return shopState;
    }

    public boolean isIntraState(String customerState) {
        if (customerState == null || customerState.isBlank()) {
            throw new BadRequestException("Customer state is required for GST calculation.");
        }
        return shopState.equalsIgnoreCase(customerState.trim());
    }

    public InvoiceCalculationResult calculateInvoice(String customerState, List<InvoiceItemRequest> itemRequests) {
        if (itemRequests == null || itemRequests.isEmpty()) {
            throw new BadRequestException("Invoice must contain at least one item.");
        }

        boolean intraState = isIntraState(customerState);

        BigDecimal taxableTotal = ZERO;
        BigDecimal cgstTotal = ZERO;
        BigDecimal sgstTotal = ZERO;
        BigDecimal igstTotal = ZERO;

        List<InvoiceItem> calculatedItems = new ArrayList<>();

        for (int i = 0; i < itemRequests.size(); i++) {
            InvoiceItemRequest req = itemRequests.get(i);
            int row = i + 1;

            if (req.getDescription() == null || req.getDescription().isBlank()) {
                throw new BadRequestException("Item " + row + ": description is required.");
            }
            if (req.getQuantity() == null || req.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BadRequestException("Item " + row + ": quantity must be greater than zero.");
            }
            if (req.getUnitPrice() == null || req.getUnitPrice().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BadRequestException("Item " + row + ": unit price must be greater than zero.");
            }
            if (!GstRate.isValid(req.getGstRate())) {
                throw new BadRequestException("Item " + row + ": invalid GST rate '" + req.getGstRate()
                        + "'. Allowed rates are 0%, 5%, 18%, and 40%.");
            }

            BigDecimal quantity = req.getQuantity().setScale(2, RoundingMode.HALF_UP);
            BigDecimal unitPrice = req.getUnitPrice().setScale(2, RoundingMode.HALF_UP);
            int gstRate = req.getGstRate();

            // Rule 1: Taxable Value = Quantity * Unit Price
            BigDecimal taxableValue = quantity.multiply(unitPrice).setScale(2, RoundingMode.HALF_UP);

            BigDecimal cgstAmount;
            BigDecimal sgstAmount;
            BigDecimal igstAmount;

            if (intraState) {
                // Rule 2: Same state (Maharashtra) -> CGST = SGST = Taxable * (GST Rate / 2), IGST = 0
                // Each tax component is rounded separately with RoundingMode.HALF_UP to 2 decimal places.
                BigDecimal halfRate = BigDecimal.valueOf(gstRate).divide(TWO_HUNDRED);
                cgstAmount = taxableValue.multiply(halfRate).setScale(2, RoundingMode.HALF_UP);
                sgstAmount = taxableValue.multiply(halfRate).setScale(2, RoundingMode.HALF_UP);
                igstAmount = ZERO;
            } else {
                // Rule 3: Different state -> IGST = Taxable * GST Rate, CGST = SGST = 0
                BigDecimal fullRate = BigDecimal.valueOf(gstRate).divide(ONE_HUNDRED);
                cgstAmount = ZERO;
                sgstAmount = ZERO;
                igstAmount = taxableValue.multiply(fullRate).setScale(2, RoundingMode.HALF_UP);
            }

            BigDecimal totalAmount = taxableValue.add(cgstAmount).add(sgstAmount).add(igstAmount);

            InvoiceItem item = new InvoiceItem();
            item.setDescription(req.getDescription().trim());
            item.setQuantity(quantity);
            item.setUnitPrice(unitPrice);
            item.setGstRate(gstRate);
            item.setTaxableValue(taxableValue);
            item.setCgstAmount(cgstAmount);
            item.setSgstAmount(sgstAmount);
            item.setIgstAmount(igstAmount);
            item.setTotalAmount(totalAmount);

            calculatedItems.add(item);

            taxableTotal = taxableTotal.add(taxableValue);
            cgstTotal = cgstTotal.add(cgstAmount);
            sgstTotal = sgstTotal.add(sgstAmount);
            igstTotal = igstTotal.add(igstAmount);
        }

        // Rule 5: Invoice Total = Sum of all taxable values + Sum of all taxes
        BigDecimal grandTotal = taxableTotal.add(cgstTotal).add(sgstTotal).add(igstTotal);

        return new InvoiceCalculationResult(
                calculatedItems,
                taxableTotal,
                cgstTotal,
                sgstTotal,
                igstTotal,
                grandTotal
        );
    }

    public static class InvoiceCalculationResult {
        private final List<InvoiceItem> items;
        private final BigDecimal taxableTotal;
        private final BigDecimal cgstTotal;
        private final BigDecimal sgstTotal;
        private final BigDecimal igstTotal;
        private final BigDecimal grandTotal;

        public InvoiceCalculationResult(List<InvoiceItem> items, BigDecimal taxableTotal,
                                        BigDecimal cgstTotal, BigDecimal sgstTotal,
                                        BigDecimal igstTotal, BigDecimal grandTotal) {
            this.items = items;
            this.taxableTotal = taxableTotal;
            this.cgstTotal = cgstTotal;
            this.sgstTotal = sgstTotal;
            this.igstTotal = igstTotal;
            this.grandTotal = grandTotal;
        }

        public List<InvoiceItem> getItems() {
            return items;
        }

        public BigDecimal getTaxableTotal() {
            return taxableTotal;
        }

        public BigDecimal getCgstTotal() {
            return cgstTotal;
        }

        public BigDecimal getSgstTotal() {
            return sgstTotal;
        }

        public BigDecimal getIgstTotal() {
            return igstTotal;
        }

        public BigDecimal getGrandTotal() {
            return grandTotal;
        }
    }
}
