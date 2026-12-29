package com.invoice.controller;

import com.invoice.dto.PaymentRequest;
import com.invoice.dto.PaymentResponse;
import com.invoice.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/invoices/{id}/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping
    public ResponseEntity<PaymentResponse> recordPayment(
            @PathVariable("id") Long invoiceId,
            @Valid @RequestBody PaymentRequest request) {
        PaymentResponse payment = paymentService.recordPayment(invoiceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(payment);
    }

    @GetMapping
    public ResponseEntity<List<PaymentResponse>> getPayments(@PathVariable("id") Long invoiceId) {
        return ResponseEntity.ok(paymentService.getPaymentsByInvoiceId(invoiceId));
    }
}
