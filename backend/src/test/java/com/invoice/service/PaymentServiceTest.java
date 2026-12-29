package com.invoice.service;

import com.invoice.dto.PaymentRequest;
import com.invoice.dto.PaymentResponse;
import com.invoice.entity.Invoice;
import com.invoice.entity.Payment;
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
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private InvoiceRepository invoiceRepository;

    @Mock
    private PaymentRepository paymentRepository;

    private PaymentService paymentService;

    @BeforeEach
    void setUp() {
        paymentService = new PaymentService(invoiceRepository, paymentRepository);
    }

    private Invoice createMaharashtraInvoice() {
        Invoice invoice = new Invoice();
        invoice.setId(1L);
        invoice.setInvoiceNumber("INV-2026-0001");
        invoice.setGrandTotal(new BigDecimal("1324.24"));
        invoice.setTotalPaid(new BigDecimal("0.00"));
        invoice.setBalance(new BigDecimal("1324.24"));
        invoice.setPaymentStatus(PaymentStatus.UNPAID);
        return invoice;
    }

    @Test
    @DisplayName("Mandatory Payment Test: partial 1000.00, reject 324.25, full 324.24")
    void recordPayment_mandatorySequence() {
        Invoice invoice = createMaharashtraInvoice();
        when(invoiceRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(invoice));
        when(paymentRepository.save(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(100L);
            return p;
        });

        // 1st Payment: ₹1,000.00 -> PARTIALLY_PAID, balance ₹324.24
        when(paymentRepository.sumPaymentsByInvoiceId(1L)).thenReturn(new BigDecimal("1000.00"));
        PaymentResponse first = paymentService.recordPayment(
                1L, new PaymentRequest(new BigDecimal("1000.00"), LocalDate.of(2026, 12, 29), "UPI"));

        assertEquals(new BigDecimal("1000.00"), first.getPaymentAmount());
        assertEquals(new BigDecimal("1000.00"), invoice.getTotalPaid());
        assertEquals(new BigDecimal("324.24"), invoice.getBalance());
        assertEquals(PaymentStatus.PARTIALLY_PAID, invoice.getPaymentStatus());

        // 2nd Payment: ₹324.25 -> Rejected (exceeds ₹324.24 balance)
        BadRequestException ex = assertThrows(BadRequestException.class, () ->
                paymentService.recordPayment(
                        1L, new PaymentRequest(new BigDecimal("324.25"), LocalDate.of(2026, 12, 29), "Cash")));
        assertTrue(ex.getMessage().contains("exceeds the outstanding balance"));

        // 3rd Payment: ₹324.24 -> PAID, balance ₹0.00
        when(paymentRepository.sumPaymentsByInvoiceId(1L)).thenReturn(new BigDecimal("1324.24"));
        PaymentResponse third = paymentService.recordPayment(
                1L, new PaymentRequest(new BigDecimal("324.24"), LocalDate.of(2026, 12, 29), "Bank Transfer"));

        assertEquals(new BigDecimal("324.24"), third.getPaymentAmount());
        assertEquals(new BigDecimal("1324.24"), invoice.getTotalPaid());
        assertEquals(new BigDecimal("0.00"), invoice.getBalance());
        assertEquals(PaymentStatus.PAID, invoice.getPaymentStatus());
    }

    @Test
    @DisplayName("Rejects zero payment amount")
    void recordPayment_zeroAmount_throwsBadRequest() {
        assertThrows(BadRequestException.class, () ->
                paymentService.recordPayment(1L, new PaymentRequest(BigDecimal.ZERO, LocalDate.now(), "Cash")));
        verifyNoInteractions(invoiceRepository);
    }

    @Test
    @DisplayName("Rejects negative payment amount")
    void recordPayment_negativeAmount_throwsBadRequest() {
        assertThrows(BadRequestException.class, () ->
                paymentService.recordPayment(1L, new PaymentRequest(new BigDecimal("-50.00"), LocalDate.now(), "Cash")));
        verifyNoInteractions(invoiceRepository);
    }

    @Test
    @DisplayName("Rejects payment greater than initial invoice balance")
    void recordPayment_greaterThanBalance_throwsBadRequest() {
        Invoice invoice = createMaharashtraInvoice();
        when(invoiceRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(invoice));

        assertThrows(BadRequestException.class, () ->
                paymentService.recordPayment(1L, new PaymentRequest(new BigDecimal("1324.25"), LocalDate.now(), "Cash")));
        verify(paymentRepository, never()).save(any(Payment.class));
    }

    @Test
    @DisplayName("Rejects payment on already paid invoice")
    void recordPayment_alreadyPaid_throwsBadRequest() {
        Invoice invoice = createMaharashtraInvoice();
        invoice.setTotalPaid(new BigDecimal("1324.24"));
        invoice.setBalance(new BigDecimal("0.00"));
        invoice.setPaymentStatus(PaymentStatus.PAID);
        when(invoiceRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(invoice));

        assertThrows(BadRequestException.class, () ->
                paymentService.recordPayment(1L, new PaymentRequest(new BigDecimal("1.00"), LocalDate.now(), "Cash")));
    }
}
