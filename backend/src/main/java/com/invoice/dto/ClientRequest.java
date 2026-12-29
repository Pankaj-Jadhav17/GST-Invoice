package com.invoice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ClientRequest {

    @NotBlank(message = "Customer name is required.")
    @Size(max = 150, message = "Customer name must not exceed 150 characters.")
    private String customerName;

    @NotBlank(message = "Customer state is required.")
    @Size(max = 100, message = "Customer state must not exceed 100 characters.")
    private String customerState;

    public ClientRequest() {
    }

    public ClientRequest(String customerName, String customerState) {
        this.customerName = customerName;
        this.customerState = customerState;
    }

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getCustomerState() {
        return customerState;
    }

    public void setCustomerState(String customerState) {
        this.customerState = customerState;
    }
}
