package com.invoice.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public class InvoiceItemRequest {

    @NotBlank(message = "Item description is required.")
    @Size(max = 255, message = "Item description must not exceed 255 characters.")
    private String description;

    @NotNull(message = "Quantity is required.")
    @DecimalMin(value = "0.0", inclusive = false, message = "Quantity must be greater than zero.")
    private BigDecimal quantity;

    @NotNull(message = "Unit price is required.")
    @DecimalMin(value = "0.0", inclusive = false, message = "Unit price must be greater than zero.")
    private BigDecimal unitPrice;

    @NotNull(message = "GST rate is required.")
    private Integer gstRate;

    public InvoiceItemRequest() {
    }

    public InvoiceItemRequest(String description, BigDecimal quantity, BigDecimal unitPrice, Integer gstRate) {
        this.description = description;
        this.quantity = quantity;
        this.unitPrice = unitPrice;
        this.gstRate = gstRate;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getQuantity() {
        return quantity;
    }

    public void setQuantity(BigDecimal quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    public Integer getGstRate() {
        return gstRate;
    }

    public void setGstRate(Integer gstRate) {
        this.gstRate = gstRate;
    }
}
