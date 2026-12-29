package com.invoice.service;

import com.invoice.dto.*;
import com.invoice.entity.Client;
import com.invoice.entity.Invoice;
import com.invoice.entity.InvoiceItem;
import com.invoice.entity.Payment;
import com.invoice.enums.PaymentStatus;
import com.invoice.exception.BadRequestException;
import com.invoice.exception.ResourceNotFoundException;
import com.invoice.repository.InvoiceRepository;
import com.invoice.repository.PaymentRepository;
import com.invoice.service.TaxCalculationService.InvoiceCalculationResult;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;
    private final PaymentRepository paymentRepository;
    private final ClientService clientService;
    private final TaxCalculationService taxCalculationService;

    public InvoiceService(InvoiceRepository invoiceRepository,
                          PaymentRepository paymentRepository,
                          ClientService clientService,
                          TaxCalculationService taxCalculationService) {
        this.invoiceRepository = invoiceRepository;
        this.paymentRepository = paymentRepository;
        this.clientService = clientService;
        this.taxCalculationService = taxCalculationService;
    }

    @Transactional
    public InvoiceDetailResponse createInvoice(CreateInvoiceRequest request) {
        if (request == null) {
            throw new BadRequestException("Invoice request body is required.");
        }
        if (request.getInvoiceDate() == null) {
            throw new BadRequestException("Invoice date is required.");
        }
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new BadRequestException("At least one invoice item is required.");
        }

        Client client = clientService.resolveClient(
                request.getClientId(),
                request.getCustomerName(),
                request.getCustomerState()
        );

        // Backend independently calculates all tax values and totals
        InvoiceCalculationResult calc = taxCalculationService.calculateInvoice(
                client.getCustomerState(),
                request.getItems()
        );

        Invoice invoice = new Invoice();
        invoice.setInvoiceNumber(generateUniqueInvoiceNumber(request.getInvoiceDate()));
        invoice.setClient(client);
        invoice.setInvoiceDate(request.getInvoiceDate());
        invoice.setTaxableTotal(calc.getTaxableTotal());
        invoice.setCgstTotal(calc.getCgstTotal());
        invoice.setSgstTotal(calc.getSgstTotal());
        invoice.setIgstTotal(calc.getIgstTotal());
        invoice.setGrandTotal(calc.getGrandTotal());
        invoice.setTotalPaid(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        invoice.setBalance(calc.getGrandTotal());
        invoice.setPaymentStatus(PaymentStatus.UNPAID);

        for (InvoiceItem item : calc.getItems()) {
            invoice.addItem(item);
        }

        Invoice saved = invoiceRepository.save(invoice);
        return toDetailResponse(saved, List.of());
    }

    @Transactional(readOnly = true)
    public List<InvoiceSummaryResponse> getAllInvoices(PaymentStatus status) {
        List<Invoice> invoices = (status == null)
                ? invoiceRepository.findAllByOrderByIdDesc()
                : invoiceRepository.findByPaymentStatusOrderByIdDesc(status);

        return invoices.stream().map(this::toSummaryResponse).toList();
    }

    @Transactional(readOnly = true)
    public InvoiceDetailResponse getInvoiceById(Long id) {
        Invoice invoice = invoiceRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id: " + id));
        List<Payment> payments = paymentRepository.findByInvoiceIdOrderByPaymentDateDescIdDesc(id);
        return toDetailResponse(invoice, payments);
    }

    @Transactional
    public void deleteInvoice(Long id) {
        Invoice invoice = invoiceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id: " + id));

        if (paymentRepository.existsByInvoiceId(id)) {
            throw new BadRequestException("Cannot delete invoice " + invoice.getInvoiceNumber()
                    + " because payments have already been recorded against it.");
        }

        invoiceRepository.delete(invoice);
    }

    @Transactional(readOnly = true)
    public String previewNextInvoiceNumber(LocalDate invoiceDate) {
        LocalDate effectiveDate = (invoiceDate == null) ? LocalDate.now() : invoiceDate;
        return generateUniqueInvoiceNumber(effectiveDate);
    }

    private String generateUniqueInvoiceNumber(LocalDate invoiceDate) {
        String yearPrefix = "INV-" + invoiceDate.getYear() + "-";
        List<String> existing = invoiceRepository.findInvoiceNumbersByPrefixOrderByDesc(yearPrefix + "%");

        int nextSeq = 1;
        for (String num : existing) {
            if (num != null && num.startsWith(yearPrefix)) {
                String suffix = num.substring(yearPrefix.length());
                try {
                    int parsed = Integer.parseInt(suffix);
                    if (parsed >= nextSeq) {
                        nextSeq = parsed + 1;
                    }
                    break;
                } catch (NumberFormatException ignored) {
                    // Continue scanning if an unexpected format exists
                }
            }
        }

        String candidate = String.format("%s%04d", yearPrefix, nextSeq);
        while (invoiceRepository.existsByInvoiceNumber(candidate)) {
            nextSeq++;
            candidate = String.format("%s%04d", yearPrefix, nextSeq);
        }
        return candidate;
    }

    private InvoiceSummaryResponse toSummaryResponse(Invoice invoice) {
        return new InvoiceSummaryResponse(
                invoice.getId(),
                invoice.getInvoiceNumber(),
                invoice.getClient().getId(),
                invoice.getClient().getCustomerName(),
                invoice.getClient().getCustomerState(),
                invoice.getInvoiceDate(),
                invoice.getTaxableTotal(),
                invoice.getCgstTotal(),
                invoice.getSgstTotal(),
                invoice.getIgstTotal(),
                invoice.getGrandTotal(),
                invoice.getTotalPaid(),
                invoice.getBalance(),
                invoice.getPaymentStatus(),
                invoice.getCreatedAt()
        );
    }

    private InvoiceDetailResponse toDetailResponse(Invoice invoice, List<Payment> payments) {
        List<InvoiceItemResponse> itemResponses = invoice.getItems().stream()
                .map(item -> new InvoiceItemResponse(
                        item.getId(),
                        item.getDescription(),
                        item.getQuantity(),
                        item.getUnitPrice(),
                        item.getGstRate(),
                        item.getTaxableValue(),
                        item.getCgstAmount(),
                        item.getSgstAmount(),
                        item.getIgstAmount(),
                        item.getTotalAmount()
                ))
                .toList();

        List<PaymentResponse> paymentResponses = payments.stream()
                .map(payment -> new PaymentResponse(
                        payment.getId(),
                        invoice.getId(),
                        payment.getPaymentAmount(),
                        payment.getPaymentDate(),
                        payment.getPaymentMethod(),
                        payment.getCreatedAt()
                ))
                .toList();

        return new InvoiceDetailResponse(
                invoice.getId(),
                invoice.getInvoiceNumber(),
                invoice.getClient().getId(),
                invoice.getClient().getCustomerName(),
                invoice.getClient().getCustomerState(),
                invoice.getInvoiceDate(),
                invoice.getTaxableTotal(),
                invoice.getCgstTotal(),
                invoice.getSgstTotal(),
                invoice.getIgstTotal(),
                invoice.getGrandTotal(),
                invoice.getTotalPaid(),
                invoice.getBalance(),
                invoice.getPaymentStatus(),
                invoice.getCreatedAt(),
                itemResponses,
                paymentResponses
        );
    }
}
