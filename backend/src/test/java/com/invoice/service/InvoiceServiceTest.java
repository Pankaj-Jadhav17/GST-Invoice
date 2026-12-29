package com.invoice.service;

import com.invoice.dto.CreateInvoiceRequest;
import com.invoice.dto.InvoiceDetailResponse;
import com.invoice.dto.InvoiceItemRequest;
import com.invoice.entity.Client;
import com.invoice.entity.Invoice;
import com.invoice.enums.PaymentStatus;
import com.invoice.exception.BadRequestException;
import com.invoice.repository.InvoiceRepository;
import com.invoice.repository.PaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class InvoiceServiceTest {

    @Mock
    private InvoiceRepository invoiceRepository;

    @Mock
    private PaymentRepository paymentRepository;

    @Mock
    private ClientService clientService;

    private InvoiceService invoiceService;

    @BeforeEach
    void setUp() {
        TaxCalculationService taxCalculationService = new TaxCalculationService("Maharashtra");
        invoiceService = new InvoiceService(invoiceRepository, paymentRepository, clientService, taxCalculationService);
    }

    @Test
    @DisplayName("Creates Maharashtra invoice with multiple items and UNPAID status")
    void createInvoice_multipleItems_success() {
        Client client = new Client("Shree Traders", "Maharashtra");
        client.setId(1L);

        CreateInvoiceRequest request = new CreateInvoiceRequest();
        request.setCustomerName("Shree Traders");
        request.setCustomerState("Maharashtra");
        request.setInvoiceDate(LocalDate.of(2026, 12, 29));
        request.setItems(List.of(
                new InvoiceItemRequest("Visiting cards", new BigDecimal("3"), new BigDecimal("249.50"), 18),
                new InvoiceItemRequest("Paper bags", new BigDecimal("10"), new BigDecimal("42.00"), 5)
        ));

        when(clientService.resolveClient(null, "Shree Traders", "Maharashtra")).thenReturn(client);
        when(invoiceRepository.findInvoiceNumbersByPrefixOrderByDesc("INV-2026-%")).thenReturn(List.of());
        when(invoiceRepository.existsByInvoiceNumber("INV-2026-0001")).thenReturn(false);
        when(invoiceRepository.save(any(Invoice.class))).thenAnswer(inv -> {
            Invoice saved = inv.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        InvoiceDetailResponse response = invoiceService.createInvoice(request);

        assertEquals(10L, response.getId());
        assertEquals("INV-2026-0001", response.getInvoiceNumber());
        assertEquals(new BigDecimal("1168.50"), response.getTaxableTotal());
        assertEquals(new BigDecimal("77.87"), response.getCgstTotal());
        assertEquals(new BigDecimal("77.87"), response.getSgstTotal());
        assertEquals(new BigDecimal("0.00"), response.getIgstTotal());
        assertEquals(new BigDecimal("1324.24"), response.getGrandTotal());
        assertEquals(new BigDecimal("0.00"), response.getTotalPaid());
        assertEquals(new BigDecimal("1324.24"), response.getBalance());
        assertEquals(PaymentStatus.UNPAID, response.getPaymentStatus());
        assertEquals(2, response.getItems().size());
    }

    @Test
    @DisplayName("Rejects invoice creation without items")
    void createInvoice_noItems_throwsBadRequest() {
        CreateInvoiceRequest request = new CreateInvoiceRequest();
        request.setCustomerName("Test Client");
        request.setCustomerState("Maharashtra");
        request.setInvoiceDate(LocalDate.of(2026, 12, 29));
        request.setItems(List.of());

        assertThrows(BadRequestException.class, () -> invoiceService.createInvoice(request));
        verifyNoInteractions(invoiceRepository);
    }

    @Test
    @DisplayName("Rejects invoice creation with negative quantity")
    void createInvoice_negativeQuantity_throwsBadRequest() {
        Client client = new Client("Test Client", "Maharashtra");
        client.setId(2L);

        CreateInvoiceRequest request = new CreateInvoiceRequest();
        request.setCustomerName("Test Client");
        request.setCustomerState("Maharashtra");
        request.setInvoiceDate(LocalDate.of(2026, 12, 29));
        request.setItems(List.of(
                new InvoiceItemRequest("Item", new BigDecimal("-1"), new BigDecimal("100.00"), 18)
        ));

        when(clientService.resolveClient(null, "Test Client", "Maharashtra")).thenReturn(client);

        assertThrows(BadRequestException.class, () -> invoiceService.createInvoice(request));
        verify(invoiceRepository, never()).save(any(Invoice.class));
    }

    @Test
    @DisplayName("Rejects deleting an invoice that has recorded payments")
    void deleteInvoice_withPayments_throwsBadRequest() {
        Invoice invoice = new Invoice();
        invoice.setId(1L);
        invoice.setInvoiceNumber("INV-2026-0001");

        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(invoice));
        when(paymentRepository.existsByInvoiceId(1L)).thenReturn(true);

        assertThrows(BadRequestException.class, () -> invoiceService.deleteInvoice(1L));
        verify(invoiceRepository, never()).delete(any(Invoice.class));
    }

    @Test
    @DisplayName("Deletes an invoice with no recorded payments")
    void deleteInvoice_withoutPayments_succeeds() {
        Invoice invoice = new Invoice();
        invoice.setId(1L);
        invoice.setInvoiceNumber("INV-2026-0001");

        when(invoiceRepository.findById(1L)).thenReturn(Optional.of(invoice));
        when(paymentRepository.existsByInvoiceId(1L)).thenReturn(false);

        invoiceService.deleteInvoice(1L);
        verify(invoiceRepository).delete(invoice);
    }
}
