package com.invoice.service;

import com.invoice.dto.InvoiceItemRequest;
import com.invoice.entity.InvoiceItem;
import com.invoice.exception.BadRequestException;
import com.invoice.service.TaxCalculationService.InvoiceCalculationResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class TaxCalculationServiceTest {

    private TaxCalculationService taxCalculationService;

    @BeforeEach
    void setUp() {
        taxCalculationService = new TaxCalculationService("Maharashtra");
    }

    private List<InvoiceItemRequest> mandatoryItems() {
        return List.of(
                new InvoiceItemRequest("Visiting cards", new BigDecimal("3"), new BigDecimal("249.50"), 18),
                new InvoiceItemRequest("Paper bags", new BigDecimal("10"), new BigDecimal("42.00"), 5)
        );
    }

    @Test
    @DisplayName("Mandatory GST Test: Maharashtra customer produces CGST/SGST and total 1324.24")
    void calculateMaharashtraGst_mandatoryExample() {
        InvoiceCalculationResult result = taxCalculationService.calculateInvoice("Maharashtra", mandatoryItems());

        assertEquals(new BigDecimal("1168.50"), result.getTaxableTotal());
        assertEquals(new BigDecimal("77.87"), result.getCgstTotal());
        assertEquals(new BigDecimal("77.87"), result.getSgstTotal());
        assertEquals(new BigDecimal("0.00"), result.getIgstTotal());
        assertEquals(new BigDecimal("1324.24"), result.getGrandTotal());

        // Verify item-wise rounding: 748.50 * 0.09 = 67.365 -> 67.37
        InvoiceItem item1 = result.getItems().get(0);
        assertEquals(new BigDecimal("748.50"), item1.getTaxableValue());
        assertEquals(new BigDecimal("67.37"), item1.getCgstAmount());
        assertEquals(new BigDecimal("67.37"), item1.getSgstAmount());
        assertEquals(new BigDecimal("0.00"), item1.getIgstAmount());
        assertEquals(new BigDecimal("883.24"), item1.getTotalAmount());

        // Verify item 2: 420.00 * 0.025 = 10.50
        InvoiceItem item2 = result.getItems().get(1);
        assertEquals(new BigDecimal("420.00"), item2.getTaxableValue());
        assertEquals(new BigDecimal("10.50"), item2.getCgstAmount());
        assertEquals(new BigDecimal("10.50"), item2.getSgstAmount());
        assertEquals(new BigDecimal("0.00"), item2.getIgstAmount());
        assertEquals(new BigDecimal("441.00"), item2.getTotalAmount());
    }

    @Test
    @DisplayName("Mandatory GST Test: Karnataka customer produces IGST and total 1324.23")
    void calculateKarnatakaGst_mandatoryExample() {
        InvoiceCalculationResult result = taxCalculationService.calculateInvoice("Karnataka", mandatoryItems());

        assertEquals(new BigDecimal("1168.50"), result.getTaxableTotal());
        assertEquals(new BigDecimal("0.00"), result.getCgstTotal());
        assertEquals(new BigDecimal("0.00"), result.getSgstTotal());
        assertEquals(new BigDecimal("155.73"), result.getIgstTotal());
        assertEquals(new BigDecimal("1324.23"), result.getGrandTotal());

        // Verify item 1: 748.50 * 0.18 = 134.73
        InvoiceItem item1 = result.getItems().get(0);
        assertEquals(new BigDecimal("134.73"), item1.getIgstAmount());
        assertEquals(new BigDecimal("883.23"), item1.getTotalAmount());

        // Verify item 2: 420.00 * 0.05 = 21.00
        InvoiceItem item2 = result.getItems().get(1);
        assertEquals(new BigDecimal("21.00"), item2.getIgstAmount());
        assertEquals(new BigDecimal("441.00"), item2.getTotalAmount());
    }

    @Test
    @DisplayName("State comparison ignores case and leading/trailing spaces")
    void stateComparison_caseInsensitiveAndTrimmed() {
        InvoiceCalculationResult result = taxCalculationService.calculateInvoice("  maharashtra ", mandatoryItems());
        assertEquals(new BigDecimal("1324.24"), result.getGrandTotal());
        assertEquals(new BigDecimal("0.00"), result.getIgstTotal());
    }

    @Test
    @DisplayName("Supports all allowed GST rates: 0%, 5%, 18%, and 40%")
    void allowedGstRates_allWork() {
        List<InvoiceItemRequest> items = List.of(
                new InvoiceItemRequest("Books", new BigDecimal("1"), new BigDecimal("100.00"), 0),
                new InvoiceItemRequest("Tea", new BigDecimal("1"), new BigDecimal("100.00"), 5),
                new InvoiceItemRequest("Service", new BigDecimal("1"), new BigDecimal("100.00"), 18),
                new InvoiceItemRequest("Luxury item", new BigDecimal("1"), new BigDecimal("100.00"), 40)
        );

        InvoiceCalculationResult result = taxCalculationService.calculateInvoice("Maharashtra", items);
        assertEquals(new BigDecimal("400.00"), result.getTaxableTotal());
        assertEquals(new BigDecimal("31.50"), result.getCgstTotal());
        assertEquals(new BigDecimal("31.50"), result.getSgstTotal());
        assertEquals(new BigDecimal("463.00"), result.getGrandTotal());
    }

    @Test
    @DisplayName("Rejects invalid GST rate")
    void invalidGstRate_throwsBadRequest() {
        List<InvoiceItemRequest> items = List.of(
                new InvoiceItemRequest("Item", new BigDecimal("1"), new BigDecimal("100.00"), 12)
        );
        assertThrows(BadRequestException.class,
                () -> taxCalculationService.calculateInvoice("Maharashtra", items));
    }

    @Test
    @DisplayName("Rejects invoice without items")
    void emptyItems_throwsBadRequest() {
        assertThrows(BadRequestException.class,
                () -> taxCalculationService.calculateInvoice("Maharashtra", List.of()));
    }

    @Test
    @DisplayName("Rejects negative and zero quantities")
    void negativeOrZeroQuantity_throwsBadRequest() {
        List<InvoiceItemRequest> negative = List.of(
                new InvoiceItemRequest("Item", new BigDecimal("-2"), new BigDecimal("100.00"), 18)
        );
        List<InvoiceItemRequest> zero = List.of(
                new InvoiceItemRequest("Item", BigDecimal.ZERO, new BigDecimal("100.00"), 18)
        );

        assertThrows(BadRequestException.class,
                () -> taxCalculationService.calculateInvoice("Maharashtra", negative));
        assertThrows(BadRequestException.class,
                () -> taxCalculationService.calculateInvoice("Maharashtra", zero));
    }

    @Test
    @DisplayName("Rejects zero and negative unit prices")
    void zeroOrNegativeUnitPrice_throwsBadRequest() {
        List<InvoiceItemRequest> zero = List.of(
                new InvoiceItemRequest("Item", new BigDecimal("1"), BigDecimal.ZERO, 18)
        );
        List<InvoiceItemRequest> negative = List.of(
                new InvoiceItemRequest("Item", new BigDecimal("1"), new BigDecimal("-50.00"), 18)
        );

        assertThrows(BadRequestException.class,
                () -> taxCalculationService.calculateInvoice("Maharashtra", zero));
        assertThrows(BadRequestException.class,
                () -> taxCalculationService.calculateInvoice("Maharashtra", negative));
    }
}
