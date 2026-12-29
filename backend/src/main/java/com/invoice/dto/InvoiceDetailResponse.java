package com.invoice.dto;

import com.invoice.enums.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class InvoiceDetailResponse {

    private Long id;
    private String invoiceNumber;
    private Long clientId;
    private String customerName;
    private String customerState;
    private LocalDate invoiceDate;
    private BigDecimal taxableTotal;
    private BigDecimal cgstTotal;
    private BigDecimal sgstTotal;
    private BigDecimal igstTotal;
    private BigDecimal grandTotal;
    private BigDecimal totalPaid;
    private BigDecimal balance;
    private PaymentStatus paymentStatus;
    private LocalDateTime createdAt;
    private List<InvoiceItemResponse> items;
    private List<PaymentResponse> payments;

    public InvoiceDetailResponse(Long id, String invoiceNumber, Long clientId, String customerName,
                                 String customerState, LocalDate invoiceDate, BigDecimal taxableTotal,
                                 BigDecimal cgstTotal, BigDecimal sgstTotal, BigDecimal igstTotal,
                                 BigDecimal grandTotal, BigDecimal totalPaid, BigDecimal balance,
                                 PaymentStatus paymentStatus, LocalDateTime createdAt,
                                 List<InvoiceItemResponse> items, List<PaymentResponse> payments) {
        this.id = id;
        this.invoiceNumber = invoiceNumber;
        this.clientId = clientId;
        this.customerName = customerName;
        this.customerState = customerState;
        this.invoiceDate = invoiceDate;
        this.taxableTotal = taxableTotal;
        this.cgstTotal = cgstTotal;
        this.sgstTotal = sgstTotal;
        this.igstTotal = igstTotal;
        this.grandTotal = grandTotal;
        this.totalPaid = totalPaid;
        this.balance = balance;
        this.paymentStatus = paymentStatus;
        this.createdAt = createdAt;
        this.items = items;
        this.payments = payments;
    }

    public Long getId() {
        return id;
    }

    public String getInvoiceNumber() {
        return invoiceNumber;
    }

    public Long getClientId() {
        return clientId;
    }

    public String getCustomerName() {
        return customerName;
    }

    public String getCustomerState() {
        return customerState;
    }

    public LocalDate getInvoiceDate() {
        return invoiceDate;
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

    public BigDecimal getTotalPaid() {
        return totalPaid;
    }

    public BigDecimal getBalance() {
        return balance;
    }

    public PaymentStatus getPaymentStatus() {
        return paymentStatus;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public List<InvoiceItemResponse> getItems() {
        return items;
    }

    public List<PaymentResponse> getPayments() {
        return payments;
    }
}
