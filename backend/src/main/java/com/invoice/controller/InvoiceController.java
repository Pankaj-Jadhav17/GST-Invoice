package com.invoice.controller;

import com.invoice.dto.CreateInvoiceRequest;
import com.invoice.dto.InvoiceDetailResponse;
import com.invoice.dto.InvoiceSummaryResponse;
import com.invoice.enums.PaymentStatus;
import com.invoice.service.InvoiceService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/invoices")
public class InvoiceController {

    private final InvoiceService invoiceService;

    public InvoiceController(InvoiceService invoiceService) {
        this.invoiceService = invoiceService;
    }

    @PostMapping
    public ResponseEntity<InvoiceDetailResponse> createInvoice(@Valid @RequestBody CreateInvoiceRequest request) {
        InvoiceDetailResponse created = invoiceService.createInvoice(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<List<InvoiceSummaryResponse>> getAllInvoices(
            @RequestParam(name = "status", required = false) PaymentStatus status) {
        return ResponseEntity.ok(invoiceService.getAllInvoices(status));
    }

    @GetMapping("/next-number")
    public ResponseEntity<Map<String, String>> getNextInvoiceNumber(
            @RequestParam(name = "date", required = false)
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        String nextNumber = invoiceService.previewNextInvoiceNumber(date);
        return ResponseEntity.ok(Map.of("invoiceNumber", nextNumber));
    }

    @GetMapping("/{id}")
    public ResponseEntity<InvoiceDetailResponse> getInvoiceById(@PathVariable Long id) {
        return ResponseEntity.ok(invoiceService.getInvoiceById(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteInvoice(@PathVariable Long id) {
        invoiceService.deleteInvoice(id);
        return ResponseEntity.ok(Map.of("message", "Invoice deleted successfully."));
    }
}
