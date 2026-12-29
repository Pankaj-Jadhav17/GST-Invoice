package com.invoice.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public class PaymentRequest {

    @NotNull(message = "Payment amount is required.")
    @DecimalMin(value = "0.0", inclusive = false, message = "Payment amount must be greater than zero.")
    private BigDecimal paymentAmount;

    private LocalDate paymentDate;

    @Size(max = 50, message = "Payment method must not exceed 50 characters.")
    private String paymentMethod;

    public PaymentRequest() {
    }

    public PaymentRequest(BigDecimal paymentAmount, LocalDate paymentDate, String paymentMethod) {
        this.paymentAmount = paymentAmount;
        this.paymentDate = paymentDate;
        this.paymentMethod = paymentMethod;
    }

    public BigDecimal getPaymentAmount() {
        return paymentAmount;
    }

    public void setPaymentAmount(BigDecimal paymentAmount) {
        this.paymentAmount = paymentAmount;
    }

    public LocalDate getPaymentDate() {
        return paymentDate;
    }

    public void setPaymentDate(LocalDate paymentDate) {
        this.paymentDate = paymentDate;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }
}
