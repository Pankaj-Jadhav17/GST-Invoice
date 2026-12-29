package com.invoice.dto;

import java.time.LocalDateTime;

public class ClientResponse {

    private Long id;
    private String customerName;
    private String customerState;
    private LocalDateTime createdAt;
    private long invoiceCount;

    public ClientResponse() {
    }

    public ClientResponse(Long id, String customerName, String customerState,
                          LocalDateTime createdAt, long invoiceCount) {
        this.id = id;
        this.customerName = customerName;
        this.customerState = customerState;
        this.createdAt = createdAt;
        this.invoiceCount = invoiceCount;
    }

    public Long getId() {
        return id;
    }

    public String getCustomerName() {
        return customerName;
    }

    public String getCustomerState() {
        return customerState;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public long getInvoiceCount() {
        return invoiceCount;
    }
}
